import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {zipStageUi,explainZipStageError} from '../lib/zip-stage-ui.js';
const read = path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
const file={name:'test.zip',size:1024};
test('ZIP stage cannot silently pass before upload is fully acknowledged',()=>{
 for(const stage of [null,{state:'uploading',percentage:0},{state:'uploading',percentage:100},{state:'failed',error:'offline'}]){
   assert.equal(zipStageUi(stage,file).ready,false);
 }
 assert.equal(zipStageUi({state:'ready',filename:'test.zip',bytes:1024},file).ready,true);
});
test('ZIP staging receipt must match the selected filename and exact size',()=>{
 assert.equal(zipStageUi({state:'ready',filename:'different.zip',bytes:1024},file).code,'MISMATCH');
 assert.equal(zipStageUi({state:'ready',filename:'test.zip',bytes:2048},file).ready,false);
});
test('ZIP staging failure offers retry and concrete configuration help',()=>{
 const failure=zipStageUi({state:'failed',error:'Private Blob chưa được cấu hình.'},file);
 assert.equal(failure.retry,true);
 assert.match(failure.detail,/BLOB_READ_WRITE_TOKEN/);
 assert.match(explainZipStageError('Failed to fetch'),/mạng/);
 assert.match(explainZipStageError('Upload timed out'),/gián đoạn/);
});
test('upload progress clamps to 0–100 with visible stage status',()=>{
 assert.match(zipStageUi({state:'uploading',percentage:33.7},file).label,/33%/);
 assert.match(zipStageUi({state:'uploading',percentage:101},file).label,/100%/);
 assert.match(zipStageUi({state:'uploading',percentage:-7},file).label,/0%/);
});
test('confirmation sheet shows ZIP blocker and retry, and staging can be aborted safely',()=>{
 const ui=read('app/page.jsx');
 assert.match(ui,/\!zipStageView\.ready && <div className=/);
 assert.match(ui,/zipStageView\.retry && <button type="button" className="button secondary full"/);
 assert.match(ui,/const canSubmitPush = pushReadiness\.ready && zipStageView\.ready/);
 assert.match(ui,/abortSignal:controller\.signal/);
 assert.match(ui,/zipStageAbortRef\.current\?\.abort\(\)/);
 assert.match(ui,/setDecisionSheetOpen\(true\);\s*setPhase\(PUSH_STAGES\.FAILED\)/);
});
test('server checks Private Blob setup and exact pathname before starting Workflow',()=>{
 const api=read('app/api/github/background-push/start/route.js');
 assert.match(api,/PRIVATE_BLOB_REQUIRED/);
 assert.match(api,/blob\.pathname!==data\.zipPathname/);
 assert.ok(api.indexOf('blob.pathname!==data.zipPathname')<api.indexOf('const jobToken='));
});
