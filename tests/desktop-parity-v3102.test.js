import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import manifest from '../app/manifest.js';
import {APP_VERSION} from '../lib/pwa-reliability.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const page=read('app/page.jsx'),css=read('app/styles/desktop-parity-v3102.css');
test('desktop parity override follows all legacy workspace CSS',()=>{
 const layout=read('app/layout.jsx');
 assert.ok(layout.indexOf('desktop-parity-v3102.css')>layout.indexOf('streamlined-push-v3101.css'));
 assert.match(page,/data-z312-desktop="true"/);
 assert.match(css,/@media\(min-width:761px\)/);
 for(const view of ['home','activity','history','settings']) assert.ok(css.includes('data-active-view="'+view+'"'));
});
test('brand URLs are shared and never reuse the old cache keys',()=>{
 assert.equal(APP_VERSION,'3.10.2');
 for(const icon of manifest().icons) assert.ok(existsSync(new URL('../public'+icon.src,import.meta.url)));
 assert.ok(manifest().icons.every(i=>i.src.startsWith('/brand-v3102/')));
 assert.equal((page.match(/\/brand-v3102\/icon-light.svg/g)||[]).length,2);
 assert.match(read('app/components/SplashScreen.jsx'),/brand-v3102\/icon.svg/);
 assert.match(read('public/sw.js'),/zipverra-public-v3.10.2/);
 for (const name of ['icon.svg','icon-light.svg','favicon.svg','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png']) assert.deepEqual(readFileSync(new URL('../public/'+name,import.meta.url)),readFileSync(new URL('../public/brand-v3102/'+name,import.meta.url)));
});
test('shared confirmation still calls one gated push with cancel first',()=>{
 const consent=page.slice(page.indexOf('className="zip396-sheet z311-unified-consent"'),page.indexOf('{completedResult && <ModalSheet'));
 assert.ok(consent.indexOf('Quay lại Review')<consent.indexOf('onClick={push}'));
 assert.match(consent,/disabled=\{!canSubmitPush\}/);
 assert.match(page,/preview\.identity\?\.severity==='critical'/);
 assert.equal((page.match(/onClick=\{push\}/g)||[]).length,1);
});
test('desktop target controls cannot open during unresolved background work',()=>{
 const session=page.slice(page.indexOf('className="desktop-session-bar"'),page.indexOf('<WorkflowStrip'));
 assert.match(session,/disabled=\{!auth.authenticated \|\| busy \|\| Boolean\(backgroundJob \|\| pendingCommit \|\| pendingPR\)\}/);
});
