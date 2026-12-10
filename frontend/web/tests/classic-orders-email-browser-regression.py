"""Optional browser regression, using production JS and mocked API (no live writes)."""
import json, os, re, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
web=Path(__file__).resolve().parents[1]; assets=web/'assets'
order=['model.js','postcode-data.js','locality-references.js','district-links.js','district-links-extra.js','district-candidates.js','district-spatial.js','address.js','config.js','api.js','catalog-data.js','app.js']
modules=[]
for name in order:
    s=(assets/name).read_text(encoding='utf-8'); imports=[]
    def repl(m):
        bindings=re.sub(r'\bas\b',':',m[1]);imports.append(f'const {{{bindings}}}=mods[{json.dumps(m[2])}];');return ''
    s=re.sub(r"import\s*\{([^}]+)\}\s*from\s*['\"]\./([^'\"]+)['\"];",repl,s)
    exports=re.findall(r'\bexport\s+(?:async\s+)?(?:const|function|class)\s+(\w+)',s)
    s=re.sub(r'\bexport\s+(?=(?:async\s+)?(?:const|function|class)\s+)','',s)
    extra=''
    if name=='app.js':
        # In about:blank only, substitute pathname and emulate History navigation.
        s=s.replace('location.pathname','window.__path')
        extra="window.__businessTest={auth:()=>{data=null;loading=false;error='';authTab='register';registrationStep=1;registrationDraft=null;window.__path='/login';render();},setup:(v,url,lines=[])=>{data=v;loading=false;error='';selected=new Set(lines);checkoutAddress=null;window.__path=url;render();},render,inspect:()=>data};"
    modules.append(f'mods[{json.dumps(name)}]=(()=>{{'+''.join(imports)+s+'\n'+extra+'\nreturn {'+','.join(exports)+'};})();')
script='(()=>{const mods={};'+''.join(modules)+'})()'
member={'id':'u','name':'Test Member','email':'test@example.test','role':'BUYER','sellerEnabled':True,'status':'ACTIVE'}
other={'id':'s','name':'Seller','role':'SELLER','status':'ACTIVE'}
p={'id':'p','title':'Camera','category':'Electronics','condition':'Good','price':50,'stock':5,'reserved':0,'enabled':True,'sellerId':'s','desc':'Test product','minOfferPct':80,'minimumOfferPrice':40,'modelId':'m','imageUrl':'https://example.com/item.jpg'}
own=dict(p,id='own',sellerId='u',title='Own Camera',stock=0)
a={'id':'a','label':'Company','name':'Test Member','phone':'0123456789','fullAddress':'10, Example Road','isDefault':False,'isDefaultDispatch':True}
o={'id':'ORD1','buyerId':'u','sellerId':'s','status':'AWAITING_PAYMENT','tracking':'PENDING','lines':[{'productId':'p','title':'Camera','qty':1,'unitPrice':50}],'total':50,'address':'OLD SHIPPING ADDRESS','dispatchAddress':{'name':'Seller','phone':'0123456789','fullAddress':'PRIVATE DISPATCH'},'payDeadline':2000000000000}
f={'actor':'u','accounts':[member,other],'products':[p,own],'categories':['Electronics'],'models':[{'id':'m','name':'Camera','category':'Electronics'}],'cart':[{'id':'c','productId':'p','qty':1,'buyerId':'u','revision':'CLR1','status':'ACTIVE'}],'offers':[],'orders':[o],'cases':[],'reviews':[],'addresses':[a],'wishlist':[],'notices':[],'events':[],'settings':{'paymentMinutes':15,'offerHours':24,'cooldownSeconds':20}}
with sync_playwright() as pw:
    exe=os.environ.get('SECONDLIFE_CHROMIUM') or shutil.which('chromium') or shutil.which('chrome')
    browser=pw.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1280,'height':900});page.goto('about:blank')
    page.set_content('<div id="root"></div><div id="toasts"></div><dialog id="dialog"></dialog>');page.add_style_tag(content=(assets/'styles.css').read_text(encoding='utf-8'))
    errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
    page.evaluate("""()=>{let storage=new Map();Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});window.__path='/login';history.replaceState=history.pushState=(_a,_b,p)=>{window.__path=p};window.__requests=[];window.fetch=async(url,opts)=>{let body=opts?.body?JSON.parse(opts.body):null;window.__requests.push({url,body});if(url.endsWith('/auth/check-email')){const fail=body.email==='used@example.test'||body.email==='offline@example.test';return {ok:!fail,status:body.email==='used@example.test'?409:fail?503:200,json:async()=>fail?{detail:body.email==='used@example.test'?'Email already registered. Use another email or log in.':'Database unavailable'}:{available:true}};}return {ok:false,status:400,json:async()=>({detail:'Unexpected mock request'})};};}""")
    page.evaluate(script)
    def setup(url,fixture=f):page.evaluate('([v,p])=>window.__businessTest.setup(v,p,[])',[fixture,url])
    def ok(message):print('PASS',message,flush=True)
    page.evaluate('window.__businessTest.auth()');page.get_by_label('Username').fill('Demo Buyer');page.get_by_label('Email').fill('USED@example.test');page.get_by_label('Password',exact=True).fill('Test1234!');page.get_by_label('Confirm password').fill('Test1234!');page.get_by_role('checkbox').check();page.get_by_role('button',name='Continue').click();expect(page.locator('[data-form-error]')).to_contain_text('Email already registered');expect(page.get_by_label('Username')).to_have_value('Demo Buyer');expect(page.get_by_label('Password',exact=True)).to_have_value('Test1234!');assert page.evaluate('window.__requests.at(-1).body')=={'email':'used@example.test'};ok('duplicate stays at step 1; only email transmitted')
    page.get_by_label('Email').fill('offline@example.test');page.get_by_role('button',name='Continue').click();expect(page.locator('[data-form-error]')).to_contain_text('Database unavailable');expect(page.get_by_role('button',name='Continue')).to_be_enabled();ok('database error does not advance')
    page.get_by_label('Email').fill('new@example.test');page.get_by_role('button',name='Continue').click();expect(page.get_by_text('Address details',exact=True)).to_be_visible();expect(page.get_by_role('button',name='Skip for now')).to_be_visible();ok('available email advances to address')
    orders=[dict(o,id='ORD1',createdAt=1000),dict(o,id='ORD2',status='PAID',tracking='IN_TRANSIT',createdAt=2000),dict(o,id='ORD3',status='COMPLETED',tracking='DELIVERED',createdAt=3000),dict(o,id='ORD4',status='CANCELLED',createdAt=4000),dict(o,id='ORD5',status='AWAITING_PAYMENT',payDeadline=1000,createdAt=5000)]
    fixture=dict(f,orders=orders);setup('/buyer/orders',fixture);expect(page.locator('.classic-list-card')).to_have_count(5);expect(page.locator('.classic-list-card').first).to_contain_text('ORD5');ok('all cards sorted newest first')
    page.get_by_role('button',name='To pay (1)').click();expect(page.locator('.classic-list-card')).to_have_count(1);expect(page.get_by_role('link',name='Pay now')).to_have_attribute('href','/buyer/pay/ORD1');page.get_by_role('button',name='In progress (1)').click();expect(page.get_by_role('link',name='Track order')).to_have_attribute('href','/buyer/order/ORD2');page.get_by_role('button',name='Finished (3)').click();expect(page.locator('.classic-list-card')).to_have_count(3);ok('status tabs and links, expired order cannot pay')
    page.get_by_role('button',name='All (5)').click();page.get_by_label('Search orders').fill('ORD3');page.get_by_role('button',name='Search',exact=True).click();expect(page.locator('.classic-list-card')).to_have_count(1);page.get_by_role('button',name='Clear').click();expect(page.locator('.classic-list-card')).to_have_count(5);ok('search and clear')
    page.set_viewport_size({'width':360,'height':800});assert page.locator('.classic-list-grid').evaluate('(el)=>getComputedStyle(el).gridTemplateColumns.split(" ").length')==1;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');ok('mobile single column')
    assert not errors,errors;browser.close()
