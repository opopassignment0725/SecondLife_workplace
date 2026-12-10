"""Run current production UI against a mock API without live accounts or writes."""
import json, os, re, shutil, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

assets=Path(__file__).resolve().parents[1]/'assets'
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
        s=s.replace('location.pathname','window.__path')
        extra="window.__finalTest={setup:(v,url,lines=[])=>{data=v;loading=false;error='';selected=new Set(lines);checkoutAddress=null;window.__path=url;render();},inspect:()=>data};"
    modules.append(f'mods[{json.dumps(name)}]=(()=>{{'+''.join(imports)+s+'\n'+extra+'\nreturn {'+','.join(exports)+'};})();')
script='(()=>{const mods={};'+''.join(modules)+'})()'
now=int(time.time()*1000)
buyer={'id':'u','name':'Test Buyer','email':'buyer@example.test','role':'BUYER','sellerEnabled':True,'status':'ACTIVE'}
seller={'id':'s','name':'Test Seller','role':'SELLER','status':'ACTIVE','reviewCount':2,'rating':4.5}
product={'id':'p','title':'Camera','category':'Electronics','condition':'Good','price':50,'stock':5,'reserved':0,'enabled':True,'sellerId':'s','desc':'Test item','minOfferPct':80,'minimumOfferPrice':40,'modelId':'m'}
line={'id':'c','productId':'p','buyerId':'u','qty':1,'revision':'CLR0001','status':'ACTIVE'}
addr={'id':'a','name':'Test Buyer','phone':'0123456789','fullAddress':'Test road','isDefault':True,'label':'Home'}
offer={'id':'of','productId':'p','buyerId':'u','proposed':40,'status':'ACCEPTED','expiresAt':now+120000}
review1={'sellerId':'s','rating':5,'text':'Good item <script>not markup</script>','createdAt':now}
review2={'sellerId':'s','rating':4,'text':'','createdAt':now-1000}
order1={'id':'ORD1','buyerId':'u','sellerId':'s','status':'COMPLETED','tracking':'DELIVERED','total':80,'subtotal':80,'lines':[{'productId':'p','title':'Original camera','qty':1,'unitPrice':80}],'shippingContact':{'name':'Test Buyer','phone':'0123456789','fullAddress':'Test road'},'paymentStatus':'REFUNDED','refund':{'amount':15,'processed':True,'executedAt':None,'reason':'Adjustment'},'createdAt':now}
fixture={'actor':'u','accounts':[buyer,seller],'products':[product],'categories':['Electronics'],'models':[{'id':'m','name':'Camera','category':'Electronics'}],'cart':[line],'offers':[offer],'orders':[order1],'reviews':[],'publicReviews':[review1,review2],'addresses':[addr],'wishlist':[],'cases':[],'notices':[],'events':[],'settings':{'paymentMinutes':15,'offerHours':24,'cooldownSeconds':60}}
with sync_playwright() as pw:
    exe=os.environ.get('SECONDLIFE_CHROMIUM') or shutil.which('chromium') or shutil.which('chrome')
    browser=pw.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1280,'height':900});page.goto('about:blank')
    page.set_content('<div id="root"></div><div id="toasts"></div><dialog id="dialog"></dialog>')
    page.add_style_tag(content=(assets/'styles.css').read_text(encoding='utf-8'))
    errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
    page.evaluate('''()=>{let storage=new Map();Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});window.__path='/login';history.replaceState=history.pushState=(_a,_b,p)=>{window.__path=p};window.__requests=[];window.fetch=async(url,opts)=>{let body=opts?.body?JSON.parse(opts.body):null;window.__requests.push({url,body});let v=window.__finalTest.inspect();if(url.endsWith('/commands/cart.move'))return {ok:true,status:200,json:async()=>({result:{ok:true},state:v})};if(url.endsWith('/commands/settings.save'))return {ok:true,status:200,json:async()=>({result:{ok:true},state:{...v,settings:body.data}})};return {ok:false,status:400,json:async()=>({detail:'Unexpected mock request'})};};}''')
    page.evaluate(script)
    def setup(url,f=fixture,lines=[]):page.evaluate('([v,p,l])=>window.__finalTest.setup(v,p,l)',[f,url,lines])
    def ok(message):print('PASS',message,flush=True)
    setup('/buyer/product/p');page.get_by_role('link',name='View all seller reviews').click()
    expect(page.get_by_role('heading',name='Seller reviews')).to_be_visible();expect(page.locator('.public-review')).to_have_count(2)
    expect(page.get_by_text('Good item <script>not markup</script>',exact=True)).to_be_visible();assert page.locator('.public-review script').count()==0
    expect(page.get_by_text('Rating only',exact=True)).to_be_visible();assert 'buyer@example.test' not in page.locator('main').inner_text();ok('public reviews include rating-only entries, escape comments, and omit buyer identifiers')
    setup('/buyer/offers');page.get_by_role('button',name='Use offer').click();expect(page.get_by_role('heading',name='Your cart')).to_be_visible();expect(page.get_by_text('Accepted offer selected.',exact=True)).to_be_visible()
    page.get_by_label('Select Camera').check();expect(page.get_by_role('button',name='Checkout')).to_be_enabled()
    expired=dict(fixture,offers=[dict(offer,expiresAt=now-1000)])
    setup('/buyer/cart',expired,['c']);expect(page.get_by_text('Selected offer is no longer available.',exact=False)).to_be_visible();expect(page.get_by_role('button',name='Checkout')).to_be_disabled()
    setup('/buyer/checkout',expired,['c']);expect(page.get_by_role('heading',name='Offer unavailable')).to_be_visible();assert page.get_by_role('button',name='Place order').count()==0
    page.get_by_role('link',name='Return to cart').click();page.get_by_role('button',name='Use regular price').click();expect(page.get_by_role('button',name='Checkout')).to_be_enabled();ok('expired chosen offer blocks checkout until explicit regular-price choice')
    setup('/buyer/offers',dict(fixture,offers=[dict(offer,expiresAt=now-1000,usedBy='OIT1')]));expect(page.get_by_text('USED',exact=True)).to_be_visible();assert page.get_by_role('button',name='Use offer').count()==0;ok('used offer remains Used and cannot be redeemed again')
    setup('/buyer/order/ORD1');expect(page.get_by_role('heading',name='Refund processed')).to_be_visible();expect(page.get_by_text('RM 15.00',exact=False).first).to_be_visible();expect(page.get_by_text('Original camera',exact=True)).to_be_visible();ok('refund execution status and historical item title')
    seller_fixture=dict(fixture,actor='s',orders=[order1,dict(order1,id='ORD2',status='PAID',tracking='CANCELLED',total=20,paymentStatus='SUCCESS',refund={'amount':10,'processed':False}),dict(order1,id='BUY-OTHER',sellerId='u',buyerId='s',total=999)])
    setup('/seller/earnings',seller_fixture);expect(page.get_by_role('heading',name='Sales summary')).to_be_visible();expect(page.get_by_text('Net sales',exact=True)).to_be_visible();expect(page.get_by_text('RM 85.00',exact=True)).to_be_visible();expect(page.get_by_text('withdrawals are not supported.',exact=False)).to_be_visible();assert 'BUY-OTHER' not in page.locator('main').inner_text();ok('seller sales summary counts actual refunds, not authorisations or buyer purchases')
    page.get_by_role('row').filter(has_text='ORD2').get_by_role('button',name='View').click();expect(page.get_by_text('This shipment was cancelled.',exact=False)).to_be_visible();assert page.get_by_role('button',name='Ship order').count()==0;page.get_by_role('button',name='Close').click();ok('cancelled shipment does not expose an impossible shipping action')
    admin=dict(buyer,id='admin',name='Administrator',role='ADMIN',sellerEnabled=False)
    admin_fixture=dict(fixture,actor='admin',accounts=[buyer,seller,admin])
    setup('/admin/orders',admin_fixture);page.get_by_role('button',name='View').click();assert page.get_by_role('button',name='Simulate refund processing').count()==0;page.get_by_role('button',name='Close').click()
    authorised=dict(order1,paymentStatus='SUCCESS',refund={'amount':15,'processed':False,'executedAt':None});setup('/admin/orders',dict(admin_fixture,orders=[authorised]));page.get_by_role('button',name='View').click();expect(page.get_by_role('button',name='Simulate refund processing')).to_be_visible();page.get_by_role('button',name='Close').click();ok('Admin refund button distinguishes authorisation from processing')
    setup('/admin/settings',admin_fixture);page.get_by_label('Payment timeout (minutes)').fill('10');page.get_by_label('Offer expiry (hours)').fill('12');page.get_by_label('Initial delivery delay cap (seconds)').fill('45');page.get_by_role('button',name='Save settings').click();expect(page.get_by_text('Changes saved',exact=True)).to_be_visible();assert page.evaluate('window.__requests.at(-1).body.data')=={'paymentMinutes':10,'offerHours':12,'cooldownSeconds':45};ok('Admin settings sends all validated fields and renders authoritative response')
    for width in (320,360,390):
        page.set_viewport_size({'width':width,'height':800})
        for url,f in [('/buyer/seller-reviews/s',fixture),('/buyer/order/ORD1',fixture),('/buyer/products',fixture),('/seller/earnings',seller_fixture)]:
            setup(url,f);assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,url)
    ok('320, 360 and 390px browser layouts have no horizontal page overflow')
    assert not errors,errors;browser.close()
