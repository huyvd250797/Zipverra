import { blobAuthMode, BLOB_SETUP_MESSAGE } from '../../../../../lib/blob-auth.js';
import { handle } from '../../../../../lib/http.js';
import { AppError, preflight } from '../../../../../lib/github.js';
import { createLargeBlobTicket } from '../../../../../lib/large-blob-ticket.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request) {
  return handle(request,async (data,token,session)=>{
    const transport=blobAuthMode();
    if(!transport) throw new AppError(BLOB_SETUP_MESSAGE,503,{code:'LARGE_BLOB_NOT_CONFIGURED'});
    await preflight(token,data.owner,data.repo,data.branch||'main',/^\.github\/workflows\/[^/]+\.ya?ml$/i.test(data.path||'')?[data.path]:[]);
    try {return {...createLargeBlobTicket(data,session),transport};} catch(e){throw new AppError(e.message,400,{code:'INVALID_LARGE_FILE'});}
  });
}
