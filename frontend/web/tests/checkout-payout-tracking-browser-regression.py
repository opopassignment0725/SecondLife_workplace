"""Browser regression using actual production JS and a mocked API, never Supabase."""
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
        s=s.replace('location.pathname','window.__path')
        extra="window.__round2={setup:(v,url)=>{resetCartEdits();data=v;loading=false;error='';selected.clear();chosen={};checkoutAddress=null;window.__path=url;window.__server=JSON.parse(JSON.stringify(v));window.__requests=[];render();},inspect:()=>data,go,enablePoll:()=>saveToken('mock-token'),disablePoll:()=>saveToken('')};"
    modules.append(f'mods[{json.dumps(name)}]=(()=>{{'+''.join(imports)+s+'\n'+extra+'\nreturn {'+','.join(exports)+'};})();')
script='(()=>{const mods={};'+''.join(modules)+'})()'
buyer={'id':'u','name':'Test Buyer','email':'buyer@example.test','role':'BUYER','sellerEnabled':True,'status':'ACTIVE'}
seller={'id':'s','name':'Test Seller','role':'SELLER','status':'ACTIVE'}
admin={'id':'admin','name':'Admin','role':'ADMIN','status':'ACTIVE'}
product={'id':'p','title':'IKEA Table Lamp','category':'Home','condition':'Good','price':79,'stock':30,'reserved':0,'enabled':True,'sellerId':'s','minOfferPct':80,'minimumOfferPrice':60,'modelId':'m','imageUrl':'https://example.test/item.jpg'}
addr={'id':'a','name':'Buyer','fullAddress':'Test road','phone':'0123456789','isDefault':True}
line={'id':'c','productId':'p','qty':17,'buyerId':'u','revision':'CLR0001','status':'ACTIVE'}
order1={'id':'ORD1','buyerId':'u','sellerId':'s','status':'PAID','tracking':'IN_TRANSIT','total':395,'paidAmount':395,'subtotal':395,'lines':[{'productId':'p','title':'IKEA Table Lamp','qty':5,'unitPrice':79}],'shippingContact':{'name':'Buyer','phone':'0123456789','fullAddress':'Test road'},'paymentStatus':'SUCCESS','createdAt':1700000000000}
fixture={'actor':'u','accounts':[buyer,seller,admin],'products':[product],'categories':['Home'],'models':[{'id':'m','name':'IKEA Table Lamp','category':'Home'}],'cart':[line],'offers':[],'orders':[],'reviews':[],'publicReviews':[],'addresses':[addr],'wishlist':[],'cases':[],'notices':[],'events':[],'settings':{'paymentMinutes':30,'offerHours':24,'cooldownSeconds':60}}
report={'id':'CAS1','reporterId':'u','caseType':'PRODUCT_REPORT','productId':'p','details':'Test report','status':'OPEN'}
dispute={'id':'CAS2','reporterId':'u','caseType':'ORDER_DISPUTE','orderId':'ORD1','details':'Test dispute','status':'OPEN'}
with sync_playwright() as pw:
    exe=os.environ.get('SECONDLIFE_CHROMIUM') or shutil.which('chromium') or shutil.which('chrome')
    browser=pw.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1280,'height':900});page.goto('about:blank')
    page.set_content('<div id="root"></div><div id="toasts"></div><dialog id="dialog"></dialog>')
    page.add_style_tag(content=(assets/'styles.css').read_text(encoding='utf-8'))
    errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
    page.evaluate('''()=>{let storage=new Map();Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});window.__path='/login';history.replaceState=history.pushState=(_a,_b,p)=>{window.__path=p};window.__requests=[];let rev=10;window.fetch=async(url,opts)=>{const body=opts?.body?JSON.parse(opts.body):null,cmd=url.split('/').at(-1),v=window.__server;window.__requests.push({url,body});const reply=(result,state=v)=>({ok:true,status:200,json:async()=>({result,state:JSON.parse(JSON.stringify(state))})});if(url.endsWith('/api/state'))return {ok:true,status:200,json:async()=>JSON.parse(JSON.stringify(v))};if(cmd==='cart.quantities'){const edits=body.data.lines;await new Promise(r=>setTimeout(r,350));for(const edit of edits){let l=v.cart.find(l=>l.id===edit.id);if(l.revision!==edit.revision)return {ok:false,status:409,json:async()=>({detail:'Stale cart revision'})};l.qty=edit.qty;l.revision='CLR'+String(++rev).padStart(4,'0');}return reply({ok:true});}if(cmd==='checkout'){let l=body.data.lines[0];v.orders=[{id:'ORD1',buyerId:'u',sellerId:'s',status:'AWAITING_PAYMENT',tracking:'PENDING',lines:[{productId:'p',title:'IKEA Table Lamp',qty:l.qty,unitPrice:l.price}],total:l.qty*l.price,subtotal:l.qty*l.price,payDeadline:Date.now()+1800000,address:'Test road',paymentStatus:'PENDING'}];return reply({ok:true,orders:['ORD1']});}if(cmd==='payment'){const o=v.orders[0];o.status='PAID';o.paymentStatus='SUCCESS';v.cart[0].qty-=o.lines[0].qty;v.cart[0].revision='CLR'+String(++rev).padStart(4,'0');return reply({ok:true,removed:0,kept:1,removedUnits:5,remainingUnits:12,changedLines:0});}if(cmd==='case.resolve'){const c=v.cases.find(x=>x.id===body.data.id);c.status='RESOLVED';c.resolution=body.data.note;const o=v.orders.find(x=>x.id===c.orderId);if(body.data.refund>0){const amount=body.data.refund;o.refund={amount,refundAmount:Math.min(amount,o.paidAmount),compensationAmount:Math.max(0,amount-o.paidAmount),processed:false,caseId:c.id,reason:c.resolution};}return reply({ok:true});}if(cmd==='refund'){let o=v.orders.find(o=>o.id===body.data.id);o.paymentStatus='REFUNDED';o.refund.processed=true;return reply({ok:true});}return {ok:false,status:400,json:async()=>({detail:'Unexpected mock request'})};};}''')
    page.evaluate(script)
    def setup(url,f=fixture):page.evaluate('([v,p])=>window.__round2.setup(v,p)',[f,url])
    def ok(message):print('PASS',message,flush=True)
    setup('/buyer/cart');buy=page.locator('[data-quantity-stepper="purchase"] input')
    expect(page.get_by_text('Cart quantity: 17',exact=True)).to_be_visible();buy.fill('5');buy.press('Tab');page.get_by_label('Select IKEA Table Lamp').check();expect(page.locator('[data-cart-summary-total]')).to_have_text('RM 395.00')
    assert page.evaluate('window.__requests.length')==0
    page.get_by_role('button',name='Checkout',exact=True).click();expect(page.get_by_role('heading',name='Checkout',exact=True)).to_be_visible();expect(page.get_by_text('IKEA Table Lamp × 5 — RM 395.00')).to_be_visible();page.get_by_role('button',name='Place order').click()
    expect(page.get_by_text('Simulated payment',exact=True)).to_be_visible();assert page.evaluate("window.__requests.find(r=>r.url.endsWith('/checkout')).body.data.lines[0].qty")==5
    assert page.evaluate('window.__round2.inspect().cart[0].qty')==17
    page.get_by_text('FPX',exact=False).first.click();page.get_by_role('button',name='Pay RM 395.00',exact=True).click();expect(page.get_by_text('Payment received',exact=True).first).to_be_visible()
    expect(page.get_by_text('12 unpurchased units remain in your cart.')).to_be_visible();page.evaluate("window.__round2.go('/buyer/cart')");expect(page.get_by_text('Cart quantity: 12',exact=True)).to_be_visible();ok('fixed cart quantity, partial checkout and remaining quantity')
    af=dict(fixture,actor='admin',orders=[order1],cases=[report,dispute]);setup('/admin/cases',af)
    page.get_by_role('row').filter(has_text='CAS1').get_by_role('button',name='Resolve').click();assert page.locator('dialog [name=refund]').count()==0;page.get_by_role('button',name='Close').click();ok('ordinary report has no payout input')
    page.get_by_role('row').filter(has_text='CAS2').get_by_role('button',name='Resolve').click();f=page.locator('form[data-form=resolve]');expect(f.get_by_text('RM 1,185.00',exact=True)).to_be_visible();a=f.locator('[name=refund]');preset=f.locator('[name=payoutPreset]');note=f.locator('[name=note]')
    for choice,value in [('0.5','197.50'),('1','395.00'),('2','790.00'),('3','1185.00')]:preset.select_option(choice);expect(a).to_have_value(value)
    preset.select_option('custom');a.fill('1.1');note.click();expect(a).to_have_value('1.10');f.get_by_role('button',name='Increase Total payout (RM) by RM 1').click();expect(a).to_have_value('2.10');f.get_by_role('button',name='Decrease Total payout (RM) by RM 1').click();expect(a).to_have_value('1.10');a.press('ArrowUp');expect(a).to_have_value('2.10')
    a.fill('1185.01');assert not a.evaluate('(e)=>e.checkValidity()');preset.select_option('3');note.fill('x'*120);assert not note.evaluate('(e)=>e.checkValidity()');note.fill('1');assert note.evaluate('(e)=>e.checkValidity()');expect(f.get_by_text('Additional compensation: RM 790.00')).to_be_visible();f.get_by_role('button',name='Resolve case').click()
    expect(page.get_by_role('button',name='Process payout')).to_be_visible();assert page.evaluate('window.__requests.at(-1).body.data.refund')==1185
    page.get_by_role('button',name='Process payout').click();page.locator('.confirm-dialog').get_by_role('button',name='Confirm',exact=True).click();expect(page.get_by_text('Simulated payout processed.',exact=True)).to_be_visible();assert page.get_by_role('button',name='Process payout').count()==0;ok('payout presets, amount validation, note budget, RM1 steppers, two decimals and separate processing')
    blocked=dict(af,orders=[dict(order1,paymentStatus='REFUNDED',refund={'amount':395,'processed':True})]);setup('/admin/cases',blocked);page.get_by_role('row').filter(has_text='CAS2').get_by_role('button',name='Resolve').click();assert page.locator('dialog [name=refund]').count()==0;expect(page.get_by_text('A payout is already authorised or processed',exact=False)).to_be_visible();page.get_by_role('button',name='Close').click();ok('already refunded order cannot authorise another payout')
    setup('/buyer/order/ORD1',dict(fixture,orders=[order1]));assert page.get_by_role('button',name='Confirm Delivery').count()==0;expect(page.get_by_role('button',name='Confirm Receipt')).to_be_disabled();page.evaluate("()=>{window.__server.orders[0].tracking='DELIVERED';window.__round2.enablePoll();}");expect(page.get_by_role('button',name='Confirm Receipt')).to_be_enabled(timeout=12000);page.evaluate('window.__round2.disablePoll()');ok('automatic polling updates tracking without buyer action')
    apple=dict(product,id='apple1',title='iPhone 16 Pro Max · 256GB · Black Titanium',category='Smartphones',price=2799,catalog={'model':'iphone-16-pro-max','category':'Smartphones','series':'iPhone 16 Series','name':'iPhone 16 Pro Max','screen':'6.9-inch','storage':'256GB','color':'Black Titanium'})
    apple2=dict(apple,id='apple2',price=2499,sellerId='s2');apple3=dict(apple,id='apple3',price=2999)
    electronic=dict(fixture,products=[product,apple,apple2,apple3],accounts=[buyer,seller,dict(seller,id='s2',name='Second Seller'),admin]);setup('/buyer/products',electronic)
    expect(page.get_by_role('heading',name='Smartphones',exact=True)).to_be_visible();page.get_by_text('iPhone 16 Series',exact=True).first.click()
    expect(page.get_by_role('heading',name='Choose your model')).to_be_visible();page.get_by_role('button',name='iPhone 16 Pro Max',exact=False).click();page.get_by_role('button',name='256GB',exact=True).click();page.get_by_role('button',name='Black Titanium',exact=True).click()
    expect(page.get_by_role('heading',name='2 sellers available · 3 listings')).to_be_visible();assert '2,499.00' in page.locator('.catalog-seller-card').first.inner_text();ok('Apple series, linked specifications, distinct seller count and lowest price')
    assert not errors,errors;browser.close()
