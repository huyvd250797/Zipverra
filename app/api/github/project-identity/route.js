import { handle } from '../../../../lib/http.js';
import { assertAppRepoGrant, snapshot, readIdentitySignals, AppError } from '../../../../lib/github.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request){return handle(request,async(data,token)=>{
  const {owner,repo,branch,expectedHead}=data;
  await assertAppRepoGrant(token,owner,repo);
  const current=await snapshot(token,owner,repo,branch);
  if(current.head!==expectedHead)throw new AppError('Branch đã thay đổi. Hãy phân tích lại.',409,{code:'STALE_PREVIEW'});
  return readIdentitySignals(token,owner,repo,current.files);
});}
