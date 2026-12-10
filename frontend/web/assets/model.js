export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const money = value => 'RM ' + Number(value || 0).toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
export const date = value => value ? new Date(value).toLocaleString('en-MY') : '—';
export const available = p => p?.enabled ? Math.max(0,p.stock-p.reserved) : 0;
export const offerStatus = (o,now=Date.now()) => o.status==='ACCEPTED'&&o.usedBy?'USED':['PENDING','ACCEPTED'].includes(o.status) && now>=o.expiresAt ? 'EXPIRED' : o.status;
// An explicitly selected offer must never silently turn into a full-price purchase.
export function invalidSelectedOffer(line,offers,chosen,now=Date.now()){const id=chosen[line.productId];if(!id)return false;const o=offers.find(o=>o.id===id&&o.productId===line.productId&&o.buyerId===line.buyerId);return !o||offerStatus(o,now)!=='ACCEPTED'||!!o.usedBy;}
export const refundProcessed=o=>o.refund?.processed??!!o.refund?.executedAt;
export function salesTotals(orders){const rows=orders.filter(o=>['PAID','COMPLETED'].includes(o.status)&&(o.paymentStatus===undefined||['SUCCESS','REFUNDED'].includes(o.paymentStatus)));let gross=0,refunded=0,completed=0,pending=0;for(const o of rows){const paid=Math.round(Number(o.total)*100),refund=refundProcessed(o)?Math.round(Number(o.refund.amount)*100):0;gross+=paid;refunded+=refund;if(o.status==='COMPLETED')completed+=paid-refund;else pending+=paid-refund;}return {gross:gross/100,refunded:refunded/100,net:(gross-refunded)/100,completed:completed/100,pending:pending/100};}
export const states = ['Johor','Kedah','Kelantan','Melaka','Negeri Sembilan','Pahang','Penang','Perak','Perlis','Sabah','Sarawak','Selangor','Terengganu','Kuala Lumpur','Labuan','Putrajaya'];
export function validRegion(city,state){return !!city.trim() && !/[,，]/.test(city) && states.includes(state) && (city.trim()+', '+state).length<=120;}
export function validPhoto(url) {if(!url || url.length>120 || /[\s\\\x00-\x1f\x7f]/.test(url) || !url.startsWith('https://'))return false;try{const u=new URL(url);return !!u.hostname&&!u.username&&!u.password&&!u.hash&&!u.port;}catch{return false;}}
export function roleData(data){const id=data.actor;const account=data.accounts.find(a=>a.id===id);const role=account?.role;const admin=role==='ADMIN';const seller=role==='SELLER';const orders=data.orders.filter(o=>admin||(seller?o.sellerId===id:o.buyerId===id));const offers=data.offers.filter(o=>admin||(seller?data.products.some(p=>p.id===o.productId&&p.sellerId===id):o.buyerId===id));return {id,account,role,admin,seller,orders,offers,cases:data.cases.filter(c=>admin||!c.orderId||orders.some(o=>o.id===c.orderId)),products:data.products.filter(p=>p.enabled&&data.accounts.some(a=>a.id===p.sellerId&&a.status==='ACTIVE'))};}
export function linePrice(line,product,offers,selectedOffer){const o=offers.find(o=>o.id===selectedOffer&&o.productId===line.productId&&o.buyerId===line.buyerId&&offerStatus(o)==='ACCEPTED'&&!o.usedBy);return o?o.proposed:product?.price??0;}
export const checkoutLines = (lines,products,offers,chosen) => lines.map(l=>({id:l.id,revision:l.revision,price:linePrice(l,products.find(p=>p.id===l.productId),offers,chosen[l.productId]),offerId:offers.find(o=>o.id===chosen[l.productId]&&o.buyerId===l.buyerId&&o.productId===l.productId&&offerStatus(o)==='ACCEPTED'&&!o.usedBy)?.id}));

// Keep an explicit empty choice distinct from the first-render default.
export function deliveryAddressChoice(addresses, choice=null){return choice===null?(addresses.find(a=>a.isDefault)?.id||''):(addresses.some(a=>a.id===choice)?choice:'');}
export function ownListing(p, actorId){return !!p && p.sellerId===actorId;}
