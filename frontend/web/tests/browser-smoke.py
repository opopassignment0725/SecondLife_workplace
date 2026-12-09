"""Optional browser smoke test; mocked API, no access to Supabase. Requires playwright + chromium."""
import json, os, subprocess, time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
server=subprocess.Popen(['node','serve.mjs'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    time.sleep(.5)
    if server.poll() is not None: raise RuntimeError(server.stdout.read().decode())
    account={'id':'u','name':'Test user','email':'test@example.test','role':'BUYER','sellerEnabled':False,'status':'ACTIVE','region':None}
    other={'id':'s','name':'Seller','role':'SELLER','status':'ACTIVE','region':'Setapak, Kuala Lumpur'}
    p={'id':'p','title':'Camera','category':'Electronics','condition':'Good','price':50,'stock':5,'reserved':0,'enabled':True,'sellerId':'s','desc':'Camera','minOfferPct':80,'modelId':'m'}
    fixture={'actor':'u','accounts':[account,other],'products':[p],'categories':['Electronics'],'models':[{'id':'m','name':'Camera','category':'Electronics'}], 'cart':[],'offers':[],'orders':[],'cases':[],'reviews':[],'addresses':[],'wishlist':[],'notices':[],'events':[],'settings':{'paymentMinutes':15,'offerHours':24,'cooldownSeconds':20}}
    def mock(route):
        req=route.request; path=req.url.split('/api/')[1]; body=req.post_data_json if req.method=='POST' else {}
        if req.method=='OPTIONS': route.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});return
        if path.startswith('auth/'):
            if path=='auth/register': assert 'role' not in body; account.update(role='BUYER',sellerEnabled=False)
            elif path=='auth/start-selling': assert body['region']=='Setapak, Kuala Lumpur';account.update(role='SELLER',sellerEnabled=True,region=body['region'])
            elif path=='auth/switch-workspace': account['role']=body['mode']
            elif path=='auth/login': account['role']='ADMIN' if body['email']=='admin@example.test' else 'BUYER'
            result={'token':'mock','actor':'u','role':account['role']}
        elif path=='state':result=fixture
        elif path=='commands/cart.add':fixture['cart']=[{'id':'c','productId':'p','qty':1,'buyerId':'u','revision':'CLR0001','status':'ACTIVE','unitPrice':50}];result={'result':{'ok':True},'state':fixture}
        elif path=='commands/wishlist.toggle':fixture['wishlist']=[{'productId':'p','note':''}];result={'result':{'ok':True},'state':fixture}
        else: raise AssertionError('Unexpected request '+path)
        route.fulfill(status=200,content_type='application/json',body=json.dumps(result),headers={'Access-Control-Allow-Origin':'*'})
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),args=['--no-sandbox']);page=browser.new_page();errors=[];page.on('pageerror',lambda err:errors.append(str(err)));
        page.route('**/api/**',mock)
        origin='http://127.0.0.1:5173';page.goto(origin);page.get_by_role('button',name='Create account').click();assert page.get_by_text('What is your role?').count()==0
        page.get_by_label('Username').fill('Test user');page.get_by_label('Email').fill('test@example.test');page.get_by_label('Password',exact=True).fill('Abcd1234');page.get_by_label('Confirm password').fill('Abcd1234');page.get_by_label('I agree').check();page.get_by_role('button',name='Create account').last.click();page.wait_for_url('**/buyer');page.get_by_role('heading',name='Shop').wait_for()
        page.get_by_role('link',name='Camera',exact=True).click();page.get_by_role('button',name='Add to cart').click();page.get_by_text('Changes saved').wait_for();page.goto(origin+'/buyer/cart');page.get_by_role('heading',name='Your cart').wait_for();page.get_by_label('Select Camera').check();page.get_by_role('button',name='Checkout').click();page.get_by_text('No saved address yet.').wait_for()
        page.goto(origin+'/buyer/profile');page.get_by_role('button',name='Start Selling').click();page.get_by_label('City / Area').fill('Setapak');page.get_by_label('State / Federal territory').select_option('Kuala Lumpur');page.get_by_role('dialog').get_by_role('button',name='Start Selling').click();page.wait_for_url('**/seller');page.get_by_role('heading',name='Seller overview').wait_for()
        for pth in ['overview','listings','offers','orders','delivery','cases','profile','notification']:
            page.goto(origin+'/seller/'+pth);page.locator('main h1').wait_for();assert 'Access denied' not in page.locator('main').inner_text()
        page.goto(origin+'/seller/listings');page.get_by_role('button',name='New listing').click();assert page.get_by_role('button',name='Publish listing').is_disabled();page.get_by_role('button',name='Close').click()
        page.get_by_label('Account options').click();page.get_by_role('button',name='Switch to Buyer').click();page.wait_for_url('**/buyer');page.get_by_role('heading',name='Shop').wait_for()
        for pth in ['products','wishlist','cart','offers','orders','reviews','cases','profile','notification']:
            page.goto(origin+'/buyer/'+pth);page.locator('main h1').wait_for();assert 'Access denied' not in page.locator('main').inner_text()
        page.goto(origin+'/admin/settings');page.get_by_role('heading',name='Access denied').wait_for();page.get_by_label('Account options').click();page.get_by_role('button',name='Sign out').click();page.get_by_role('button',name='Log in').last.wait_for();page.get_by_label('Email').fill('admin@example.test');page.get_by_label('Password',exact=True).fill('Abcd1234');page.get_by_role('button',name='Log in').last.click();page.wait_for_url('**/admin');page.get_by_role('heading',name='Admin overview').wait_for()
        for pth in ['overview','users','listings','categories','orders','delivery','cases','settings','profile','notification']:
            page.goto(origin+'/admin/'+pth);page.locator('main h1').wait_for();assert 'Access denied' not in page.locator('main').inner_text()
        page.get_by_label('Account options').click();assert page.get_by_role('button',name='Switch to Seller').count()==0
        page.set_viewport_size({'width':390,'height':844});page.goto(origin+'/admin/users');page.locator('main h1').wait_for();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors;browser.close();print('PASS mocked browser: registration, cart, selling setup, switch, route restriction, Buyer/Seller/Admin routes, mobile layout')
finally:
    server.terminate();server.wait(timeout=5)
