import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {extractIdentity,archiveIdentity,assessProjectIdentity,significantPaths,normalizeIdentity} from '../lib/project-identity.js';
import {readIdentitySignals,assertCommitProjectIdentity,createCommit} from '../lib/github.js';
import {summarizeReviewRisks} from '../lib/review-risk-center.js';
import {getPushTimeline} from '../lib/mobile-ui.js';
import {activityPresentation} from '../lib/premium-workflow.js';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/storvex-v010-identity.json',import.meta.url),'utf8'));
const files=fixture.files.map(f=>({...f,identitySignals:extractIdentity(f.path,fixture.metadata[f.path])}));
const local=archiveIdentity(files);
const remoteSignals=[...extractIdentity('package.json','{"name":"meyeube-app"}'),...extractIdentity('public/manifest.webmanifest','{"short_name":"MeYeuBe"}')];
// Target is a simulated MeYeuBe tree, not a downloaded repository snapshot.
const remote=files.map(f=>({...f,sha:'f'.repeat(40)}));
const check=(extra={})=>assessProjectIdentity({archiveFiles:files,remoteFiles:remote,localSignals:local,remoteSignals,repo:'MeYeuBe-App',filename:fixture.source,...extra});
test('real Storvex ZIP identity fixture has 23 paths and independent package/manifest/title evidence',()=>{
 assert.equal(files.length,23);assert.ok(local.some(s=>s.kind==='package'&&s.key==='storvex'));assert.ok(local.some(s=>s.kind==='manifest'&&s.key==='storvex'));assert.ok(local.some(s=>s.kind==='title'&&s.key==='storvex'));
});
test('Storvex → simulated MeYeuBe is critical even when all file paths overlap',()=>{
 const result=check();assert.equal(result.severity,'critical');assert.equal(result.localLabel,'storvex');assert.equal(result.remoteLabel,'meyeube-app');assert.equal(summarizeReviewRisks({identity:result,mismatchConsent:true}).pendingCount,1);
});
test('same project update with renamed ZIP is not blocked',()=>assert.equal(check({remoteSignals:local,repo:'Storvex',filename:'renamed.zip'}).severity,'matched'));
test('different package names are detected even with only a package patch',()=>assert.equal(check({archiveFiles:[files.find(f=>f.path==='package.json')],localSignals:local.filter(s=>s.kind==='package')}).severity,'critical'));
test('generic framework paths and identical config do not prove identity',()=>{
 const generic=['package.json','vercel.json','.env.example','tsconfig.json'].map(path=>({path,sha:'1'}));assert.equal(significantPaths(generic).size,0);
 assert.notEqual(assessProjectIdentity({archiveFiles:generic,remoteFiles:generic}).severity,'matched');
 assert.equal(normalizeIdentity('next-app'),'');
});
test('small patch without metadata is not falsely classified as another project',()=>assert.notEqual(check({archiveFiles:[{path:'public/styles.css',sha:'a'}],localSignals:[],filename:'update.zip'}).severity,'critical'));
test('new target without project evidence remains unknown',()=>assert.equal(check({remoteFiles:[],remoteSignals:[],repo:'Storvex'}).severity,'unknown'));
test('unavailable remote evidence never implies a successful identity match',()=>assert.equal(check({remoteSignals:[],incomplete:true}).severity,'uncertain'));
test('corroborated app identity versus a different repo without metadata blocks',()=>assert.equal(check({remoteSignals:[],repo:'MeYeuBe-App'}).severity,'critical'));
test('filename alone is advisory, not a hard block',()=>assert.notEqual(check({localSignals:[],filename:'Storvex.zip'}).severity,'critical'));
test('rebrand with mixed identity evidence requires review instead of pretending matched',()=>{
 const changed=[...extractIdentity('package.json','{"name":"storvex-new"}'),...extractIdentity('public/manifest.webmanifest','{"short_name":"Storvex"}')];
 assert.equal(check({remoteSignals:local,localSignals:changed,repo:'Storvex'}).severity,'uncertain');
});
function blob(content){const bytes=Buffer.from(content);const sha=createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${bytes.length}\0`),bytes])).digest('hex');return {sha,size:bytes.length,content:bytes.toString('base64'),encoding:'base64'};}
const src=blob(fixture.metadata['package.json']),dst=blob('{"name":"meyeube-app"}');
const incoming={owner:'team',repo:'MeYeuBe-App',branch:'main',expectedHead:'a'.repeat(40),message:'Update source',entries:[{path:'package.json',sha:src.sha,mode:'100644'}]};
const tree={files:[{path:'package.json',sha:dst.sha,mode:'100644',type:'blob',size:dst.size}]};
const fetchBlob=async sha=>sha===src.sha?src:dst;
test('server guard compares selected Git blobs, ignores a client assertion of matching identity',async()=>{
 await assert.rejects(()=>assertCommitProjectIdentity('TOKEN',{...incoming,identity:{severity:'matched'},projectMismatchConfirmed:true},tree,{fetchBlob}),e=>e.code==='PROJECT_IDENTITY_MISMATCH');
});
test('server guard permits same-project actual manifest',async()=>await assertCommitProjectIdentity('TOKEN',{...incoming,entries:[{path:'package.json',sha:dst.sha,mode:'100644'}]},tree,{fetchBlob}));
test('server guard fails closed when identity blob retrieval fails',async()=>await assert.rejects(()=>assertCommitProjectIdentity('TOKEN',incoming,tree,{fetchBlob:async()=>{throw Error('offline');}}),e=>e.code==='PROJECT_IDENTITY_UNAVAILABLE'));
test('server guard does not require metadata for a patch that has none',async()=>await assertCommitProjectIdentity('TOKEN',{...incoming,entries:[{path:'public/styles.css',sha:src.sha,mode:'100644'}]},tree,{fetchBlob:async()=>{throw Error('must not read');}}));
test('identity reader reports partial remote reads without calling missing evidence a match',async()=>{
 const r=await readIdentitySignals('TOKEN','team','demo',tree.files,{fetchBlob:async()=>{throw Error('offline');}});assert.deepEqual(r,{signals:[],incomplete:true});
});
test('createCommit rejects different project before Git tree/commit/ref mutations',async()=>{
 const previous=globalThis.fetch;let mutations=0;const A=incoming.expectedHead,D='d'.repeat(40);
 const res=(status,json)=>({ok:status>=200&&status<300,status,text:async()=>JSON.stringify(json)});
 globalThis.fetch=async(url,opts={})=>{
  if(opts.method!=='GET'){mutations++;throw Error('unexpected mutation');}
  if(url.includes('/user/installations?'))return res(200,{installations:[{id:42,account:{login:'team'},permissions:{contents:'write',workflows:'write'}}]});
  if(url.includes('/user/installations/42/repositories'))return res(200,{repositories:[{full_name:'team/MeYeuBe-App',permissions:{push:true}}]});
  if(url.endsWith('/repos/team/MeYeuBe-App'))return res(200,{permissions:{push:true},archived:false});
  if(url.endsWith('/git/ref/heads/main'))return res(200,{object:{sha:A}});
  if(url.endsWith(`/git/commits/${A}`))return res(200,{tree:{sha:D}});
  if(url.endsWith(`/git/trees/${D}?recursive=1`))return res(200,{truncated:false,tree:tree.files});
  if(url.endsWith(`/git/blobs/${src.sha}`))return res(200,src);
  if(url.endsWith(`/git/blobs/${dst.sha}`))return res(200,dst);
  throw Error(url);
 };
 try{await assert.rejects(()=>createCommit('TOKEN',incoming),e=>e.code==='PROJECT_IDENTITY_MISMATCH');assert.equal(mutations,0);}finally{globalThis.fetch=previous;}
});
test('failed timeline marks actual last stage; only one running step has pulse',()=>{
 assert.deepEqual(getPushTimeline('FAILED',{preview:true,failedAt:'upload'}).map(s=>s.state),['complete','failed','waiting','waiting']);
 assert.equal(getPushTimeline('COMMITTING').filter(s=>s.state==='active').length,1);
 assert.equal(activityPresentation({phase:'COMMITTING',busy:true,progress:85}).percent,null);
 assert.equal(activityPresentation({phase:'COMMITTING',serverOwned:true}).percent,null);
});
