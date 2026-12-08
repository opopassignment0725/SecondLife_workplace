const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
let route = '/login', effects = [], navigation = [], register = false;
let state;
const go = (...args) => navigation.push(args);
const store = { useStore: () => state, useRoute: () => route, go, StoreProvider: ({children}) => children };
const source = name => fs.readFileSync(path.join(__dirname, '../src', name), 'utf8');
let profileSearch = '';
function load(name, mocks, extra = '') {
  const module = { exports: {} };
  const js = ts.transpileModule(source(name) + extra, { compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022} }).outputText;
  vm.runInNewContext(js, {module, exports: module.exports, React, URL, URLSearchParams, window: {location: {get search() { return profileSearch; }}}, require: id => mocks[id] ?? (id==='../region'?region:id==='../RegionFields'?regionFields:require(id))}, {filename:name});
  return module.exports;
}
const react = {...React, useEffect: fn => effects.push(fn), useState: initial => React.useState(register && initial === 'login' ? 'register' : initial)};
const productImage = load('productImage.ts', {});
const ui = load('ui.tsx', {'react': react, './store':store, './productImage':productImage});
const region = load('region.ts', {});
const regionFields = load('RegionFields.tsx', {'./ui':ui,'./region':region});
const auth = load('screens/Auth.tsx', {'react':react, '../store':store, '../ui':ui});
const profile = load('screens/Profile.tsx', {'react':react, '../store':store, '../ui':ui});
const app = load('App.tsx', {'react':react, './store':store, './ui':ui, './screens/Auth':auth, './screens/Profile':profile,
  './BuyerScreen': {BuyerScreen: ({route}) => React.createElement('p',null,'buyer-content:'+route)},
  './Workspaces': {Workplace: ({page}) => React.createElement('p',null,'workspace-content:'+page)}
}).default;
function reset(account=null, mode='normal') {
  effects=[]; navigation=[];
  state={account, user:account ? {name:account.name,email:'test@example.com'} : null, orders:[], addresses:[], isActiveOrder:()=>false, demoMode:mode, notices:[],cart:[],toasts:[],actor:'test',busy:false,logout(){},refresh(){}};
}
function render() {return renderToStaticMarkup(React.createElement(app));}
for (const url of ['/login','/','/buyer/orders','/seller','/admin']) {
  reset();route=url;const html=render();effects.forEach(fn=>fn());
  assert.match(html,/Login page/); assert.match(html,/Great finds, second-hand prices/);
  assert.doesNotMatch(html,/Workplace navigation|Toggle navigation|View notifications|Account options|Academic marketplace|<footer/);
  assert.match(html,/placeholder="secondlifeuser@example.com"/);
  if(url!=='/login') assert.deepEqual(navigation,[['/login',true]]);
}
for (const role of ['BUYER','SELLER','ADMIN']) {
  reset({role,name:'Test user',status:'ACTIVE'});route='/'+role.toLowerCase();
  const html=render();assert.match(html,/Workplace navigation/);assert.match(html,/Account options/);assert.match(html,/View notifications/);
  assert.doesNotMatch(html,/Page not found|Access denied|Academic marketplace/);
  assert.match(html,role==='BUYER'?/buyer-content:\/products/:/workspace-content:overview/);
  route='/login';effects=[];render();effects.forEach(fn=>fn());assert.deepEqual(navigation,[['/'+role.toLowerCase(),true]]);
}
reset(null,'loading');route='/seller/orders';render();effects.forEach(fn=>fn());assert.deepEqual(navigation,[]);
reset();register=true;const form=renderToStaticMarkup(React.createElement(auth.Auth));
assert.match(form,/Username/);assert.doesNotMatch(form,/What is your role\?/);assert.match(form,/I agree to use SecondLife responsibly/);
assert.match(form,/start selling later from your profile/);
assert.equal((form.match(/placeholder="8 - 12 characters"/g)||[]).length,2);
const remote=source('remoteStore.tsx');
const goCode=remote.match(/export function go\(path:string, replace=false\) \{[^\n]+/)[0].replace('export ','');
const visits=[];const context={history:{pushState:(_,__,p)=>visits.push(['push',p]),replaceState:(_,__,p)=>visits.push(['replace',p])},window:{dispatchEvent(){}},PopStateEvent:class{}};
vm.runInNewContext(ts.transpile(goCode),context);
context.go('/login',true);context.go('/orders');context.go('/admin');
assert.deepEqual(visits,[['replace','/login'],['push','/buyer/orders'],['push','/admin']]);
console.log('PASS logged-out routes, authenticated role roots, session loading, registration fields and history navigation');

register=false;
for (const role of ['BUYER','SELLER','ADMIN']) {
  reset({role,name:'Test user',email:'test@example.com',status:'ACTIVE'});
  route='/'+role.toLowerCase()+'/profile';
  const html=render();
  assert.doesNotMatch(html,/Access denied|My offers|My ratings|Log out|role="tablist"/);
  for(const heading of ['profile-heading','addresses-heading','account-heading']) assert(html.includes('id="'+heading+'"'));
  if(role==='BUYER') assert.match(html,/Add address/);
  else {assert.doesNotMatch(html,/Add address/);assert.match(html,/Shipping addresses are used by buyer accounts/);}
  assert.doesNotMatch(html,/>Account<\/a>/);
}
reset({role:'SELLER',name:'Test user',status:'ACTIVE'});route='/admin/profile';assert.match(render(),/Access denied/);
console.log('PASS all role profile pages, stacked sections, buyer-only addresses and cross-role restriction');

for (const role of ['SELLER','ADMIN']) {
  for (const page of ['notification','notifications']) {
    reset({role,name:'Test user',status:'ACTIVE'});
    route='/'+role.toLowerCase()+'/'+page;
    assert.match(render(),new RegExp('workspace-content:'+page));
    assert.doesNotMatch(render(),/Access denied/);
    for (const other of ['buyer','seller','admin'].filter(other=>other!==role.toLowerCase())) {
      route='/'+other+'/'+page;
      assert.match(render(),/Access denied/);
    }
    reset({role,name:'Test user',status:'SUSPENDED'});
    route='/'+role.toLowerCase()+'/'+page;
    assert.match(render(),/Account restricted/);
  }
}
console.log('PASS seller/admin notification routes and aliases, cross-role denial and suspended-account restriction');

const catalogData=load('data.ts', {});
const catalog=load('screens/Catalog.tsx', {'react':react, '../data':catalogData, '../store':{...store,fmt:n=>'RM '+n}, '../ui':ui});
const example={id:'p1',title:'Camera',category:'Cameras',condition:'Good',price:850,stock:1,reserved:0,enabled:true,sellerId:'s1',desc:'Minor cosmetic marks',hue:160};
reset({role:'BUYER',name:'Test user',status:'ACTIVE'});
Object.assign(state,{data:{products:[example],categories:['Cameras'],reviews:[],orders:[],accounts:[]}, products:[example],wishlist:[],offers:[],seller:()=>({name:'Seller',rating:4.5,reviews:2,sales:3,activeListings:1,since:2026})});
let catalogHtml=renderToStaticMarkup(React.createElement(catalog.Products));
assert.match(catalogHtml,/Browse items/);assert.match(catalogHtml,/placeholder="Search"/);assert.match(catalogHtml,/>Default</);
assert.doesNotMatch(catalogHtml,/Recommended|items from sellers|Only .* left|Out of stock|SOLD|items available/);
const detail=renderToStaticMarkup(React.createElement(catalog.ProductDetail,{id:'p1'}));
assert.match(detail,/Stock: 1/);assert.match(detail,/Active listings/);assert.match(detail,/Member since 2026/);
assert.doesNotMatch(detail,/positive|Replies|Malaysia|Only .* left|Out of stock/);
state.data.products=[{...example,stock:0}];state.products=[{...example,stock:0}];
catalogHtml=renderToStaticMarkup(React.createElement(catalog.Products));assert.match(catalogHtml,/SOLD/);assert.match(catalogHtml,/grayscale opacity-75/);
state.data.products=[{...example,stock:1,reserved:1}];
catalogHtml=renderToStaticMarkup(React.createElement(catalog.Products));assert.doesNotMatch(catalogHtml,/SOLD/);
let hookIndex=0;
const searchReact={...react,useState:initial=>React.useState(hookIndex++===0?'Camera':initial)};
const searchCatalog=load('screens/Catalog.tsx',{'react':searchReact,'../data':catalogData,'../store':{...store,fmt:n=>'RM '+n},'../ui':ui});
state.products=[example];hookIndex=0;assert.match(renderToStaticMarkup(React.createElement(searchCatalog.Products)),/1 items available/);
state.products=[{...example,stock:0}];hookIndex=0;assert.match(renderToStaticMarkup(React.createElement(searchCatalog.Products)),/0 items available/);
console.log('PASS catalog copy, stock, SOLD versus reserved, seller statistics display and search availability');

state.seller=()=>({name:'Seller',region:'Selangor',rating:4.5,reviews:2,sales:3,activeListings:1,since:2026});
state.products=[example];
assert.match(renderToStaticMarkup(React.createElement(catalog.Products)),/Selangor/);
assert.match(renderToStaticMarkup(React.createElement(catalog.ProductDetail,{id:'p1'})),/Selangor/);
reset({role:'SELLER',name:'Seller',status:'ACTIVE',region:null});route='/seller/profile';
assert.match(render(),/City \/ Area/);assert.match(render(),/Complete your city \/ area/);
const sellerReact={...react,useState:initial=>React.useState(initial==='login'?'register':initial==='BUYER'?'SELLER':initial)};
const sellerAuth=load('screens/Auth.tsx',{'react':sellerReact,'../store':store,'../ui':ui});
assert.doesNotMatch(renderToStaticMarkup(React.createElement(sellerAuth.Auth)),/City \/ Area/);
console.log('PASS buyer-only registration, seller profile region input and public catalog region');
reset({role:'BUYER',name:'Buyer',status:'ACTIVE',sellerEnabled:false});route='/buyer/profile';assert.match(render(),/Start Selling/);
reset({role:'BUYER',name:'Buyer',status:'ACTIVE',sellerEnabled:true});route='/buyer/profile';assert.match(render(),/Switch to Seller/);
reset({role:'SELLER',name:'Seller',status:'ACTIVE',sellerEnabled:true});route='/seller/profile';assert.match(render(),/Switch to Buyer/);
reset({role:'ADMIN',name:'Admin',status:'ACTIVE'});route='/admin/profile';assert.doesNotMatch(render(),/Start Selling|Switch to Buyer|Switch to Seller/);

const buyStore={...store,fmt:n=>'RM '+n,fmtDate:()=> 'Today',countdown:()=> '10m'};
const buying=load('screens/Buying.tsx',{'react':react,'../data':catalogData,'../store':buyStore,'../ui':ui,'./Catalog':catalog});
const ordersUI=load('screens/Orders.tsx',{'react':react,'../data':catalogData,'../store':buyStore,'../ui':ui});
reset({role:'BUYER',name:'Buyer',status:'ACTIVE'});
Object.assign(state,{data:{products:[example],settings:{paymentMinutes:15}},products:[example],wishlist:[{productId:'p1',note:''}],product:()=>state.products[0],seller:()=>({name:'Seller',region:'Selangor'}),selected:['c1'],cart:[{id:'c1',productId:'p1',qty:2,unitPrice:850,status:'ACTIVE'}],linePrice:()=>850,orderStatus:o=>o.status,now:0});
const renderComponent=c=>renderToStaticMarkup(React.createElement(c));
let html=renderComponent(catalog.Wishlist);
assert.match(html,/Cameras/);assert.match(html,/Seller.*Selangor/);assert.match(html,/Add a note/);assert.match(html,/bg-red-700 text-white/);
state.data.products=[{...example,stock:0}];state.products=[{...example,stock:0}];
html=renderComponent(catalog.Wishlist);assert.match(html,/disabled=""[^>]*>Sold<\/button>/);assert.match(html,/grayscale opacity-75/);
state.products=[example];state.data.products=[example];
html=renderComponent(buying.Checkout);
assert.match(html,/No saved address yet/);assert.match(html,/Set up address/);assert.match(html,/redirect=\/buyer\/checkout/);assert.match(html,/Add a delivery address first/);assert.match(html,/disabled=""[^>]*>Place 1 order/);assert.match(html,/Quantity : 2/);assert.doesNotMatch(html,/Shared inventory validation|Separate order|<dt>Delivery<\/dt>/);
state.addresses=[{id:'a1',isDefault:true,fullAddress:'Kuala Lumpur',label:'Home'}];html=renderComponent(buying.Checkout);assert.match(html,/Manage address/);assert.doesNotMatch(html,/disabled=""[^>]*>Place 1 order|Add a delivery address first/);
state.orders=[{id:'o1',sellerId:'s1',status:'PAID',tracking:'PENDING',lines:[{productId:'p1',title:'Camera',qty:1}],total:850,createdAt:0}];
html=renderComponent(ordersUI.Orders);assert.match(html,/To ship/);assert.match(html,/View details/);assert.match(html,/All \(1\)/);assert.match(html,/In progress \(1\)/);assert.doesNotMatch(html,/>Pending<|>Paid<|Track order/);
state.orders[0].tracking='SHIPPED';html=renderComponent(ordersUI.Orders);assert.match(html,/Track order/);assert.match(html,/Shipped/);
state.notices=[{id:'n1',title:'Payment received',body:'Buyer paid RM 850 for o1',at:0,read:false}];
const noticeProfile=load('screens/Profile.tsx',{'react':react,'../store':buyStore,'../ui':ui});html=renderComponent(noticeProfile.Notifications);assert.match(html,/Payment received/);assert.match(html,/Buyer paid RM 850 for o1/);assert.match(html,/Mark all as read/);
console.log('PASS wishlist availability, checkout address gating, order delivery labels/counts and notification page');

(async () => {
  reset({role:'BUYER',name:'Buyer',status:'ACTIVE'});
  const address={id:'',name:'Buyer',phone:'0123456789',fullAddress:'Kuala Lumpur',isDefault:true,label:'Home'};
  let index=0;
  const hooks={...React,useState:initial=>[index++===2 ? address : initial,()=>{}]};
  const tested=load('screens/Profile.tsx',{'react':hooks,'../store':buyStore,'../ui':ui}, '\nexport {AddressForm};');
  function find(node,type) {
    if(!node || typeof node!=='object') return;
    if(node.type===type) return node;
    for(const child of React.Children.toArray(node.props?.children)) {const found=find(child,type);if(found)return found;}
  }
  for(const [query,expected] of [['?redirect=/buyer/checkout',1],['?redirect=https://example.com',0],['',0]]) {
    index=0;navigation=[];profileSearch=query;
    const form=find(tested.Profile(),tested.AddressForm);
    assert(form);form.props.onSaved();assert.equal(navigation.length,expected);
    if(expected)assert.deepEqual(navigation[0],['/buyer/checkout',true]);
  }
  // Exercise the actual save action: failed writes stay in the form; successful writes close and return.
  let callbacks=0;
  for(const success of [false,true]) {
    index=0;state.saveAddress=async()=>success;
    const modal=tested.AddressForm({initial:address,onClose:()=>callbacks++,onSaved:()=>callbacks++});
    const save=React.Children.toArray(modal.props.actions.props.children).find(b=>b.props.children==='Save address');
    await save.props.onClick();assert.equal(callbacks,success?2:0);
  }
  console.log('PASS successful address save return, failed save retention and checkout redirect allowlist');
})().catch(error=>{console.error(error);process.exitCode=1;});

const domain=load('domain.ts',{'./data':catalogData});
const table=load('Table.tsx',{'react':react,'./ui':ui});
const wsMocks={'react':react,'./store':buyStore,'./ui':ui,'./Table':table,'./domain':domain,'./productImage':productImage,'./photoUpload':{uploadPhoto:async()=>{throw new Error('test upload')}}};
const ws=load('Workspaces.tsx',wsMocks);
reset({role:'SELLER',name:'Seller',status:'ACTIVE'});profileSearch='';
const orderExample={id:'ORD1',buyerId:'b1',sellerId:'test',status:'PAID',tracking:'PENDING',total:23,createdAt:1,lines:[{productId:'p1',title:'Camera',qty:1,unitPrice:23}]};
Object.assign(state,{orders:[orderExample],offers:[],cases:[],notices:[],data:{products:[{...example,sellerId:'test'}],orders:[orderExample],accounts:[{id:'b1',name:'Buyer Name'}],models:[],events:[]},seller:()=>({name:'Seller Own Name'}),product:()=>example,offerStatus:o=>o.status,orderStatus:o=>o.status});
let sellerHtml=renderComponent(ws.Overview);
assert.match(sellerHtml,/Active listings/);assert.match(sellerHtml,/Pending offers/);assert.match(sellerHtml,/Recent orders/);assert.match(sellerHtml,/Total sales: RM 23/);assert.match(sellerHtml,/href="\/seller\/listings\?new=1"/);assert.doesNotMatch(sellerHtml,/Pagination|One marketplace/);
state.orders=Array.from({length:6},(_,i)=>({...orderExample,id:'ORD'+i,createdAt:i}));sellerHtml=renderComponent(ws.Overview);assert.match(sellerHtml,/ORD5/);assert.doesNotMatch(sellerHtml,/ORD0|ORD1/);
sellerHtml=renderComponent(ws.Listings);assert.match(sellerHtml,/Product listing/);assert.match(sellerHtml,/1 available/);assert.doesNotMatch(sellerHtml,/Seller Own Name|on hand|0 reserved/);
state.data.products=[{...example,sellerId:'test',stock:0}];sellerHtml=renderComponent(ws.Listings);assert.match(sellerHtml,/>View<\/button>/);assert.doesNotMatch(sellerHtml,/>Edit<\/button>/);
sellerHtml=renderComponent(ws.IncomingOffers);assert.match(sellerHtml,/No offers yet/);assert.doesNotMatch(sellerHtml,/Search offered products|<table|Pagination/);
state.orders=[orderExample,{...orderExample,id:'UNPAID',status:'AWAITING_PAYMENT'}];sellerHtml=renderComponent(ws.ManagedOrders);assert.match(sellerHtml,/Buyer Name/);assert.doesNotMatch(sellerHtml,/Seller Own Name|Buyer \/ seller|View order/);assert.match(sellerHtml,/aria-label="View ORD1"/);
sellerHtml=renderToStaticMarkup(React.createElement(ws.ManagedOrders,{deliveryOnly:true}));assert.match(sellerHtml,/Ship order/);assert.match(sellerHtml,/Not shipped yet/);assert.match(sellerHtml,/Tracking ID/);assert.doesNotMatch(sellerHtml,/UNPAID|>Total<|Buyer \/ seller/);
const selectedHooks={...react,useState:initial=>React.useState(initial==='ALL'?'READY':initial)};
const filteredWS=load('Workspaces.tsx',{...wsMocks,react:selectedHooks});state.orders.push({...orderExample,id:'SHIPPED1',tracking:'SHIPPED'});sellerHtml=renderToStaticMarkup(React.createElement(filteredWS.ManagedOrders,{deliveryOnly:true}));assert.match(sellerHtml,/ORD1/);assert.doesNotMatch(sellerHtml,/SHIPPED1|UNPAID/);
state.cases=[{id:'C1',type:'ORDER_DISPUTE',status:'RESOLVED',details:'Problem',orderId:'ORD1'}];sellerHtml=renderComponent(ws.ManagedCases);assert.match(sellerHtml,/Order dispute/);assert.match(sellerHtml,/ORD1.*Camera/);assert.match(sellerHtml,/View details/);assert.doesNotMatch(sellerHtml,/ORDER_DISPUTE|Open case/);
console.log('PASS seller overview, latest four orders, listing stock, empty offers, order navigation, delivery filters and case hierarchy');

const forms=load('Workspaces.tsx',wsMocks,'\nexport {ListingForm,OrderPanel,ShipPanel};');
let formHtml=renderToStaticMarkup(React.createElement(forms.ListingForm,{listing:{...example,stock:0},onClose(){}}));
assert.match(formHtml,/Listing details/);assert.match(formHtml,/<fieldset disabled/);assert.doesNotMatch(formHtml,/Save listing/);
formHtml=renderToStaticMarkup(React.createElement(forms.ShipPanel,{order:orderExample,onClose(){}}));assert.match(formHtml,/Tracking ID/);assert.match(formHtml,/disabled=""[^>]*>Ship order/);
state.data.events=[{id:'e1',orderId:'ORD1',type:'SHIPPED',at:0,source:'SELLER'}];
formHtml=renderToStaticMarkup(React.createElement(forms.OrderPanel,{order:{...orderExample,tracking:'SHIPPED',courier:'Courier',trackingNumber:'ABC123'},admin:false,onClose(){}}));
assert.match(formHtml,/Order status :/);assert.match(formHtml,/Delivery status :/);assert.match(formHtml,/Created on :/);assert.match(formHtml,/Tracking ID: ABC123/);assert.doesNotMatch(formHtml,/SELLER/);
console.log('PASS sold listing read-only view and shipping/detail modal presentation');

const imageProduct={...example,imageUrl:'https://example.com/camera.jpg'};
const photoHtml=renderToStaticMarkup(React.createElement(ui.Img,{p:imageProduct}));
assert.match(photoHtml,/<img[^>]*src="https:\/\/example.com\/camera.jpg"/);
assert.match(photoHtml,/alt="Camera"/);assert.match(photoHtml,/referrerPolicy="no-referrer"/i);
for(const url of ['',null,'http://example.com/image.jpg','javascript:alert(1)','https://user:pass@example.com/a.jpg']) {
  const output=renderToStaticMarkup(React.createElement(ui.Img,{p:{...example,imageUrl:url}}));
  assert.doesNotMatch(output,/<img /);assert.match(output,/Photo placeholder/);
}
let failedImage=null;
const imageHooks={...React,useState:initial=>[failedImage,value=>{failedImage=value;}],useEffect(){}};
const imageUI=load('ui.tsx',{'react':imageHooks,'./store':store,'./productImage':productImage});
let photo=imageUI.Img({p:imageProduct});
let imageNode=React.Children.toArray(photo.props.children).find(child=>child.type==='img');
assert(imageNode);imageNode.props.onError();
photo=imageUI.Img({p:imageProduct});assert(!React.Children.toArray(photo.props.children).some(child=>child.type==='img'));
photo=imageUI.Img({p:{...imageProduct,imageUrl:'https://example.com/new.jpg'}});
assert(React.Children.toArray(photo.props.children).some(child=>child.type==='img'));
formHtml=renderToStaticMarkup(React.createElement(forms.ListingForm,{listing:{...imageProduct,stock:1},onClose(){}}));
assert.match(formHtml,/Change photo/);assert.match(formHtml,/src="https:\/\/example.com\/camera.jpg"/);assert.doesNotMatch(formHtml,/Product image link/);
formHtml=renderToStaticMarkup(React.createElement(forms.ListingForm,{listing:{...example,stock:1,imageUrl:'javascript:alert(1)'},onClose(){}}));
assert.match(formHtml,/Upload photo/);assert.match(formHtml,/disabled=""[^>]*>Save listing/);assert.doesNotMatch(formHtml,/Photo placeholder/);
formHtml=renderToStaticMarkup(React.createElement(forms.ListingForm,{listing:null,onClose(){}}));
assert.match(formHtml,/Upload photo/);assert.match(formHtml,/disabled=""[^>]*>Publish listing/);assert.doesNotMatch(formHtml,/<img |Photo placeholder/);
console.log('PASS product images, invalid-link placeholder, failed-load fallback, URL replacement and listing preview validation');

reset({role:'ADMIN',name:'Admin',status:'ACTIVE'});profileSearch='';
const adminOrders=[{...orderExample,id:'OLDER',createdAt:1,status:'CANCELLED'},{...orderExample,id:'LATEST',createdAt:9,status:'COMPLETED'}];
Object.assign(state,{orders:adminOrders,offers:[{id:'of1',productId:'p1',buyerId:'b1',status:'PENDING',proposed:20,expiresAt:10}],cases:[],notices:[],data:{products:[{...example,stock:0,sellerId:'test'}],orders:adminOrders,accounts:[{id:'test',name:'Top Seller',role:'SELLER',email:'seller@example.com',status:'ACTIVE'},{id:'b1',name:'Buyer Name',role:'BUYER',email:'buyer@example.com',status:'SUSPENDED'},{id:'admin',name:'Admin Name',role:'ADMIN',email:'admin@example.com',status:'ACTIVE'}],models:[{id:'m1',category:'Cameras',name:'Camera'}],categories:['Cameras','Empty'],events:[],settings:{paymentMinutes:15,offerHours:24,cooldownSeconds:30}},seller:()=>({name:'Top Seller'}),product:()=>example,offerStatus:o=>o.status,orderStatus:o=>o.status,now:0});
let adminHtml=renderComponent(ws.Overview);assert.match(adminHtml,/Paid volume: RM 23/);assert.match(adminHtml,/Manage listings/);assert.match(adminHtml,/Top Seller/);assert.match(adminHtml,/href="\/admin\/offers"/);assert.match(adminHtml,/>Seller<\/th>/);
adminHtml=renderComponent(ws.Listings);assert.doesNotMatch(adminHtml,/>Disable<\/button>/);assert.match(adminHtml,/>-<\/span>/);
adminHtml=renderComponent(ws.Users);assert.match(adminHtml,/Admin user/);assert.match(adminHtml,/Buyers/);assert.match(adminHtml,/Sellers/);assert.match(adminHtml,/Suspended/);
adminHtml=renderComponent(ws.Categories);assert.match(adminHtml,/>Items<\/th>/);assert.match(adminHtml,/Add new category/);assert.match(adminHtml,/disabled=""[^>]*>Remove/);assert.doesNotMatch(adminHtml,/>Models<\/th>/);
adminHtml=renderComponent(ws.ManagedOrders);assert(adminHtml.indexOf('LATEST')<adminHtml.indexOf('OLDER'));assert.match(adminHtml,/>Buyer<\/th>/);assert.match(adminHtml,/>Seller<\/th>/);assert.doesNotMatch(adminHtml,/Order \/ delivery|View order/);
adminHtml=renderToStaticMarkup(React.createElement(forms.OrderPanel,{order:adminOrders[0],admin:true,onClose(){}}));assert.match(adminHtml,/Delivery status : .*CANCELLED/);
adminHtml=renderToStaticMarkup(React.createElement(ws.ManagedOrders,{deliveryOnly:true}));assert.match(adminHtml,/Courier/);assert.match(adminHtml,/Tracking ID/);assert.doesNotMatch(adminHtml,/>Total<\/th>|Ship order/);
state.cases=[{id:'old',caseType:'USER_REPORT',type:'USER_REPORT',subjectId:'test',status:'RESOLVED',details:'Closed case',createdAt:99},{id:'open',caseType:'PRODUCT_REPORT',type:'PRODUCT_REPORT',productId:'p1',status:'OPEN',details:'Open case details',createdAt:1}];
adminHtml=renderComponent(ws.ManagedCases);assert.match(adminHtml,/User: Top Seller/);assert.match(adminHtml,/Listing: Camera/);assert(adminHtml.indexOf('Open case details')<adminHtml.indexOf('Closed case'));
adminHtml=renderToStaticMarkup(React.createElement(ws.Status,{value:'WITHDRAWN'}));assert.match(adminHtml,/bg-slate-100 text-slate-800/);
adminHtml=renderComponent(ws.IncomingOffers);assert.doesNotMatch(adminHtml,/>Accept<|>Decline<|>Decision</);
adminHtml=renderComponent(ws.Settings);assert.match(adminHtml,/disabled=""[^>]*>Save settings/);assert.match(adminHtml,/Delivery status rules/);assert.match(adminHtml,/Unpaid orders are automatically cancelled/);
const invalidHooks={...react,useState:initial=>React.useState(initial===state.data.settings?{...initial,paymentMinutes:1.5}:initial)};
const invalidSettings=load('Workspaces.tsx',{...wsMocks,react:invalidHooks});adminHtml=renderComponent(invalidSettings.Settings);assert.match(adminHtml,/Enter a whole number/);assert.match(adminHtml,/disabled=""[^>]*>Save settings/);
const changedHooks={...react,useState:initial=>React.useState(initial===state.data.settings?{...initial,paymentMinutes:16}:initial)};
adminHtml=renderComponent(load('Workspaces.tsx',{...wsMocks,react:changedHooks}).Settings);assert.doesNotMatch(adminHtml,/disabled=""[^>]*>Save settings/);
console.log('PASS admin metrics, moderation, category constraints, order sorting/actors, cancellation display, case targets and settings validation');

assert.deepEqual(JSON.parse(JSON.stringify(region.splitRegion('Selangor'))),{city:'',state:'Selangor'});
assert.deepEqual(JSON.parse(JSON.stringify(region.splitRegion('Setapak, Kuala Lumpur'))),{city:'Setapak',state:'Kuala Lumpur'});
assert.equal(region.joinRegion(' Setapak ','Kuala Lumpur'),'Setapak, Kuala Lumpur');
assert.equal(region.regionError('Setapak','Kuala Lumpur'),'');
for(const [city,stateName] of [['','Selangor'],['City','Unknown'],['City, Extra','Selangor'],['x'.repeat(119),'Selangor']])assert(region.regionError(city,stateName));
console.log('PASS seller location composition, legacy state parsing and validation');

const noticeFixtures=[
  {id:'read-new',title:'Read newest',body:'Already seen',read:true,at:300},
  {id:'unread-old',title:'Unread older',body:'Pending',read:false,at:100},
  {id:'unread-new',title:'Unread newest',body:'Pending',read:false,at:200},
];
const notificationProps={notices:noticeFixtures,markRead:id=>{noticeFixtures.find(n=>n.id===id).read=true;},formatTime:String};
let notificationHtml=renderToStaticMarkup(React.createElement(ui.NotificationCards,notificationProps));
assert(notificationHtml.indexOf('Unread newest')<notificationHtml.indexOf('Unread older'));
assert(notificationHtml.indexOf('Unread older')<notificationHtml.indexOf('Read newest'));
assert.equal((notificationHtml.match(/aria-label="Unread notification"/g)||[]).length,2);
assert.match(notificationHtml,/bg-red-500[^"]*text-white/);
assert.match(notificationHtml,/bg-slate-100/);
assert.deepEqual(noticeFixtures.map(n=>n.id),['read-new','unread-old','unread-new']);
notificationProps.markRead('unread-new');
notificationHtml=renderToStaticMarkup(React.createElement(ui.NotificationCards,notificationProps));
assert(notificationHtml.indexOf('Unread older')<notificationHtml.indexOf('Read newest'));
assert.equal((notificationHtml.match(/aria-label="Unread notification"/g)||[]).length,1);
assert.match(notificationHtml,/aria-label="Read: Unread newest"/);
console.log('PASS shared notification unread-first ordering, red marker, grey read state and read transition');
