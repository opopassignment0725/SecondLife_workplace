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
p={'id':'p','title':'Camera','category':'Electronics','condition':'Good','price':50,'stock':5,'reserved':0,'enabled':True,'sellerId':'s','desc':'Test product','minOfferPct':80,'modelId':'m','imageUrl':'https://example.com/item.jpg'}
own=dict(p,id='own',sellerId='u',title='Own Camera',stock=0)
a={'id':'a','label':'Company','name':'Test Member','phone':'0123456789','fullAddress':'10, Example Road','isDefault':False,'isDefaultDispatch':True}
o={'id':'ORD1','buyerId':'u','sellerId':'s','status':'AWAITING_PAYMENT','tracking':'PENDING','lines':[{'title':'Camera','qty':1,'unitPrice':50}],'total':50,'address':'OLD SHIPPING ADDRESS','dispatchAddress':{'name':'Seller','phone':'0123456789','fullAddress':'PRIVATE DISPATCH'},'payDeadline':2000000000000}
f={'actor':'u','accounts':[member,other],'products':[p,own],'categories':['Electronics'],'models':[{'id':'m','name':'Camera','category':'Electronics'}],'cart':[{'id':'c','productId':'p','qty':1,'buyerId':'u','revision':'CLR1','status':'ACTIVE'}],'offers':[],'orders':[o],'cases':[],'reviews':[],'addresses':[a],'wishlist':[],'notices':[],'events':[],'settings':{'paymentMinutes':15,'offerHours':24,'cooldownSeconds':20}}
with sync_playwright() as pw:
    exe=os.environ.get('SECONDLIFE_CHROMIUM') or shutil.which('chromium') or shutil.which('chrome')
    browser=pw.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1280,'height':900});page.goto('about:blank')
    page.set_content('<div id="root"></div><div id="toasts"></div><dialog id="dialog"></dialog>');page.add_style_tag(content=(assets/'styles.css').read_text(encoding='utf-8'))
    errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
    page.evaluate('''()=>{let storage=new Map();Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});window.__path='/login';history.replaceState=history.pushState=(_a,_b,p)=>{window.__path=p};window.__requests=[];window.fetch=async(url,opts)=>{let body=opts?.body?JSON.parse(opts.body):null;window.__requests.push({url,body});if(url.endsWith('/commands/address.save')){const d=body.data,v=window.__businessTest.inspect();const added={id:'new',name:d.name,label:d.label,phone:d.phone,parts:d.parts,fullAddress:'88, 71010 Lukut',isDefault:false};return {ok:true,status:200,json:async()=>({result:{ok:true,addressId:'new'},state:{...v,addresses:[...v.addresses,added]}})}}return {ok:false,status:400,json:async()=>({detail:'Mock API: request captured'})};};}''')
    page.evaluate(script)
    def setup(url,fixture=f,lines=[]):page.evaluate('([v,p,l])=>window.__businessTest.setup(v,p,l)',[fixture,url,lines])
    def ok(message):print('PASS',message,flush=True)
    setup('/buyer/checkout',f,['c']); form=page.locator('form[data-form=checkout]'); select=form.locator('[name=address]'); place=form.get_by_role('button',name='Place order')
    expect(select).to_have_value('');expect(place).to_be_disabled();select.select_option('a');expect(place).to_be_enabled();page.evaluate('window.__businessTest.render()');expect(select).to_have_value('a');select.select_option('');expect(place).to_be_disabled();page.evaluate('window.__businessTest.render()');expect(select).to_have_value('');ok('checkout preserves explicit selection and disables missing address')
    empty=dict(f,addresses=[]);setup('/buyer/checkout',empty,['c']);expect(place).to_be_disabled();page.get_by_role('button',name='Add new address').click();af=page.locator('form[data-form=address]');expect(af).to_be_visible();af.locator('[name=phone]').fill('0123456789');af.locator('[name=state]').select_option('Negeri Sembilan');af.locator('[data-address-picker=district] [data-address-choose]').click();af.locator('[data-address-picker=district] [data-address-value="Port Dickson"]').first.click();af.locator('[data-address-picker=city] [data-address-choose]').click();af.locator('[data-address-picker=city] [data-address-value="Lukut"]').first.click();expect(af.locator('[name=postcode]')).to_have_value('71010');af.locator('[name=house]').fill('88');af.locator('[name=street]').fill('Example Road');af.get_by_role('button',name='Save and use address').click();expect(af).to_be_hidden();expect(select).to_have_value('new');expect(place).to_be_enabled();assert page.evaluate('window.__requests.at(-1).body.data.parts.city')=='Lukut';ok('new checkout address auto-selected without clearing cart, exact address ID returned by mocked API')
    setup('/buyer/products');expect(page.get_by_role('link',name='Own Camera',exact=True)).to_be_visible();page.get_by_role('link',name='Own Camera',exact=True).click();expect(page.get_by_text('This is your own listing.',exact=False)).to_be_visible();n=page.evaluate('window.__requests.length');page.get_by_role('button',name='Add to cart').click();page.get_by_role('button',name='Make offer').click();assert page.evaluate('window.__requests.length')==n;ok('own listing visible, purchase and offer blocked before any API request')
    setup('/buyer/pay/ORD1');expect(page.get_by_text('Simulated payment',exact=True)).to_be_visible();assert page.get_by_text('PRIVATE DISPATCH',exact=False).count()==0;assert page.get_by_role('button',name='Pay RM 50.00',exact=True).evaluate('(el)=>el.classList.contains("full")');page.get_by_role('link',name='Back to order').click();expect(page.get_by_text('OLD SHIPPING ADDRESS',exact=False)).to_be_visible();assert page.get_by_text('PRIVATE DISPATCH',exact=False).count()==0;ok('classic buyer payment and order detail hide private dispatch snapshot')
    seller=dict(f,accounts=[dict(member,role='SELLER'),other],orders=[dict(o,buyerId='s',sellerId='u',status='PAID')]);setup('/seller/orders',seller);page.get_by_role('button',name='View').click();expect(page.get_by_text('PRIVATE DISPATCH',exact=False)).to_be_visible();page.get_by_role('button',name='Close').click();legacy=dict(seller,orders=[dict(seller['orders'][0],dispatchAddress=None)]);setup('/seller/orders',legacy);page.get_by_role('button',name='View').click();expect(page.get_by_text('Not recorded for this order.',exact=False)).to_be_visible();page.get_by_role('button',name='Close').click();ok('seller sees saved dispatch snapshot; legacy order displays truthful missing data')
    setup('/seller/listings',seller);page.get_by_role('button',name='Restock / edit').click();sf=page.locator('form[data-form=listing]');expect(sf.locator('[name=stock]')).to_have_value('0');sf.locator('[name=stock]').fill('3');expect(sf.get_by_role('button',name='Save listing')).to_be_enabled();page.get_by_role('button',name='Close').click();page.get_by_role('button',name='New listing').click();expect(sf.locator('[name=stock]')).to_have_attribute('min','1');page.get_by_role('button',name='Close').click();setup('/seller/overview',seller);expect(page.get_by_role('button',name='New listing')).to_be_visible();ok('sold listing editable, new stock minimum one, overview publish entry visible')
    setup('/buyer/notification');assert page.get_by_role('button',name='Mark all as read').count()==0;setup('/buyer/notification',dict(f,notices=[{'id':'n','title':'Notice','body':'Test','read':False,'at':1000}]));expect(page.get_by_role('button',name='Mark all as read')).to_be_visible();ok('mark all shown only when unread exists')
    assert not errors,errors;browser.close()
