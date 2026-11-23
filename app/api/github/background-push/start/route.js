import { start } from 'workflow/api';
import { HookConflictError } from 'workflow/errors';
import { head } from '@vercel/blob';
import { handle } from '../../../../../lib/http.js';
import { AppError } from '../../../../../lib/github.js';
import { encodeSession } from '../../../../../lib/auth/session.js';
import { verifyZipStageTicket, assertStagedRequest } from '../../../../../lib/background-zip-stage.js';
import { stagedPushJobToken, signJobReceipt } from '../../../../../lib/background-job.js';
import { immediateBackgroundPushWorkflow } from '../../../../../workflows/background-push.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function POST(request) {
  return handle(request,async (data,_token,session)=>{
    if(!process.env.BLOB_READ_WRITE_TOKEN)throw new AppError('Private Vercel Blob chưa kết nối. Kiểm tra Storage trên Vercel.',503,{code:'PRIVATE_BLOB_REQUIRED'});
    const proof=verifyZipStageTicket(data?.zipTicket,session,data?.zipPathname);
    assertStagedRequest(data,proof);
    let blob;
    try {blob=await head(data.zipPathname,{access:'private'});} catch(error) {
      if(error?.name==='BlobNotFoundError' || error?.status===404)
        throw new AppError('ZIP chưa tải xong lên Vercel Blob. Hãy Thử lại trong Review.',409,{code:'STAGING_NOT_READY'});
      throw error;
    }
    if(!blob || blob.pathname!==data.zipPathname || blob.size!==proof.bytes)throw new AppError('ZIP chưa tải lên server xong. Vui lòng đợi ZIP sẵn sàng.',409,{code:'STAGING_NOT_READY'});
    const jobToken=stagedPushJobToken(data,session);
    let runId,duplicate=false;
    try {
      const run=await start(immediateBackgroundPushWorkflow,[data,data.zipTicket,encodeSession(session)],{
        experimental_hook:{token:jobToken,experimental_minRetention:'24h'},
      });
      runId=run.runId;
    } catch(error) {
      if(!HookConflictError.is(error))throw error;
      runId=error.conflictingRunId;
      duplicate=true;
    }
    return {runId,receipt:signJobReceipt(runId,data,session),duplicate,
      owner:data.owner,repo:data.repo,branch:data.branch,stage:'SERVER_QUEUED'};
  });
}
