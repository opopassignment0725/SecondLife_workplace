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
o={'id':'ORD1','buyerId':'u','sellerId':'s','status':'AWAITING_PAYMENT','tracking':'PENDING','lines':[{'productId':'p','title':'Camera','qty':1,'unitPrice':50}],'total':50,'address':'OLD SHIPPING ADDRESS','dispatchAddress':{'name':'Seller','phone':'0123456789','fullAddress':'PRIVATE DISPATCH'},'payDeadline':2000000000000}
f={'actor':'u','accounts':[member,other],'products':[p,own],'categories':['Electronics'],'models':[{'id':'m','name':'Camera','category':'Electronics'}],'cart':[{'id':'c','productId':'p','qty':1,'buyerId':'u','revision':'CLR1','status':'ACTIVE'}],'offers':[],'orders':[o],'cases':[],'reviews':[],'addresses':[a],'wishlist':[],'notices':[],'events':[],'settings':{'paymentMinutes':15,'offerHours':24,'cooldownSeconds':20}}
with sync_playwright() as pw:
    exe=os.environ.get('SECONDLIFE_CHROMIUM') or shutil.which('chromium') or shutil.which('chrome')
    browser=pw.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1280,'height':900});page.goto('about:blank')
    page.set_content('<div id="root"></div><div id="toasts"></div><dialog id="dialog"></dialog>');page.add_style_tag(content=(assets/'styles.css').read_text(encoding='utf-8'))
    errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
    page.evaluate('''()=>{let storage=new Map();Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});window.__path='/login';history.replaceState=history.pushState=(_a,_b,p)=>{window.__path=p};window.__requests=[];window.fetch=async(url,opts)=>{let body=opts?.body?JSON.parse(opts.body):null;window.__requests.push({url,body});if(url.endsWith('/commands/delivery.delivered')||url.endsWith('/commands/delivery.receipt')){const v=window.__businessTest.inspect(),receipt=url.endsWith('/receipt')||url.endsWith('.receipt');return {ok:true,status:200,json:async()=>({result:{ok:true},state:{...v,orders:v.orders.map(o=>({...o,tracking:'DELIVERED',status:receipt?'COMPLETED':'PAID'}))}})}}if(url.endsWith('/commands/payment')){const v=window.__businessTest.inspect(),success=body.data.success;return {ok:true,status:200,json:async()=>({result:success?{ok:true,removed:1,kept:0}:{ok:false,removed:0,kept:0,reason:'Simulated payment declined; retry before the deadline.'},state:{...v,orders:v.orders.map(o=>success?{...o,status:'PAID'}:o)}})}}return {ok:false,status:400,json:async()=>({detail:'Unexpected mock API request'})};};}''')
    page.evaluate(script)
    def setup(url,fixture=f,lines=[]):page.evaluate('([v,p,l])=>window.__businessTest.setup(v,p,l)',[fixture,url,lines])
    def ok(message):print('PASS',message,flush=True)
    def order_fixture(tracking, status='PAID'):
        return dict(f,orders=[dict(o,status=status,tracking=tracking,courier='Demo Courier',trackingNumber='TRACK1',shippingContact={'name':'Test Buyer','phone':'0123456789','fullAddress':'Snapshot road'})],events=[{'orderId':'ORD1','type':'SHIPPED','at':1700000000000}] if tracking!='PENDING' else [])
    for i,step in enumerate(['PENDING','SHIPPED','IN_TRANSIT','DELIVERED']):
        setup('/buyer/order/ORD1',order_fixture(step));expect(page.locator('.classic-tracking-list li')).to_have_count(4);expect(page.locator('.classic-tracking-list [aria-current=step]')).to_have_count(1);assert page.locator('.classic-tracking-list .past').count()==i
        assert page.get_by_role('button',name='Confirm Delivery').count()==0;assert page.get_by_role('button',name='Confirm Receipt').is_enabled()==(step=='DELIVERED');ok(step+' progress and permissions')
    setup('/buyer/order/ORD1',order_fixture('IN_TRANSIT'));expect(page.get_by_role('button',name='Confirm Receipt')).to_be_disabled();setup('/buyer/order/ORD1',order_fixture('DELIVERED'));expect(page.get_by_role('button',name='Confirm Receipt')).to_be_enabled();page.get_by_role('button',name='Confirm Receipt').click();expect(page.get_by_text('Order completed',exact=True)).to_be_visible();expect(page.get_by_role('button',name='Confirm Receipt')).to_be_disabled();expect(page.get_by_role('button',name='Rate items')).to_be_visible();assert page.evaluate("window.__requests.at(-1).url.split('/').at(-1)")== 'delivery.receipt';ok('automatic delivered state exposes only receipt action')
    page.get_by_role('button',name='Rate items').click();expect(page.locator('dialog')).to_be_visible();expect(page.get_by_role('button',name='Save review')).to_be_visible();page.get_by_role('button',name='Close').click();page.get_by_role('button',name='Report a problem').click();expect(page.locator('dialog')).to_be_visible();page.get_by_role('button',name='Close').click();ok('review and dispute entry')
    setup('/buyer/order/ORD1',order_fixture('DELIVERED','COMPLETED'));assert page.locator('.classic-order-grid').evaluate('(el)=>getComputedStyle(el).gridTemplateColumns.split(" ").length')==2;expect(page.get_by_text('Snapshot road')).to_be_visible();assert 'PRIVATE DISPATCH' not in page.locator('#root').inner_text();ok('desktop two columns and address privacy')
    page.set_viewport_size({'width':360,'height':800});setup('/buyer/order/ORD1',order_fixture('DELIVERED','COMPLETED'));assert page.locator('.classic-order-grid').evaluate('(el)=>getComputedStyle(el).gridTemplateColumns.split(" ").length')==1;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');ok('360px responsive layout')
    setup('/buyer/order/ORD1',order_fixture('CANCELLED'));expect(page.get_by_text('Shipment cancelled.',exact=False)).to_be_visible();assert page.locator('.classic-tracking-list [aria-current=step]').count()==0;expect(page.get_by_role('button',name='Confirm Receipt')).to_be_disabled();ok('cancelled shipment not presented as active')
    setup('/buyer/order/ORD1',dict(f,orders=[o]));assert page.locator('.classic-order-page').count()==0;ok('pending payment kept unchanged')
    assert not errors,errors;browser.close()
