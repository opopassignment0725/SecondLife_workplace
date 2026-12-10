from pathlib import Path
import re,json,os,shutil
from playwright.sync_api import sync_playwright,expect
web=Path(__file__).resolve().parents[1]; assets=web/'assets'
# Load the exact JS source into an about:blank test document because the sandbox blocks navigation to HTTP/file URLs.
# Only module loading, history and external API are replaced; production DOM code and event handlers are unchanged.
order=['model.js','postcode-data.js','locality-references.js','district-links.js','district-links-extra.js','district-candidates.js','district-spatial.js','address.js','config.js','api.js','catalog-data.js','app.js']
modules=[]
for name in order:
 s=(assets/name).read_text()
 imports=[]
 def repl(m):
  bindings=re.sub(r'\bas\b',':',m[1]);imports.append(f'const {{{bindings}}}=mods[{json.dumps(m[2])}];');return ''
 s=re.sub(r"import\s*\{([^}]+)\}\s*from\s*['\"]\./([^'\"]+)['\"];",repl,s)
 exports=re.findall(r'\bexport\s+(?:async\s+)?(?:const|function|class)\s+(\w+)',s)
 s=re.sub(r'\bexport\s+(?=(?:async\s+)?(?:const|function|class)\s+)', '',s)
 extra=''
 if name=='app.js':
  extra="""window.__addressTest={setData:(v)=>{data=v;loading=false;error='';},sellingForm,openAddress,profile,render,inspect:()=>data};"""
 modules.append(f'mods[{json.dumps(name)}]=(()=>{{'+''.join(imports)+s+'\n'+extra+'\nreturn {'+','.join(exports)+'};})();')
script='(()=>{const mods={};'+''.join(modules)+'})()'
results=[]
def ok(s):results.append(s);print('PASS',s,flush=True)
with sync_playwright() as pw:
 executable=os.environ.get('SECONDLIFE_CHROMIUM') or shutil.which('chromium') or shutil.which('chrome');browser=pw.chromium.launch(executable_path=executable,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1280,'height':900});page.goto('about:blank')
 page.set_content('<div id="root"></div><div id="toasts"></div><dialog id="dialog"></dialog>')
 page.add_style_tag(content=(assets/'styles.css').read_text()); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.evaluate("""()=>{let stored=new Map();Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)}});history.replaceState=()=>{};history.pushState=()=>{};window.__requests=[];window.fetch=async(url,opts)=>{window.__requests.push({url,body:opts?.body?JSON.parse(opts.body):null});if(url.endsWith('/auth/check-email'))return {ok:true,status:200,json:async()=>({available:true})};return {ok:false,status:400,json:async()=>({detail:'Test API: request captured'})}};}""")
 page.evaluate(script)
 page.get_by_role('button',name='Create account',exact=True).click();page.locator('input[name=name]').fill('Test User');page.locator('input[name=email]').fill('test@example.com');page.locator('input[name=password]').fill('Password1');page.locator('input[name=confirm]').fill('Password1');page.locator('input[name=terms]').check();page.get_by_role('button',name='Continue').click()
 form=page.locator('form[data-form=register-address]');expect(form).to_be_visible();ok('Real two-step registration renders shared address form')
 def field(name):return form.locator(f'[name={name}]')
 def panel(kind):return form.locator(f'[data-address-picker={kind}]')
 def choose(kind,value):
  panel(kind).locator('[data-address-choose]').click();panel(kind).locator(f'[data-address-value="{value}"]').first.click()
 def vals():return {k:field(k).input_value() for k in ['state','district','city','postcode']}
 field('state').select_option('Negeri Sembilan');choose('district','Port Dickson');choose('city','Lukut');expect(field('postcode')).to_have_value('71010')
 panel('postcode').locator('[data-address-choose]').click();expect(panel('postcode').locator('[data-address-value]')).to_have_count(1);expect(panel('postcode').locator('[data-address-value]')).to_have_text('71010');ok('Select State > Port Dickson district > Lukut: only 71010 appears')
 field('postcode').fill('71000');expect(panel('postcode').locator('[data-address-value]')).to_have_count(0);expect(field('city')).to_have_value('Lukut');expect(field('district')).to_have_value('Port Dickson');expect(form.locator('[data-unlisted-confirm]')).to_be_visible();ok('Typing unrelated 71000 neither shows Port Dickson city nor overwrites Lukut')
 field('phone').fill('0123456789');field('house').fill('No. 18');form.get_by_role('button',name='Create account',exact=True).click();expect(form.locator('[data-form-error]')).to_contain_text('not matched');assert [r['url'].rsplit('/',1)[-1] for r in page.evaluate('window.__requests')]==['check-email'];ok('Unconfirmed mismatch blocks registration submission')
 field('postcode').fill('71010');expect(form.locator('[data-unlisted-confirm]')).to_be_hidden();expect(form.locator('[data-address-preview]')).to_contain_text('71010 Lukut');expect(form.locator('[data-postal-reference]')).to_contain_text('Port Dickson');ok('Correct postcode restores valid address and separates postal reference')
 form.locator('[data-postcode-reset]').click();expect(field('state')).to_have_value('');field('postcode').fill('71010');expect(field('state')).to_have_value('Negeri Sembilan');expect(field('district')).to_have_value('Port Dickson');expect(field('city')).to_have_value('');
 expect(panel('postcode').locator('[data-address-value]')).to_have_count(2);panel('postcode').locator('[data-address-city="Lukut"]').click();expect(field('city')).to_have_value('Lukut');expect(field('postcode')).to_have_value('71010');ok('Reverse postcode lookup explicitly chooses locality instead of assuming postal town')
 form.get_by_role('button',name='Create account',exact=True).click();expect(form.locator('[data-form-error]')).to_contain_text('Test API'); req=page.evaluate('window.__requests.at(-1)');assert req['body']['address']['parts']['city']=='Lukut' and req['body']['address']['parts']['postcode']=='71010';assert 'confirmUnlisted' not in req['body']['address'];ok('Real registration submit handler sends correct structured address to mock API')
 field('state').select_option('Perlis');expect(field('district')).to_have_value('');expect(field('district')).to_have_attribute('readonly','');expect(field('postcode')).to_have_value('');field('postcode').fill('01000');expect(field('city')).to_have_value('Kangar');expect(field('postcode')).to_have_value('01000');expect(form.locator('[data-address-preview]')).not_to_contain_text('Not applicable');ok('Change state clears descendants; Perlis preserves leading zero and no district')
 # Verify actual modal entry points (not a hand-written mock address form).
 page.evaluate("""()=>window.__addressTest.setData({actor:'USR0001',accounts:[{id:'USR0001',name:'Test Member',email:'test@example.com',role:'BUYER',status:'ACTIVE',sellerEnabled:false}],orders:[],offers:[],cases:[],products:[],addresses:[{id:'ADD0001',label:'Home',fullAddress:'No. 1, 71010 Lukut',name:'Test Member',phone:'0123456789',parts:{state:'Negeri Sembilan',district:'Port Dickson',city:'Lukut',postcode:'71010',house:'No. 1'}}]})""")
 page.evaluate('window.__addressTest.sellingForm()');form=page.locator('form[data-form=start-selling]');expect(form).to_be_visible();field('addressId').select_option('ADD0001');expect(form.locator('[data-new-dispatch]')).to_be_hidden();field('addressId').select_option('');expect(form.locator('[data-new-dispatch]')).to_be_visible();field('state').select_option('Negeri Sembilan');choose('district','Port Dickson');choose('city','Lukut');expect(field('postcode')).to_have_value('71010');ok('Actual Start Selling modal reuses saved addresses and applies strict new-address logic')
 page.locator('#dialog').get_by_role('button',name='Close').click();page.evaluate("window.__addressTest.openAddress('ADD0001')");form=page.locator('form[data-form=address]');expect(form).to_be_visible();expect(field('city')).to_have_value('Lukut');expect(field('postcode')).to_have_value('71010');panel('postcode').locator('[data-address-choose]').click();expect(panel('postcode').locator('[data-address-value]')).to_have_count(1);ok('Actual Profile edit-address modal preserves saved locality and uses same strict dropdown')
 # Check the same form with keyboard and a mobile viewport; then deliberately enter an unlisted address.
 page.locator('#dialog').get_by_role('button',name='Close').click();page.set_viewport_size({'width':390,'height':844});page.evaluate("window.__addressTest.openAddress()")
 form=page.locator('form[data-form=address]');expect(form).to_be_visible();field('state').select_option('Negeri Sembilan');choose('district','Port Dickson');field('city').fill('Luk');field('city').press('ArrowDown');page.keyboard.press('Enter');expect(field('city')).to_have_value('Lukut');expect(field('postcode')).to_have_value('71010');ok('Mobile-size form and keyboard selection preserve hierarchy')
 field('district').fill('Seremban');expect(field('city')).to_have_value('');expect(field('postcode')).to_have_value('');field('city').fill('Unlisted Village');field('postcode').fill('71999');field('phone').fill('0123456789');field('house').fill('No. 3');expect(form.locator('[data-unlisted-confirm]')).to_be_visible();field('confirmUnlisted').check();expect(field('confirmUnlisted')).to_be_checked();form.locator('button[type=submit]').click();expect(form.locator('[data-form-error]')).to_contain_text('Test API');req=page.evaluate('window.__requests.at(-1)');assert req['body']['data']['parts']['city']=='Unlisted Village';ok('Explicitly confirmed manual address can be submitted without silently changing it')
 assert not errors,errors
 browser.close()
 print('BROWSER TESTS PASSED:',len(results))
