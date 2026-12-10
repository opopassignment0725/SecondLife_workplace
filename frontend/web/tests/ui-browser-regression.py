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
        extra="window.__businessTest={setup:(v,url,lines=[])=>{data=v;loading=false;error='';selected=new Set(lines);checkoutAddress=null;window.__path=url;render();},render,inspect:()=>data};"
    modules.append(f'mods[{json.dumps(name)}]=(()=>{{'+''.join(imports)+s+'\n'+extra+'\nreturn {'+','.join(exports)+'};})();')
script='(()=>{const mods={};'+''.join(modules)+'})()'
member={'id':'u','name':'Test Member','email':'test@example.test','role':'BUYER','sellerEnabled':True,'status':'ACTIVE'}
other={'id':'s','name':'Seller','role':'SELLER','status':'ACTIVE'}
p={'id':'p','title':'Camera','category':'Electronics','condition':'Good','price':50,'stock':5,'reserved':0,'enabled':True,'sellerId':'s','desc':'Test product','minOfferPct':80,'minimumOfferPrice':40,'modelId':'m','imageUrl':'https://example.com/item.jpg'}
own=dict(p,id='own',sellerId='u',title='Own Camera',stock=0)
a={'id':'a','label':'Company','name':'Test Member','phone':'0123456789','fullAddress':'10, Example Road','isDefault':False,'isDefaultDispatch':True}
o={'id':'ORD1','buyerId':'u','sellerId':'s','status':'AWAITING_PAYMENT','tracking':'PENDING','lines':[{'title':'Camera','qty':1,'unitPrice':50}],'total':50,'address':'OLD SHIPPING ADDRESS','dispatchAddress':{'name':'Seller','phone':'0123456789','fullAddress':'PRIVATE DISPATCH'},'payDeadline':2000000000000}
f={'actor':'u','accounts':[member,other],'products':[p,own],'categories':['Electronics'],'models':[{'id':'m','name':'Camera','category':'Electronics'}],'cart':[{'id':'c','productId':'p','qty':1,'buyerId':'u','revision':'CLR1','status':'ACTIVE'}],'offers':[],'orders':[o],'cases':[],'reviews':[],'addresses':[a],'wishlist':[],'notices':[],'events':[],'settings':{'paymentMinutes':15,'offerHours':24,'cooldownSeconds':20}}
with sync_playwright() as pw:
    exe=os.environ.get('SECONDLIFE_CHROMIUM') or shutil.which('chromium') or shutil.which('chrome')
    browser=pw.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1280,'height':900});page.goto('about:blank')
    page.set_content('<div id="root"></div><div id="toasts"></div><dialog id="dialog"></dialog>');page.add_style_tag(content=(assets/'styles.css').read_text(encoding='utf-8'))
    errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
    page.evaluate('''()=>{let storage=new Map();Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});window.__path='/login';history.replaceState=history.pushState=(_a,_b,p)=>{window.__path=p};window.__requests=[];window.fetch=async(url,opts)=>{let body=opts?.body?JSON.parse(opts.body):null;window.__requests.push({url,body});if(url.endsWith('/commands/review.remove')){const v=window.__businessTest.inspect();return {ok:true,status:200,json:async()=>({result:{ok:true},state:{...v,reviews:[]}})}}if(url.endsWith('/commands/address.save')){const d=body.data,v=window.__businessTest.inspect();const added={id:'new',name:d.name,label:d.label,phone:d.phone,parts:d.parts,fullAddress:'88, 71010 Lukut',isDefault:false};return {ok:true,status:200,json:async()=>({result:{ok:true,addressId:'new'},state:{...v,addresses:[...v.addresses,added]}})}}return {ok:false,status:400,json:async()=>({detail:'Mock API: request captured'})};};}''')
    page.evaluate(script)
    def setup(url,fixture=f,lines=[]):page.evaluate('([v,p,l])=>window.__businessTest.setup(v,p,l)',[fixture,url,lines])
    def ok(message):print('PASS',message,flush=True)
    setup('/buyer/products'); notification=page.get_by_role('link',name='Notifications');expect(notification).to_be_visible();assert notification.evaluate('(el)=>getComputedStyle(el).borderTopWidth')=='0px';notification.focus();assert notification.evaluate('(el)=>getComputedStyle(el).outlineStyle')!='none';ok('text notification and keyboard focus')
    page.get_by_role('link',name='Camera',exact=True).click();expect(page.get_by_text('No reviews yet')).to_be_visible();page.get_by_role('button',name='Make offer').click();expect(page.get_by_text('Allowed offer: RM 40.00 – RM 50.00')).to_be_visible();assert page.locator('[name=price]').get_attribute('data-money-min')=='4000';assert page.locator('[name=price]').get_attribute('data-money-max')=='5000';page.get_by_role('button',name='Close').click();ok('authoritative offer limits and no-review label')
    review={'id':'r','orderId':'ORD1','reviewerId':'u','rating':3,'text':'Fine','removed':False};complete=dict(o,status='COMPLETED',shippingContact={'name':'Test, Name','phone':'0123456789','fullAddress':'10, Example Road'});fixture=dict(f,orders=[complete],reviews=[review]);setup('/buyer/order/ORD1',fixture);expect(page.get_by_text('Test, Name',exact=True)).to_be_visible();expect(page.get_by_text('10, Example Road',exact=True)).to_be_visible();assert page.get_by_text('PRIVATE DISPATCH',exact=False).count()==0;ok('shipping name phone and address separate, buyer dispatch private')
    setup('/buyer/reviews',fixture);page.get_by_role('button',name='Edit',exact=True).click();page.get_by_role('button',name='Delete review').click();expect(page.locator('.confirm-dialog')).to_be_visible();n=page.evaluate('window.__requests.length');page.get_by_role('button',name='Cancel',exact=True).click();expect(page.locator('#dialog')).to_be_visible();assert page.evaluate('window.__requests.length')==n;page.get_by_role('button',name='Delete review').click();page.get_by_role('button',name='Confirm',exact=True).click();expect(page.get_by_role('button',name='Write review')).to_be_visible();assert page.evaluate('window.__requests.at(-1).url.endsWith("/review.remove")');ok('review confirmation cancel preserves editor; confirm sends one remove')
    setup('/buyer/orders',fixture);page.get_by_role('textbox',name='Search orders').fill('no match');page.get_by_role('button',name='Search',exact=True).click();expect(page.get_by_text('No orders here')).to_be_visible();page.get_by_role('button',name='Clear').click();expect(page.get_by_text('ORD1',exact=True)).to_be_visible();ok('order search and clear')
    seller=dict(f,accounts=[dict(member,role='SELLER',reviewCount=2,rating=4.5),other],orders=[dict(complete,buyerId='s',sellerId='u')]);setup('/seller/overview',seller);expect(page.get_by_text('4.5 / 5')).to_be_visible();expect(page.get_by_role('button',name='New listing')).to_be_visible();ok('seller rating and listing entry')
    page.set_viewport_size({'width':360,'height':800});setup('/buyer/order/ORD1',fixture);assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');expect(page.get_by_text('10, Example Road',exact=True)).to_be_visible();ok('360px mobile viewport has no page overflow')
    assert not errors,errors;browser.close()
