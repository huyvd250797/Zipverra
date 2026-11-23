import { handle } from '../../../../../lib/http.js';
import { AppError, preflight } from '../../../../../lib/github.js';
import { createZipStageTicket } from '../../../../../lib/background-zip-stage.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request) {
  return handle(request,async(data,token,session)=>{
    if(!process.env.BLOB_READ_WRITE_TOKEN)throw new AppError('Cần kết nối Private Vercel Blob để Push nền.',503,{code:'PRIVATE_BLOB_REQUIRED'});
    await preflight(token,data.owner,data.repo,data.branch,[]);
    return createZipStageTicket(data,session);
  });
}
