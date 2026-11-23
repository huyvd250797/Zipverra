/** Signed private ZIP staging tickets. A ticket grants temporary upload/storage access,
 * never permission to commit, and is bound to the signed-in GitHub account and repo. */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { archiveCapacity } from './constants.js';
import { assertRepoCoordinates } from './paths.js';

export const ZIP_STAGE_PREFIX = 'zipverra-background/';
export const ZIP_STAGE_TTL_MS = 4 * 60 * 60 * 1000;
const NONCE = /^[a-f0-9]{32}$/;
function secret(env) {
  if (typeof env.SESSION_SECRET !== 'string' || env.SESSION_SECRET.length < 32) throw new Error('SESSION_SECRET chưa được cấu hình.');
  return env.SESSION_SECRET;
}
function signature(encoded,env) { return createHmac('sha256',secret(env)).update(encoded).digest(); }
export function createZipStageTicket(data,session,env=process.env,now=Date.now()) {
  if (!Number.isSafeInteger(session?.user?.id) || session.user.id<1) throw new Error('Phiên GitHub không hợp lệ.');
  assertRepoCoordinates(data?.owner,data?.repo,data?.branch);
  const filename=data?.filename;
  if(typeof filename!=='string'||filename.length>240||!filename.toLowerCase().endsWith('.zip')||/[\\/\x00-\x1f]/.test(filename)) throw new Error('Tên ZIP không hợp lệ.');
  const mode=data?.archiveMode;
  const limit=archiveCapacity(mode);
  if(!Number.isSafeInteger(data?.bytes)||data.bytes<1||data.bytes>limit.zipBytes) throw new Error('Dung lượng ZIP vượt giới hạn.');
  const nonce=randomBytes(16).toString('hex');
  const payload={v:1,uid:session.user.id,owner:data.owner,repo:data.repo,branch:data.branch,
    filename,archiveMode:mode,bytes:data.bytes,nonce,exp:now+ZIP_STAGE_TTL_MS};
  const encoded=Buffer.from(JSON.stringify(payload)).toString('base64url');
  return {ticket:`${encoded}.${signature(encoded,env).toString('base64url')}`,
    pathname:`${ZIP_STAGE_PREFIX}${session.user.id}/${nonce}.zip`};
}
export function verifyZipStageTicket(ticket,session,pathname,env=process.env,now=Date.now()) {
  if(!Number.isSafeInteger(session?.user?.id)||typeof ticket!=='string'||ticket.length>2000||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(ticket)) throw new Error('Chứng nhận ZIP không hợp lệ.');
  const [encoded,mac]=ticket.split('.');
  const expected=signature(encoded,env),actual=Buffer.from(mac,'base64url');
  if(actual.length!==expected.length||!timingSafeEqual(actual,expected))throw new Error('Chữ ký ZIP không hợp lệ.');
  let data;
  try {data=JSON.parse(Buffer.from(encoded,'base64url').toString('utf8'));}catch{throw new Error('Chứng nhận ZIP bị hỏng.');}
  if(data.v!==1||data.uid!==session.user.id||!NONCE.test(data.nonce||'')||
    pathname!==`${ZIP_STAGE_PREFIX}${data.uid}/${data.nonce}.zip`||
    !Number.isSafeInteger(data.exp)||data.exp<=now||data.exp>now+ZIP_STAGE_TTL_MS||
    !Number.isSafeInteger(data.bytes)||data.bytes<1||data.bytes>archiveCapacity(data.archiveMode).zipBytes||
    typeof data.filename!=='string'||data.filename.length>240||!data.filename.toLowerCase().endsWith('.zip'))
    throw new Error('Chứng nhận ZIP hết hạn hoặc không đúng tệp.');
  assertRepoCoordinates(data.owner,data.repo,data.branch);
  return data;
}
/** Verify the user's Review against freshly decoded ZIP and remote tree; never trust paths alone. */
export function assertReviewedSelection(request,actualChanges,archiveFiles) {
  const selected=request?.selectedChanges;
  if(!Array.isArray(selected)||!selected.length||selected.length>2500) throw new Error('Chưa chọn file để Push.');
  const changes=new Map(actualChanges.map(c=>[c.path,c]));
  const source=new Map(archiveFiles.map(f=>[f.path,f]));
  const seen=new Set();
  for(const row of selected) {
    if(!row||typeof row.path!=='string'||seen.has(row.path)) throw new Error('Danh sách Review có đường dẫn trùng.');
    seen.add(row.path);
    const match=changes.get(row.path);
    if(!match||match.kind!==row.kind||match.mode!==row.mode||match.bytes!==row.bytes)
      throw new Error(`Review đã thay đổi hoặc không khớp GitHub: ${row.path}`);
    if(row.kind!=='delete' && (source.get(row.path)?.sha!==row.sha||!/^[a-f0-9]{40}$/i.test(row.sha||'')))
      throw new Error(`SHA ZIP đã thay đổi: ${row.path}`);
  }
  return true;
}
export function assertStagedRequest(data,bound) {
  if(!data||typeof data!=='object'||!bound||data.owner!==bound.owner||data.repo!==bound.repo||data.baseBranch!==bound.branch||
    data.filename!==bound.filename||data.archiveMode!==bound.archiveMode||
    !['merge','sync'].includes(data.mode)||!/^[a-f0-9]{40}$/i.test(data.expectedHead||'')||
    typeof data.message!=='string'||!data.message.trim()||data.message.length>200||
    (data.allowSensitiveCommit!==undefined&&typeof data.allowSensitiveCommit!=='boolean')||
    (data.allowSyncDeletion!==undefined&&typeof data.allowSyncDeletion!=='boolean')) throw new Error('Dữ liệu xác nhận Push không hợp lệ.');
  if(data.prRequest) {
    if(data.prRequest.owner!==data.owner||data.prRequest.repo!==data.repo||data.prRequest.baseBranch!==data.baseBranch||
      data.prRequest.sourceBranch!==data.branch||data.branch===data.baseBranch||
      typeof data.prRequest.title!=='string')throw new Error('Dữ liệu Pull Request không khớp Review.');
  } else if(data.branch!==data.baseBranch) throw new Error('Nhánh Push không khớp Review.');
  if(!Array.isArray(data.selectedChanges)||!data.selectedChanges.length||data.selectedChanges.length>2500)
    throw new Error('Danh sách thay đổi không hợp lệ.');
  if(data.mode==='sync' && data.selectedChanges.some(c=>c?.kind==='delete') && data.allowSyncDeletion!==true)
    throw new Error('Cần xác nhận xóa file khi đồng bộ.');
  const seen=new Set();
  for(const c of data.selectedChanges){
    if(!c||typeof c.path!=='string'||c.path.length>900||seen.has(c.path)||!['add','modify','delete'].includes(c.kind)||
      !['100644','100755'].includes(c.mode)||!Number.isSafeInteger(c.bytes)||c.bytes<0||c.bytes>20*1024*1024||
      (c.kind!=='delete'&&!/^[a-f0-9]{40}$/i.test(c.sha||'')))throw new Error('Manifest Review không hợp lệ.');
    seen.add(c.path);
  }
  return true;
}
