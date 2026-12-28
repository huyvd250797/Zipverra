from playwright.sync_api import sync_playwright
import io,zipfile,hashlib,base64,os,time,json
OUT=os.environ.get('ZIPVERRA_QA_OUT','/tmp/zipverra-qa')
os.makedirs(OUT,exist_ok=True)
def zipbytes(project):
 b=io.BytesIO()
 with zipfile.ZipFile(b,'w') as z:
  z.writestr('package.json','{"name":"'+project+'","version":"2.0.0"}')
  z.writestr('src/index.js','export const x = 2;')
  z.writestr('src/new.js','export const y = 3;')
 return b.getvalue()
repos=[{'id':1,'full_name':'qa/Storvex','default_branch':'main','private':True},{'id':2,'full_name':'qa/MeYeuBe','default_branch':'main','private':True}]
states={}
def mock(route):
 url=route.request.url
 if '/api/auth/session' in url: return route.fulfill(json={'authenticated':True,'user':{'login':'qa'}})
 if '/api/github/' not in url: return route.continue_()
 end=url.split('/api/github/')[1]; d=route.request.post_data_json or {}
 if end=='repos': res={'repos':repos,'installations':[{'account':'qa'}]}
 elif end=='branches': res={'branches':[{'name':'main'},{'name':'dev'}]}
 elif end=='snapshot': res={'head':'a'*40,'files':[{'type':'blob','path':x,'mode':'100644','sha':'b'*40} for x in ['package.json','src/index.js','src/old.js']]}
 elif end=='project-identity':
  name=d.get('repo','Storvex');res={'signals':[{'kind':'package','key':name.lower(),'label':name}],'incomplete':False}
 elif end=='history': res={'commits':[]}
 elif end=='preflight': res={'ok':True}
 elif end=='blob':
  raw=base64.b64decode(d['content']); sha=hashlib.sha1(('blob '+str(len(raw))+'\0').encode()+raw).hexdigest()
  proof=base64.urlsafe_b64encode(json.dumps({'exp':int((time.time()+3600)*1000)}).encode()).decode().rstrip('=')+'.fake'
  time.sleep(.25);res={'sha':sha,'proof':proof}
 elif end=='background-push/start': res={'runId':'mock-run','receipt':'mock-receipt'}
 elif end=='background-push/status':
  k=route.request.frame.page
  n=states.get(k,0);states[k]=n+1
  res={'repo':'qa/Storvex','branch':'main','status':'running'} if n==0 else {'repo':'qa/Storvex','branch':'main','status':'completed','result':{'state':'succeeded','outcome':{'sha':'c'*40,'verified':True,'url':'https://github.com/qa/Storvex/commit/'+'c'*40}}}
 else: return route.fulfill(status=400,json={'error':'Mock route not implemented: '+end})
 route.fulfill(json=res)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in [(1440,900),(900,720),(390,844)]:
  pg=b.new_page(viewport={'width':width,'height':height},service_workers='block')
  errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.route('**/api/**',mock)
  pg.goto('http://127.0.0.1:3186',wait_until='networkidle')
  pg.wait_for_selector('.z310-welcome .button',timeout=12000)
  pg.screenshot(path=f'{OUT}/{width}-initial.png')
  assert pg.locator('.z310-welcome').is_visible()
  assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth+2')
  pg.locator('.z310-welcome .button').click()
  pg.locator('dialog[open] .zip-repo-option').filter(has_text='qa/Storvex').click()
  pg.wait_for_selector('.drop-zone:not(.locked)',timeout=10000)
  pg.wait_for_timeout(400);pg.screenshot(path=f'{OUT}/{width}-upload.png')
  pg.locator('input[type=file]#file').set_input_files({'name':'Storvex-V2.0.0.zip','mimeType':'application/zip','buffer':zipbytes('storvex')})
  pg.wait_for_selector('dialog.z310-review-modal[open]',timeout=20000)
  pg.wait_for_timeout(400);pg.screenshot(path=f'{OUT}/{width}-review.png')
  r=pg.locator('dialog.z310-review-modal')
  bb=r.bounding_box()
  if width>760: assert abs(bb['x']+bb['width']/2-width/2)<3
  else: assert abs(bb['y']+bb['height']-height)<5
  r.get_by_role('button',name='Đóng',exact=True).click();pg.wait_for_timeout(350)
  pg.locator('.z310-upload-result .workflow-next').click();pg.wait_for_selector('dialog.z310-review-modal[open]')
  pg.locator('dialog.z310-review-modal[open] .z310-review-footer .primary').click()
  pg.wait_for_selector('dialog.z311-confirm-modal[open]')
  pg.wait_for_timeout(400);pg.screenshot(path=f'{OUT}/{width}-confirm.png')
  pg.locator('dialog.z311-confirm-modal .z312-dialog-actions .secondary').click()
  pg.wait_for_selector('dialog.z310-review-modal[open]')
  pg.locator('dialog.z310-review-modal .z310-review-footer .secondary').click()
  pg.wait_for_timeout(400)
  pg.locator('input[type=file]#file').set_input_files({'name':'MeYeuBe-V2.0.0.zip','mimeType':'application/zip','buffer':zipbytes('meyeube')})
  pg.wait_for_selector('dialog.z311-confirm-modal[open] .z311-mismatch',timeout=20000)
  pg.wait_for_timeout(400);pg.screenshot(path=f'{OUT}/{width}-mismatch.png')
  pg.locator('dialog.z311-confirm-modal .zip-modal-close').click();pg.wait_for_timeout(350)
  for tab in ['activity','history','settings']:
   nav='.desktop-workspace-nav' if width>760 else '.mobile-bottom-nav'
   name={'activity':'Activity','history':'History','settings':'Settings'}[tab]
   pg.locator(nav).get_by_role('button',name='Mở '+name,exact=True).click()
   pg.wait_for_selector(f'main[data-active-view={tab}]');pg.wait_for_timeout(350)
   pg.screenshot(path=f'{OUT}/{width}-{tab}.png')
   assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth+2'),f'overflow {width} {tab}'
  pg.get_by_role('button',name='Light',exact=True).click();pg.wait_for_timeout(250)
  assert pg.locator('html').get_attribute('data-theme')=='light'
  pg.screenshot(path=f'{OUT}/{width}-light-settings.png')
  nav='.desktop-workspace-nav' if width>760 else '.mobile-bottom-nav'
  pg.locator(nav).get_by_role('button',name='Mở Upload & Review' if width>760 else 'Mở Upload',exact=True).click()
  pg.wait_for_selector('main[data-active-view=home]')
  pg.locator('input[type=file]#file').set_input_files({'name':'Storvex-V2.0.0.zip','mimeType':'application/zip','buffer':zipbytes('storvex')})
  pg.wait_for_selector('dialog.z310-review-modal[open]',timeout=15000)
  pg.locator('dialog.z310-review-modal .z310-review-footer .primary').click()
  pg.wait_for_selector('dialog.z311-confirm-modal[open]')
  pg.locator('dialog.z311-confirm-modal .zip396-sheet-push').click()
  pg.wait_for_selector('.zip3918-background-job',timeout=15000)
  pg.screenshot(path=f'{OUT}/{width}-running.png')
  pg.wait_for_selector('dialog.z311-success-modal[open]',timeout=15000);pg.wait_for_timeout(400)
  pg.screenshot(path=f'{OUT}/{width}-success.png')
  pg.locator('dialog.z311-success-modal .z312-dialog-actions .secondary').click();pg.wait_for_timeout(400)
  pg.locator('.z311-result-compact .button').click();pg.wait_for_selector('dialog.z311-success-modal[open]')
  assert not errors, errors
  print(f'PASS {width}x{height} initial/upload/review/reopen/confirm/mismatch/activity/history/settings/light/mock background push/success/reopen',flush=True)
  pg.close()
 b.close()
