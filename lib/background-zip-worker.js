/** Everything after the private ZIP has reached Blob storage runs on Vercel, not iOS. */
import { get } from '@vercel/blob';
import { decodeSession } from './auth/session.js';
import { exchangeAppToken } from './auth/github-app.js';
import { readBoundedPrivateBlob } from './large-blob-finalize.js';
import { createArchiveReader } from './archive.js';
import { calculateChanges } from './operations.js';
import { preflight, snapshot, createBlob } from './github.js';
import { createReleaseBranch } from './pull-requests.js';
import { scanSourceFile, needsSensitiveConsent } from './source-security.js';
import { signBlobAttestation, assertSecureCommitEntries } from './source-security-server.js';
import { assertVerificationPayload } from './verification.js';
import { verifyZipStageTicket,assertStagedRequest,assertReviewedSelection } from './background-zip-stage.js';

export async function preparePushFromPrivateZip(data,ticket,encryptedSession,{getBlob=get}={}) {
  const session=decodeSession(encryptedSession);
  if(!session)throw new Error('Phiên GitHub không còn hiệu lực.');
  const proof=verifyZipStageTicket(ticket,session,data.zipPathname);
  assertStagedRequest(data,proof);
  let token=session.token;
  if(session.tokenExpiresAt < Date.now()+60_000) token=(await exchangeAppToken({refreshToken:session.refreshToken})).token;
  const bytes=await readBoundedPrivateBlob(data.zipPathname,{getBlob,maxBytes:proof.bytes});
  if(bytes.length!==proof.bytes)throw new Error('ZIP lưu trên server không đủ dung lượng.');
  // Node-side JSZip accepts Buffer directly; only Central Directory needs Blob.slice().
  // Avoid cloning the entire (up to 200 MiB) ZIP into a second File allocation.
  const file={name:proof.filename,size:bytes.length,
    slice:(from,to)=>new Blob([bytes.subarray(from,to)])};
  const reader=await createArchiveReader(file,()=>{},{mode:proof.archiveMode,metadataOnly:true,zipData:bytes});
  try {
    const remote=await snapshot(token,data.owner,data.repo,data.baseBranch);
    if(remote.head!==data.expectedHead)throw new Error('HEAD đã thay đổi sau Review. Hãy phân tích lại ZIP.');
    const actual=calculateChanges(reader.archive.files,remote.files,data.mode);
    assertReviewedSelection(data,actual,reader.archive.files);
    const workflowPaths=data.selectedChanges.filter(c=>/^\.github\/workflows\/[^/]+\.ya?ml$/i.test(c.path)).map(c=>c.path);
    await preflight(token,data.owner,data.repo,data.baseBranch,workflowPaths);
    const sources=new Map(reader.archive.files.map(f=>[f.path,f]));
    const entries=[];
    // Blob SHA is deterministic. Replaying interrupted staging never changes a branch.
    for(const changed of data.selectedChanges) {
      if(changed.kind==='delete') {entries.push({path:changed.path,mode:changed.mode,sha:null});continue;}
      const source=sources.get(changed.path);
      if(!source||source.sha!==changed.sha)throw new Error(`SHA nguồn không khớp Review: ${changed.path}`);
      const sourceBytes=await reader.getFile(changed.path);
      const sensitive=needsSensitiveConsent(scanSourceFile(changed.path,sourceBytes));
      if(sensitive&&data.allowSensitiveCommit!==true)throw new Error(`File nhạy cảm cần xác nhận trong Review: ${changed.path}`);
      const sha=await createBlob(token,data.owner,data.repo,Buffer.from(sourceBytes).toString('base64'));
      if(sha!==source.sha)throw new Error(`GitHub Blob không khớp ZIP: ${changed.path}`);
      entries.push({path:changed.path,mode:changed.mode,sha,sensitive});
    }
    // Mutating a release branch is intentionally delayed until all Git blobs exist.
    if(data.prRequest)await createReleaseBranch(token,{
      owner:data.owner,repo:data.repo,baseBranch:data.baseBranch,
      sourceBranch:data.branch,expectedBaseHead:data.expectedHead,
    });
    const sealedEntries=entries.map(({path,mode,sha,sensitive})=>({path,mode,sha,
      ...(sha!==null?{proof:signBlobAttestation({owner:data.owner,repo:data.repo,path,sha,sensitive},session)}:{})}));
    const payload={owner:data.owner,repo:data.repo,branch:data.branch,expectedHead:data.expectedHead,
      message:data.message,entries:sealedEntries,allowSensitiveCommit:data.allowSensitiveCommit===true,
      ...(data.prRequest?{prRequest:data.prRequest}:{})};
    assertVerificationPayload(payload);
    assertSecureCommitEntries(payload,session);
    return payload;
  } finally {reader.close();}
}
