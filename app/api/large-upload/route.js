import { handleUpload, handleUploadPresigned } from '@vercel/blob/client';
import { checkOrigin } from '../../../lib/auth/session.js';
import { resolveAppSession } from '../../../lib/auth/github-app.js';
import { verifyLargeBlobTicket } from '../../../lib/large-blob-ticket.js';
import { issueSignedToken } from '@vercel/blob';
import { blobAuthMode, blobServerOptions, BLOB_SETUP_MESSAGE, largeBlobUploadConstraints } from '../../../lib/blob-auth.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
/** The upload-completed callback is verified by Vercel Blob SDK, not by a browser session.
 * It intentionally does not update anything in GitHub. Finalization always requires
 * a live GitHub session and a valid path-bound signed ticket. */
export async function POST(request) {
  try {
    const mode=blobAuthMode();
    if(!mode) return Response.json({error:BLOB_SETUP_MESSAGE},{status:503,headers:{'Cache-Control':'no-store'}});
    const body=await request.json();
    const authorize=async (pathname,clientPayload)=>{
        checkOrigin(request);
        const {session}=await resolveAppSession(request);
        if(!session) throw new Error('Cần đăng nhập GitHub trước khi tải file.');
        return verifyLargeBlobTicket(clientPayload,session,pathname);
    };
    const response=mode==='oidc'
      ? await handleUploadPresigned({body,request,
          getSignedToken:async (pathname,clientPayload)=>{
            const proof=await authorize(pathname,clientPayload);
            const constraints=largeBlobUploadConstraints(pathname,proof);
            const token=await issueSignedToken({...blobServerOptions(),...constraints});
            return {token,urlOptions:{addRandomSuffix:false,allowOverwrite:false}};
          }})
      : await handleUpload({body,request,...blobServerOptions(),
          onBeforeGenerateToken:async (pathname,clientPayload)=>{
            const proof=await authorize(pathname,clientPayload);
            const {allowedContentTypes,maximumSizeInBytes,validUntil}=largeBlobUploadConstraints(pathname,proof);
            return {allowedContentTypes,maximumSizeInBytes,validUntil,addRandomSuffix:false,
              tokenPayload:clientPayload};
          },onUploadCompleted:async ()=>{} });
    return Response.json(response,{headers:{'Cache-Control':'no-store'}});
  } catch(e) {
    return Response.json({error:e instanceof Error?e.message:'Tải file lớn thất bại.'},{status:400,headers:{'Cache-Control':'no-store'}});
  }
}
