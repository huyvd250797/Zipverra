import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {activityPresentation} from '../lib/premium-workflow.js';
import manifest from '../app/manifest.js';
const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const page=read('app/page.jsx');
const css=read('app/styles/modern-brand-v3100.css');
test('successful analysis opens review; close preserves result and selections',()=>{
 assert.match(page,/setPreview\(\{ archive, remote, changes,[\s\S]*?setReviewOpen\(true\)/);
 assert.match(page,/open=\{reviewOpen\} onClose=\{\(\) => setReviewOpen\(false\)\}/);
 const reopen=page.slice(page.indexOf('function goToReview()'),page.indexOf('function updateSelection('));
 assert.match(reopen,/setReviewOpen\(true\)/);assert.doesNotMatch(reopen,/analyze\(|setPreview\(|setExcludedPaths\(/);
 assert.match(page,/onClick=\{goToReview\}[^>]*>[^]*?Xem kết quả/);
});
test('workspace reset invalidates modal and old review',()=>{
 const reset=page.slice(page.indexOf('const reset ='),page.indexOf('async function restartWorkspace'));
 for(const call of ['setPreview(null)','setReviewOpen(false)','setExcludedPaths([])','setSensitiveConsent(false)']) assert.ok(reset.includes(call));
});
test('review footer and responsive dialog use same review data',()=>{
 assert.match(css,/width:min\(1000px,calc\(100vw - 48px\)\)/);
 assert.match(css,/inset:auto 0 var\(--zip-keyboard-inset\) 0!important/);
 assert.match(read('app/components/ModalSheet.jsx'),/rendered\.footer && <div className="z310-modal-footer">/);
 assert.equal((page.match(/onClick=\{push\}/g)||[]).length,1);
});
test('server ownership is distinct from a pending verification',()=>{
 const base={phase:'COMMITTING',busy:false,pendingCommit:{},progress:90};
 assert.equal(activityPresentation(base).tone,'warning');
 const owned=activityPresentation({...base,serverOwned:true});
 assert.equal(owned.tone,'processing');assert.equal(owned.percent,null);assert.match(owned.detail,/Có thể khóa màn hình/);
 assert.doesNotMatch(activityPresentation({...base,busy:true}).detail,/Có thể khóa màn hình/);
});
test('new icon dimensions and maskable manifest match actual PNGs',()=>{
 for (const [file,size] of [['icon-192.png',192],['icon-512.png',512],['icon-maskable-512.png',512],['apple-touch-icon.png',180]]){
 const buf=readFileSync(new URL('../public/'+file,import.meta.url));assert.equal(buf.readUInt32BE(16),size);assert.equal(buf.readUInt32BE(20),size);
 }
 assert.ok(manifest().icons.some(i=>i.purpose==='maskable'&&i.src==='/brand-v3102/icon-maskable-512.png'));
 assert.equal(manifest().theme_color,'#06121F');
});
test('OIDC SDK and brand tokens retained with explicit warning colors',()=>{
 assert.equal(JSON.parse(read('package.json')).dependencies['@vercel/blob'],'2.9.0');
 for(const hex of ['#06121F','#00C8F5','#20D98B','#F5BE42','#FF646D']) assert.ok(css.includes(hex));
});
