import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { blobAuthMode, blobServerOptions, largeBlobUploadConstraints } from '../lib/blob-auth.js';
import { uploadLargeSourceFile } from '../lib/large-blob-client.js';
import { createLargeBlobTicket, verifyLargeBlobTicket } from '../lib/large-blob-ticket.js';
import { LIMITS } from '../lib/constants.js';
const oidc={BLOB_STORE_ID:'store_example',BLOB_WEBHOOK_PUBLIC_KEY:'public-key'};
const legacy={BLOB_READ_WRITE_TOKEN:'legacy-secret'};
const bytes=new Uint8Array(LIMITS.directFileBytes+1);
const source={path:'data/large.json',bytes:bytes.length,sha:createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')};
const input={owner:'example',repo:'test',branch:'main'};
const read=file=>readFileSync(new URL(`../${file}`,import.meta.url),'utf8');

test('OIDC-only project needs no read-write token; OIDC takes precedence over legacy config',()=>{
  assert.equal(blobAuthMode(oidc),'oidc');
  assert.equal(blobAuthMode({...oidc,...legacy}),'oidc');
  assert.deepEqual(blobServerOptions({...oidc,...legacy}),{storeId:'store_example'});
});
test('legacy token remains supported; blank or incomplete config fails closed',()=>{
  assert.equal(blobAuthMode(legacy),'legacy');
  assert.deepEqual(blobServerOptions(legacy),{token:'legacy-secret'});
  for(const env of [{},{BLOB_READ_WRITE_TOKEN:'  '},{BLOB_STORE_ID:'store_example'},{BLOB_WEBHOOK_PUBLIC_KEY:'key'}]) {
    assert.equal(blobAuthMode(env),null);
    assert.throws(()=>blobServerOptions(env),/Private Vercel Blob/);
  }
});
test('OIDC delegation is path-bound, put-only, size-limited, short-lived and based on a verified ticket',()=>{
  const env={SESSION_SECRET:'s'.repeat(64)}; const user={user:{id:123}}; const now=1_000_000;
  const ticket=createLargeBlobTicket({...input,...source},user,env,now);
  const proof=verifyLargeBlobTicket(ticket.ticket,user,ticket.pathname,env,now+1);
  assert.deepEqual(largeBlobUploadConstraints(ticket.pathname,proof,now+1),{
    pathname:ticket.pathname,operations:['put'],allowedContentTypes:['application/octet-stream'],maximumSizeInBytes:bytes.length,validUntil:now+1+300_000});
  assert.equal(largeBlobUploadConstraints(ticket.pathname,proof,proof.exp-1).validUntil,proof.exp);
  assert.throws(()=>verifyLargeBlobTicket(ticket.ticket,{user:{id:124}},ticket.pathname,env,now+1));
  assert.throws(()=>verifyLargeBlobTicket(ticket.ticket,user,'other/path',env,now+1));
});
for(const transport of ['oidc','legacy']) test(`${transport} browser upload uses the correct SDK method then the same secure finalize`,async()=>{
  const calls=[]; const progress=[]; const pathname='zipverra-large/123/test';
  const request=async(action,payload)=>{calls.push(action); if(action==='large-blob/ticket') {
    assert.equal(payload.sha,source.sha); return {pathname,ticket:'signed-ticket',transport};
  } assert.equal(action,'large-blob/finalize'); assert.deepEqual(payload,{pathname,ticket:'signed-ticket',allowSensitiveUpload:true}); return {sha:source.sha};};
  const send=async(path,file,options)=>{calls.push(transport); assert.equal(path,pathname);assert.equal(file.size,bytes.length); assert.equal(options.access,'private');assert.equal(options.multipart,true);assert.equal(options.clientPayload,'signed-ticket');assert.equal(options.handleUploadUrl,'/api/large-upload'); options.onUploadProgress({percentage:73});return {pathname};};
  const forbidden=async()=>{assert.fail('wrong transport');};
  const result=await uploadLargeSourceFile({source,bytes,input,allowSensitiveUpload:true,request,uploadPrivate:transport==='legacy'?send:forbidden,uploadPresigned:transport==='oidc'?send:forbidden,onUploadProgress:p=>progress.push(p)});
  assert.equal(result.sha,source.sha);assert.deepEqual(calls,['large-blob/ticket',transport,'large-blob/finalize']);assert.deepEqual(progress,[73]);
});
test('missing or unknown transport blocks upload instead of silently downgrading',async()=>{
  for(const transport of [undefined,'unknown']) await assert.rejects(uploadLargeSourceFile({source,bytes,input,request:async()=>({pathname:'x',ticket:'x',transport}),uploadPrivate:()=>assert.fail(),uploadPresigned:()=>assert.fail()}),/không tương thích/);
});
test('all server-side private operations share auth policy and SDK supports both upload protocols',()=>{
  const ticket=read('app/api/github/large-blob/ticket/route.js');
  const upload=read('app/api/large-upload/route.js');
  const pkg=JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies['@vercel/blob'],'2.9.0');
  assert.match(ticket,/blobAuthMode\(\)/);assert.match(ticket,/createLargeBlobTicket\(data,session\),transport/);
  assert.match(upload,/handleUploadPresigned\(/);assert.match(upload,/handleUpload\(/);assert.match(upload,/issueSignedToken\(/);
  assert.match(upload,/await authorize\(pathname,clientPayload\)/);assert.match(upload,/allowOverwrite:false/);
  for(const path of ['app/api/github/large-blob/finalize/route.js','app/api/github/large-blob/discard/route.js','app/api/maintenance/large-blob-cleanup/route.js']) assert.match(read(path),/blobServerOptions\(\)/);
  assert.doesNotMatch(read('app/page.jsx')+read('lib/large-blob-client.js'),/BLOB_READ_WRITE_TOKEN|BLOB_STORE_ID|BLOB_WEBHOOK_PUBLIC_KEY/);
});
