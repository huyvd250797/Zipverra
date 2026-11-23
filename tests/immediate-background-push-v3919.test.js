import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createZipStageTicket,verifyZipStageTicket,assertStagedRequest,assertReviewedSelection } from '../lib/background-zip-stage.js';
import { stagedPushJobToken } from '../lib/background-job.js';
const read=name=>readFileSync(new URL(`../${name}`,import.meta.url),'utf8');
const env={SESSION_SECRET:'test-only-secret-abcdefghijklmnopqrstuvwxyz123456789'};
const session={user:{id:121,login:'alice'}};
const source={owner:'alice',repo:'repo',branch:'main',filename:'Project-V0.7.0.zip',archiveMode:'standard',bytes:150_000};
const now=1_000_000;
test('ZIP staging ticket is account and pathname bound, expires, and enforces size',()=>{
 const staged=createZipStageTicket(source,session,env,now);
 const valid=verifyZipStageTicket(staged.ticket,session,staged.pathname,env,now+1000);
 assert.equal(valid.bytes,source.bytes);
 assert.equal(valid.repo,source.repo);
 assert.throws(()=>verifyZipStageTicket(staged.ticket,{user:{id:122}},staged.pathname,env,now+1000));
 assert.throws(()=>verifyZipStageTicket(staged.ticket,session,'zipverra-background/121/forged.zip',env,now+1000));
 assert.throws(()=>verifyZipStageTicket(staged.ticket,session,staged.pathname,env,now+5*3600000));
 assert.throws(()=>createZipStageTicket({...source,bytes:201*1024*1024},session,env,now));
 assert.throws(()=>createZipStageTicket({...source,filename:'../unsafe.zip'},session,env,now));
});
test('server refuses edited or fabricated Review selections even if ZIP transfer succeeded',()=>{
 const changes=[{path:'app/page.js',kind:'modify',bytes:9,mode:'100644'}];
 const files=[{path:'app/page.js',sha:'a'.repeat(40),bytes:9,mode:'100644'}];
 const good=[{...changes[0],sha:files[0].sha}];
 assert.equal(assertReviewedSelection({selectedChanges:good},changes,files),true);
 assert.throws(()=>assertReviewedSelection({selectedChanges:[{...good[0],sha:'b'.repeat(40)}]},changes,files));
 assert.throws(()=>assertReviewedSelection({selectedChanges:[{...good[0],path:'fake.js'}]},changes,files));
 assert.throws(()=>assertReviewedSelection({selectedChanges:[good[0],good[0]]},changes,files));
 assert.throws(()=>assertReviewedSelection({selectedChanges:[{...good[0],kind:'delete'}]},changes,files));
});
test('start request is bound to signed ZIP destination, selected changes and explicit consent',()=>{
 const bound={...source};
 const base={owner:'alice',repo:'repo',baseBranch:'main',branch:'main',filename:source.filename,
  archiveMode:'standard',mode:'merge',expectedHead:'c'.repeat(40),message:'v0.7.0 update',
  zipPathname:'zipverra-background/121/abc.zip',selectedChanges:[{path:'app/page.js',kind:'modify',mode:'100644',bytes:9,sha:'a'.repeat(40)}],allowSensitiveCommit:false};
 assert.equal(assertStagedRequest(base,bound),true);
 assert.throws(()=>assertStagedRequest({...base,repo:'other'},bound));
 assert.throws(()=>assertStagedRequest({...base,selectedChanges:[]},bound));
 assert.throws(()=>assertStagedRequest({...base,branch:'other'},bound));
 assert.throws(()=>assertStagedRequest({...base,mode:'sync',selectedChanges:[{path:'gone.js',kind:'delete',mode:'100644',bytes:0}]},bound));
 assert.equal(assertStagedRequest({...base,mode:'sync',allowSyncDeletion:true,selectedChanges:[{path:'gone.js',kind:'delete',mode:'100644',bytes:0}]},bound),true);
 assert.notEqual(stagedPushJobToken(base,session),stagedPushJobToken({...base,allowSensitiveCommit:true},session));
 assert.notEqual(stagedPushJobToken(base,session),stagedPushJobToken({...base,zipPathname:'zipverra-background/121/other.zip'},session));
});
test('review-time private upload precedes acknowledgment; all GitHub mutations are server-only',()=>{
 const ui=read('app/page.jsx'),server=read('lib/background-zip-worker.js'),start=read('app/api/github/background-push/start/route.js');
 assert.match(ui,/void prepareBackgroundZip\(file,input,archiveMode\)/);
 assert.match(ui,/access:'private'/);
 assert.match(ui,/const canSubmitPush = pushReadiness\.ready && zipStageView\.ready/);
 assert.match(ui,/requestOnce\('background-push\/start',data\)/);
 assert.match(server,/await createBlob\(token,data.owner,data.repo/);
 assert.match(server,/await preflight\(token,data.owner,data.repo,data.baseBranch,workflowPaths\)/);
 assert.match(server,/assertSecureCommitEntries\(payload,session\)/);
 assert.match(start,/await start\(immediateBackgroundPushWorkflow/);
 assert.match(start,/experimental_minRetention:'24h'/);
 assert.doesNotMatch(ui,/await uploadBlobsInBatches\(/);
 assert.match(read('app/api/large-upload/route.js'),/ttlDays:1/);
 assert.match(read('lib/large-blob-cleanup.js'),/BACKGROUND_ZIP_PREFIX/);
});
