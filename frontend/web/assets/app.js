import {catalogData} from './catalog-data.js';


import {addressPayload,fullAddress,addressKey,postcodeCities,postcodeNotice,addressChoices,reconcileAddress,noDistrict,postalMismatch,postalTownReference} from './address.js';


import {api, ApiError, sessionToken, saveToken, remembersSession, uploadPhoto} from './api.js';


import {esc as e,money,date,available,offerStatus,states,validRegion,validPhoto,roleData,linePrice,checkoutLines,deliveryAddressChoice,ownListing,invalidSelectedOffer,refundProcessed,salesTotals,moneyCents,centsText,maxPayoutCents,presetPayoutCents} from './model.js';


const root=document.querySelector('#root'), dialog=document.querySelector('#dialog');


const NAV={BUYER:[['products','Shop'],['wishlist','Wishlist'],['cart','Cart'],['offers','Offers'],['orders','Orders'],['reviews','Reviews'],['cases','Cases']],SELLER:[['overview','Overview'],['listings','My listings'],['offers','Incoming offers'],['orders','Orders'],['delivery','Delivery'],['earnings','Sales summary'],['cases','Cases']],ADMIN:[['overview','Overview'],['users','Users'],['listings','Listings'],['categories','Categories'],['orders','Orders & payments'],['delivery','Delivery'],['cases','Reports & disputes'],['settings','Settings']]};


// Classic Buyer order cards, preserving the existing order search and status rules.


let classicOrderTab='all';


function classicListStatus(o){return o.cancelReason==='PAYMENT_TIMEOUT'?'EXPIRED':o.status==='AWAITING_PAYMENT'&&Number(o.payDeadline)>0&&Number(o.payDeadline)<=Date.now()?'EXPIRED':o.status;}


function classicOrderList(){


  const all=[...view().orders].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));


  const tabs=[['all','All',()=>true],['unpaid','To pay',o=>classicListStatus(o)==='AWAITING_PAYMENT'],['progress','In progress',o=>classicListStatus(o)==='PAID'],['done','Finished',o=>['COMPLETED','CANCELLED','EXPIRED'].includes(classicListStatus(o))]];


  const tab=tabs.find(t=>t[0]===classicOrderTab)||tabs[0],q=rowFilter.trim().toLowerCase().replaceAll('_',' ');


  const visible=all.filter(o=>tab[2](o)&&(!q||[o.id,classicListStatus(o),o.tracking,account(o.sellerId)?.name,...o.lines.map(l=>l.title)].some(t=>String(t||'').toLowerCase().replaceAll('_',' ').includes(q))));


  const labels={AWAITING_PAYMENT:'Awaiting payment',PAID:'To ship',COMPLETED:'Completed',CANCELLED:'Cancelled',EXPIRED:'Payment expired',PENDING:'To ship',SHIPPED:'Shipped',IN_TRANSIT:'In transit',DELIVERED:'Delivered'};


  const cards=visible.map(o=>{const st=classicListStatus(o),label=st==='PAID'?(labels[o.tracking]||'Paid'):labels[st]||st;const tone=st==='COMPLETED'?'good':['CANCELLED','EXPIRED'].includes(st)?'bad':st==='PAID'?'classic-progress':'warn';


    const imgs=o.lines.map(l=>`<div class="classic-list-thumb">${photo(product(l.productId))}</div>`).join('');


    const countdown=st==='AWAITING_PAYMENT'?`<p class="classic-list-deadline"><span aria-hidden="true">◷</span> Pay within <span data-classic-list-deadline="${e(o.payDeadline)}">${e(classicListCountdown(o.payDeadline))}</span></p>`:'';


    return card(`<div class="classic-list-heading"><div><strong>${e(account(o.sellerId)?.name||'Seller')}</strong><small>${e(o.id)}${o.createdAt?' · '+e(date(o.createdAt)):''}</small></div><span class="chip ${tone}">${e(label)}</span></div><div class="classic-list-photos">${imgs}</div><p class="classic-list-items">${e(o.lines.map(l=>l.title+' × '+l.qty).join(', '))}</p><p class="classic-list-price">${money(o.total)}</p>${countdown}<div class="classic-list-actions">${st==='AWAITING_PAYMENT'?link('Pay now',path('pay',o.id)):''}${link(['SHIPPED','IN_TRANSIT','DELIVERED'].includes(o.tracking)&&['PAID','COMPLETED'].includes(st)?'Track order':'View details',path('order',o.id),'secondary')}</div>`,'classic-list-card');});


  return `<section class="classic-order-list">${title('My orders')}${card(form('classic-order-search',`<div class="row classic-list-search">${field('Search orders','query',rowFilter,'placeholder="Order ID, item, seller or status" maxlength="120"')}${submit('Search')}${button('Clear','classic-order-clear',{},'ghost')}</div>`),'classic-list-search-card')}<div class="classic-list-tabs" role="group" aria-label="Filter orders">${tabs.map(([id,label,test])=>`<button type="button" data-action="classic-order-tab" data-args="${e(JSON.stringify({tab:id}))}" aria-pressed="${tab[0]===id}" class="${tab[0]===id?'active':'secondary'}">${e(label)} (${all.filter(test).length})</button>`).join('')}</div>${cards.length?`<div class="classic-list-grid">${cards.join('')}</div>`:empty('No orders here')}</section>`;


}


function classicListCountdown(deadline){const seconds=Math.max(0,Math.ceil((Number(deadline)-Date.now())/1000)||0);return `${Math.floor(seconds/60)}m ${seconds%60}s`;}


function updateClassicListClock(){const clocks=document.querySelectorAll('[data-classic-list-deadline]');let expired=false;for(const el of clocks){const deadline=Number(el.dataset.classicListDeadline);el.textContent=classicListCountdown(deadline);if(deadline>0&&deadline<=Date.now())expired=true;}if(expired&&!busy&&!dialog.open)render();}


setInterval(updateClassicListClock,1000);





let registrationDraft=null, registrationStep=1, checkoutAddress=null;


let renderedState='', data=null, loading=!!sessionToken(), error='', busy=false, epoch=0, refreshing=false, authTab='login', selected=new Set(), chosen={}, filters={q:'',category:'',condition:'',min:'',max:'',sort:''}, cartTab='ACTIVE', rowFilter='';


const view=()=>data?roleData(data):{};


// Cart quantity drafts are separate from the number selected for this purchase.


const cartDrafts=new Map(), purchaseQty=new Map(), cartRevisionAliases=new Map();let cartTimer=null,cartFlight=null;


function resetCartEdits(){clearTimeout(cartTimer);cartDrafts.clear();purchaseQty.clear();cartRevisionAliases.clear();}


function hasCartEdits(){return cartDrafts.size>0||!!cartFlight;}





const home=()=>view().role?'/'+view().role.toLowerCase():'/login';


const product=id=>data.products.find(p=>p.id===id);


const account=id=>data.accounts.find(a=>a.id===id);


const path=(page,id='')=>home()+'/'+page+(id?'/'+encodeURIComponent(id):'');


function go(url,replace=false){if(url.split('?')[0]!=='/buyer/checkout')checkoutAddress=null;history[replace?'replaceState':'pushState']({},'',url);rowFilter='';render();if(slRenderedShopKey===null || !slShopScrollMemory.has(slRenderedShopKey))window.scrollTo(0,0);}


const title=(t,sub='')=>`<h1>${e(t)}</h1>${sub?`<p class="muted">${e(sub)}</p>`:''}`;


const card=(s,cls='')=>`<section class="card ${cls}">${s}</section>`;


const link=(label,url,cls='')=>`<a class="btn ${cls}" data-nav href="${e(url)}">${e(label)}</a>`;


const button=(label,action,args={},cls='',disabled=false)=>`<button type="button" class="${cls}" data-action="${e(action)}" data-args="${e(JSON.stringify(args))}" ${disabled?'disabled':''}>${e(label)}</button>`;


const submit=(label)=>`<button type="submit">${e(label)}</button>`;


const form=(name,html,args={})=>`<form data-form="${e(name)}" data-args="${e(JSON.stringify(args))}">${html}</form>`;


const field=(label,name,value='',attrs='')=>{
  const markup=`<label class="field">${e(label)}<input name="${e(name)}" value="${e(value)}" ${attrs}></label>`;
  return slIsAccountPassword(attrs)?slPasswordWrap(markup,label,'normal'):markup;
};

// SL_PASSWORD_VISIBILITY_V1
function slIsAccountPassword(attrs){
  return /\btype\s*=\s*["']password["']/i.test(attrs) && /\bautocomplete\s*=\s*["'](?:current-password|new-password)["']/i.test(attrs);
}
function slPasswordEye(shown){
  const body=!shown?'<path d="m3 3 18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.9 5.3A10.5 10.5 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.7M6 6.5C3.4 8.4 2 12 2 12s4 7 10 7a10 10 0 0 0 4-.8"/>':'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';
  return `<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}
function slPasswordWrap(markup,label,kind){
  const description=label==='Confirm password'?'confirmation password':String(label).toLowerCase();
  return `<div class="sl-password-wrap sl-password-${kind}">${markup}<button type="button" class="sl-password-eye" data-sl-password-eye aria-label="Show ${e(description)}" aria-pressed="false" title="Show password">${slPasswordEye(false)}</button></div>`;
}
function slToggleAccountPassword(b){
  const input=b.closest('.sl-password-wrap')?.querySelector('input');
  if(!input||input.disabled||!['password','text'].includes(input.type))return;
  const shown=input.type==='password';
  // Preserve the same input node, value, name, validity constraints and selection.
  const start=input.selectionStart,end=input.selectionEnd,direction=input.selectionDirection;
  input.type=shown?'text':'password';
  input.setAttribute('autocapitalize','none');
  input.spellcheck=false;
  if(start!==null&&end!==null){try{input.setSelectionRange(start,end,direction||'none');}catch{}}
  b.setAttribute('aria-pressed',String(shown));
  b.title=shown?'Hide password':'Show password';
  b.innerHTML=slPasswordEye(shown);
}
// Keep the keyboard and cursor in the field when its eye is pressed by pointer.
document.addEventListener('pointerdown',ev=>{
  const b=ev.target.closest?.('[data-sl-password-eye]');
  if(b&&b.closest('.sl-password-wrap')?.contains(document.activeElement)&&document.activeElement?.tagName==='INPUT')ev.preventDefault();
});
document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('[data-sl-password-eye]');
  if(!b)return;
  ev.preventDefault();
  slToggleAccountPassword(b);
});



function moneyField(label,name,value='',min=0,max=99999999.99,required=false){


  const id='amount-'+name,initial=value===''?'':Number(value).toFixed(2);


  return `<div class="field"><label for="${id}">${e(label)}</label><div class="money-entry"><button type="button" class="secondary" data-money-step="-1" aria-label="Decrease ${e(label)} by RM 1">−</button><input id="${id}" name="${e(name)}" value="${e(initial)}" type="text" inputmode="decimal" data-money-min="${Math.round(min*100)}" data-money-max="${Math.round(max*100)}" pattern="[0-9]+([.][0-9]{1,2})?" ${required?'required':''}><button type="button" class="secondary" data-money-step="1" aria-label="Increase ${e(label)} by RM 1">+</button></div></div>`;


}


function validateMoneyField(el){


  const cents=moneyCents(el.value),min=Number(el.dataset.moneyMin),max=Number(el.dataset.moneyMax);


  const valid=el.value.trim()===''&&!el.required||cents!==null&&cents>=min&&cents<=max;


  el.setCustomValidity(valid?'':`Enter an amount from ${money(min/100)} to ${money(max/100)} with at most two decimal places.`);return valid;


}


function adjustMoney(el,direction){const min=Number(el.dataset.moneyMin),max=Number(el.dataset.moneyMax),current=moneyCents(el.value)??min;el.value=centsText(Math.min(max,Math.max(min,current+direction*100)));validateMoneyField(el);el.dispatchEvent(new Event('input',{bubbles:true}));}


function onMoneyInput(el){validateMoneyField(el);const f=el.closest('form[data-form="resolve"]');if(f&&el.name==='refund'){f.elements.payoutPreset.value='custom';paintPayout(f);}}


document.addEventListener('click',ev=>{const b=ev.target.closest('[data-money-step]');if(!b||busy)return;adjustMoney(b.closest('.money-entry').querySelector('input'),Number(b.dataset.moneyStep));});


document.addEventListener('keydown',ev=>{if(ev.target.matches('[data-money-min]')&&['ArrowUp','ArrowDown'].includes(ev.key)&&!busy){ev.preventDefault();adjustMoney(ev.target,ev.key==='ArrowUp'?1:-1);}});


document.addEventListener('focusout',ev=>{const el=ev.target;if(el.matches('[data-money-min]')&&validateMoneyField(el)&&el.value.trim()!=='')el.value=centsText(moneyCents(el.value));});


const area=(label,name,value='')=>`<label class="field">${e(label)}<textarea name="${e(name)}" maxlength="120">${e(value)}</textarea></label>`;


const options=(arr,val)=>arr.map(x=>{const [v,l]=Array.isArray(x)?x:[x,x];return `<option value="${e(v)}" ${String(v)===String(val)?'selected':''}>${e(l)}</option>`;}).join('');


const select=(label,name,arr,val='',attrs='')=>`<label class="field">${e(label)}<select name="${e(name)}" ${attrs}>${options(arr,val)}</select></label>`;


const check=(label,name,checked=false)=>`<label class="check"><input type="checkbox" name="${e(name)}" ${checked?'checked':''}>${e(label)}</label>`;


const chip=s=>{const raw=String(s||''),key=raw.toUpperCase(),label=raw.toLowerCase().replaceAll('_',' ').replace(/\b\w/g,x=>x.toUpperCase());const good=['ACTIVE','COMPLETED','ACCEPTED','USED','PAID','DELIVERED','RESOLVED','SUCCESS'].includes(key),bad=['CANCELLED','REJECTED','SUSPENDED','DEACTIVATED','EXPIRED','FAILED'].includes(key),blue=['SHIPPED','IN_TRANSIT'].includes(key),neutral=['WITHDRAWN','DISABLED','SOLD'].includes(key);const color=good?'#248a3d':bad?'#c52b35':blue?'#0066cc':neutral?'#6e6e73':'#956516';const shape=good?'m7 12 3 3 6-6':bad?'m9 9 6 6m0-6-6 6':neutral?'M8 12h8':blue?'M7 12h10m-4-4 4 4-4 4':'M12 7v5l3 2';return `<span class="chip ${good?'good':bad?'bad':'warn'} sl-status" style="--sl-status-color:${color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="${shape}"/></svg>${e(label)}</span>`;};


const empty=t=>card(`<div class="empty"><h2>${e(t)}</h2><p class="muted">There is nothing to display yet.</p></div>`);


const actualPhoto=p=>`<div class="photo">${validPhoto(p?.imageUrl)?`<img src="${e(p.imageUrl)}" alt="${e(p.title||'Actual product photo')}" loading="lazy" referrerpolicy="no-referrer">`:'<span>No actual photo supplied</span>'}</div>`;


// SecondLife silver-first preview v1
// SecondLife silver-first scope: buyer configurator only
function slFinishRank(c){
 const n=String(c).toLowerCase().replace(/[^a-z]/g,'');
 if(n==='silver')return 0;
 if(n.includes('silver'))return 1;
 if(n.includes('white'))return 2;
 if(n==='naturaltitanium'||n==='titaniumnatural')return 3;
 if(n==='starlight')return 4;
 if(n.includes('gray')||n.includes('grey'))return 5;
 if(n.includes('black')||['midnight','graphite','awesomegraphite','awesomecharcoal','nightsky'].includes(n))return 6;
 return 7;
}
function slFinishOrder(values){return [...(values||[])].sort((a,b)=>slFinishRank(a)-slFinishRank(b));}
function slPreferredPhotoEntry(m,allowed=m?.colors){
 const refs=catalogData.images?.[m?.id]?.colors||{};
 return slFinishOrder(allowed||[]).map(c=>[c,refs[c]]).find(([c,r])=>r?.integrity===1&&r.file)||null;
}
function slPreviewAllowed(m,storage){return m?.allowed&&storage?(m.allowed[storage]||[]):m?.colors||[];}

// SL SAMSUNG SERIES PHOTOS

function slSeriesPhoto(models,series){const rows=models.filter(m=>m.series===series);const m=rows.find(x=>catalogData.images?.[x.id]?.series?.file)||rows.find(x=>catalogData.images?.[x.id]?.model?.file)||rows[0];if(!m)return '';if(m.brand!=='Samsung')return systemPhoto(m.id);const ref=catalogData.images?.[m.id]?.series;if(!ref)return systemPhoto(m.id);return `<div class="photo system-photo sl-samsung-standard"><img src="${e('/assets/catalog-images/'+ref.file)}" alt="${e(series)} reference composition" loading="lazy"><small>Series reference image</small></div>`;}

function systemPhoto(modelId,color=''){const m=catalogData.models.find(v=>v.id===modelId);if(!m)return '';const assets=catalogData.images?.[modelId]||{};const exact=assets.colors?.[color],ref=exact||assets.model;const fallback=`<div class="reference-fallback">${catalogArt(m.category)}<span>${e(m.name)}</span></div>`;if(!ref)return fallback;return `<div class="photo system-photo${m.brand==='Samsung'?' sl-samsung-standard':''}"><img src="${e('/assets/catalog-images/'+ref.file)}" alt="${e(m.name)} reference image" loading="lazy"><small>${exact?'Colour reference image':'Model reference image'}</small></div>`;}


const photo=p=>p?.catalog?systemPhoto(p.catalog.model,p.catalog.color):actualPhoto(p);


function photoDetail(p){return photo(p)+(p.catalog&&validPhoto(p.imageUrl)?`<h3 class="actual-photo-heading">Actual product photo</h3>${actualPhoto(p)}`:'');}


const table=(headers,rows)=>rows.length?`<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${e(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty('No records found');


const regionFields=(region='')=>{const parts=(region||'').split(',').map(x=>x.trim()), st=states.find(s=>s.toLowerCase()===parts.at(-1)?.toLowerCase())||'';return field('City / Area','city',st?parts.slice(0,-1).join(', '):region,'required maxlength="100"')+select('State / Federal territory','state',[['','Select state'],...states],st,'required');};


function toast(message,kind=''){const n=document.createElement('div');n.className=kind;n.setAttribute('role',kind==='error'?'alert':'status');n.textContent=message;document.querySelector('#toasts').append(n);setTimeout(()=>n.remove(),5500);}


function setBusy(v){busy=v;document.body.dataset.busy=String(v);}


function logout(){resetCartEdits();seriesSelections.clear();classicOrderTab='all';paymentChoices.clear();paymentAttempts.clear();epoch++;saveToken('');authTab='login';registrationDraft=null;registrationStep=1;slRegAddress=null;slLoginEmail='';slLoginStep=0;data=null;checkoutAddress=null;selected.clear();chosen={};error='';loading=false;dialog.close();go('/login',true);}


async function refresh(show=false){if(!sessionToken()||busy||refreshing||hasCartEdits()||document.querySelector('.final-store-header [aria-expanded="true"]'))return;refreshing=true;const current=epoch;try{const next=await api('/api/state');if(current!==epoch||document.querySelector('.admin-store-header :is([aria-expanded="true"],.store-panel-closing)'))return;const changed=renderedState!==JSON.stringify(next);data=next;loading=false;error='';if(show||changed&&!dialog.open&&!document.querySelector('.confirm-dialog')&&!document.querySelector('form.sl-has-inline-error [data-form-error]:not([hidden])')&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))render();}catch(err){if(current!==epoch)return;if([401,403].includes(err.status)){logout();toast(err.message,'error');}else{loading=false;error=err.message;if(show||!data)render();}}finally{refreshing=false;}}


async function auth(endpoint,payload,remember){const old=sessionToken(), oldRemember=remembersSession();const current=++epoch;try{const reply=await api(endpoint,payload);if(current!==epoch)return;saveToken(reply.token,remember??oldRemember);paymentChoices.clear();paymentAttempts.clear();const next=reply.state??await api('/api/state');if(current!==epoch)return;data=next;resetCartEdits();seriesSelections.clear();checkoutAddress=null;selected.clear();chosen={};dialog.close();error='';go('/'+reply.role.toLowerCase(),true);}catch(err){if(current===epoch)saveToken(old,oldRemember);throw err;}}


async function command(name,payload={}){await flushCartEdits();if(name.startsWith('cart.')&&payload.id&&payload.revision){let rev=payload.revision;const visited=new Set();while(cartRevisionAliases.has(payload.id+':'+rev)&&!visited.has(rev)){visited.add(rev);rev=cartRevisionAliases.get(payload.id+':'+rev);}payload={...payload,revision:rev};}++epoch;const reply=await api('/api/commands/'+name,{data:payload});data=reply.state;return reply.result;}


function closeDialog(){dialog.close();dialog.innerHTML='';}


async function confirmAction(message){


    const prompt=document.createElement('dialog');prompt.className='confirm-dialog'+(document.querySelector('.apple-profile,.apple-personal-page,.seller-full-shell')?' account-dialog':'');prompt.setAttribute('aria-labelledby','confirm-title');


    prompt.innerHTML=`<h2 id="confirm-title">Confirm action</h2><p>${e(message)}</p><form method="dialog" class="dialog-actions"><button value="cancel" class="ghost" autofocus>Cancel</button><button value="confirm" class="danger">Confirm</button></form>`;


    document.body.append(prompt);


    return new Promise(resolve=>{prompt.addEventListener('close',()=>{const accepted=prompt.returnValue==='confirm';prompt.remove();resolve(accepted);},{once:true});prompt.showModal();});


}


/* SL_BAG_OFFER_V1 */
/* SL_WISHLIST_DISCOUNT_V1 */
function slPublicPrice(p){const sale=Number(p.price),original=Number(p.originalPrice);if(Number.isFinite(original)&&original>sale){const saved=Math.round((original-sale)*100)/100,percent=Math.round(saved/original*100);return `<div class="sl-public-price"><del>${money(original)}</del><p class="price sl-refined-product-price">${money(sale)}</p><small class="sl-discount-saving">Save ${money(saved)}${percent>0?' · '+percent+'% off':''}</small></div>`;}return `<p class="price sl-refined-product-price">${money(sale)}</p>`;}
const slWishPending=new Map();
function slWishButton(id,remove=false){const pending=slWishPending.get(id),saved=pending?pending.wanted:data.wishlist.some(w=>w.productId===id);return `<button type="button" class="ghost sl-wish-toggle" data-action="sl-wish-toggle" data-args="${e(JSON.stringify({id}))}" data-sl-wish-id="${e(id)}" data-sl-wish-remove="${remove?'1':'0'}" data-sl-wish-pending="${!!pending}" aria-pressed="${saved}" aria-label="${saved?'Remove from wishlist':'Add to wishlist'}">${remove?'Remove':`${saved?'♥':'♡'} ${saved?'Saved':'Wishlist'}`}</button>`;}
function slWishPaint(id,saved){for(const b of document.querySelectorAll('[data-sl-wish-id]')){if(b.dataset.slWishId!==id)continue;b.setAttribute('aria-pressed',String(saved));b.setAttribute('aria-label',saved?'Remove from wishlist':'Add to wishlist');b.dataset.slWishPending=String(slWishPending.has(id));if(b.dataset.slWishRemove!=='1')b.textContent=`${saved?'♥':'♡'} ${saved?'Saved':'Wishlist'}`;}}
function slWishSet(id){if(!data||view().role!=='BUYER')return;const token=sessionToken(),pending=slWishPending.get(id);if(pending&&pending.token===token){pending.wanted=!pending.wanted;slWishPaint(id,pending.wanted);return;}if(busy)return;const was=data.wishlist.some(w=>w.productId===id),job={wanted:!was,token};slWishPending.set(id,job);slWishPaint(id,job.wanted);void withAction(async()=>{try{let persisted=data.wishlist.some(w=>w.productId===id);while(persisted!==job.wanted){const wanted=job.wanted;++epoch;const reply=await api('/api/commands/wishlist.set',{data:{id,saved:wanted}});if(token!==sessionToken()||!data)return;if(reply.result?.ok!==true||reply.result.saved!==wanted)throw Error('Wishlist could not be saved.');const old=data.wishlist.find(w=>w.productId===id);data.wishlist=data.wishlist.filter(w=>w.productId!==id);if(wanted)data.wishlist.push(old||{userId:view().id,productId:id,note:reply.result.note||''});persisted=wanted;slWishPaint(id,job.wanted);}if(document.querySelector('.sl-library-list .sl-wish-row'))render();}catch(err){if(token===sessionToken()&&data){job.wanted=data.wishlist.some(w=>w.productId===id);slWishPaint(id,job.wanted);}throw err;}}).finally(()=>{if(slWishPending.get(id)===job)slWishPending.delete(id);if(token===sessionToken()&&data)slWishPaint(id,data.wishlist.some(w=>w.productId===id));});}
function slListingPrices(x){const original=moneyCents(x.price);const discounted=String(x.discountedPrice??'').trim();const sale=discounted===''?original:moneyCents(discounted);if(original===null||original<1||sale===null||sale<1||sale>original)throw Error('Enter a positive selling price no higher than the original price.');return {price:sale/100,originalPrice:sale<original?original/100:null};}
function slDiscountFields(p){return moneyField('Original price (RM)','price',p.originalPrice??p.price??'',.01,99999999.99,true)+moneyField('Discounted price (RM, optional)','discountedPrice',Number(p.originalPrice)>Number(p.price)?p.price:'',.01,99999999.99,false)+'<p class="sl-discount-hint">Leave discounted price blank for no discount. Buyers may make a separate offer; you decide whether to accept it.</p>';}

/* SL_OFFER_ONE_CENT_V1 */
/* SL_OFFER_PRICE_CLEANUP_V1 */
function slOfferPriceSummary(p){const sale=Number(p.price),original=Number(p.originalPrice);const discounted=Number.isFinite(original)&&original>sale;return `<div class="sl-offer-price-summary">${discounted?`<div class="sl-offer-original"><span>Original price</span> <del>${money(original)}</del></div>`:''}<small>${discounted?'Discounted price':'Current selling price'}</small><strong>${money(sale)}</strong>${discounted?`<small class="sl-offer-saving">Save ${money(Math.round((original-sale)*100)/100)}</small>`:''}</div>`;}
function slOfferDialog(p,id){const min=.01;const fieldHtml=moneyField('Your offer (RM)','price','',min,p.price,true).replace('inputmode="decimal"','inputmode="decimal" autocomplete="off" placeholder="0.00"');modal('Make an offer',form('offer',`<div class="sl-offer-product"><div class="sl-offer-photo">${photo(p)}</div><div><h3>${e(p.title)}</h3><p class="sl-offer-meta">${e(account(p.sellerId)?.name||'Seller')}</p>${slOfferPriceSummary(p)}</div></div>${fieldHtml}${submit('Send offer')}`,{id}));}
function modal(name,html){dialog.classList.remove('sl-selling-dialog');dialog.classList.add('sl-unified-dialog');const offer=/data-form="offer"/.test(html);dialog.classList.toggle('sl-offer-dialog',offer);const account=!!document.querySelector('.apple-profile,.apple-personal-page,.seller-full-shell')||/data-form="(?:address|start-selling|profile)"/.test(html);dialog.classList.toggle('account-dialog',account);dialog.innerHTML=`<div class="row between${account?' account-dialog-heading':''}"><h2 id="account-dialog-title">${e(name)}</h2><button type="button" data-action="close" aria-label="Close">×</button></div>${html}`;dialog.setAttribute('aria-labelledby','account-dialog-title');dialog.showModal();dialog.scrollTop=0;}


// SecondLife Apple authentication v1


let slLoginEmail='',slLoginStep=0,slRegAddress=null;





// SecondLife auth polish v2


// SecondLife Apple login final v3


function slFloat(name,label,value,attrs){
  const markup=`<label class="sl-float"><input name="${name}" value="${e(value)}" placeholder=" " ${attrs}><span>${label}</span></label>`;
  return slIsAccountPassword(attrs)?slPasswordWrap(markup,label,'float'):markup;
}


// SecondLife remember and footer v1


function slRememberRow(){return `<label class="sl-remember"><input type="checkbox" name="remember" value="1"><span>Remember me</span></label>`;}


function slSiteFooter(){return `<footer class="sl-site-footer"><div class="sl-footer-inner"><p>Great tech. A second life. <button type="button" data-sl-policy="about">Learn more about SecondLife.</button></p><div class="sl-footer-bottom"><span>Copyright © 2026 SecondLife. All rights reserved.</span><nav aria-label="Website information">${[['privacy','Privacy Policy'],['terms','Terms of Use'],['sales','Sales and Refunds'],['legal','Legal'],['sitemap','Site Map']].map(([k,t])=>`<button type="button" data-sl-policy="${k}">${t}</button>`).join('')}</nav><span class="sl-footer-country">Malaysia</span></div></div></footer>`;}


function slSiteMap(){const v=view();if(!v.account)return `<div class="sl-footer-map"><button type="button" data-sl-map-auth="login">Sign In</button><button type="button" data-sl-map-auth="register">Create Your Account</button></div>`;return `<div class="sl-footer-map">${[...(NAV[v.role]||[]),['profile','Profile'],['notification','Notifications']].map(([p,t])=>`<a data-sl-map-link href="${e(path(p))}">${e(t)}</a>`).join('')}</div>`;}


document.addEventListener('click',ev=>{const b=ev.target.closest('[data-sl-map-link],[data-sl-map-auth]');if(!b)return;ev.preventDefault();b.closest('dialog')?.close();if(b.hasAttribute('data-sl-map-auth')){root.querySelector(`.sl-auth-nav [data-args='{"tab":"${b.dataset.slMapAuth}"}']`)?.click();}else go(b.getAttribute('href'));});





function slLoginFields(){return `<div class="sl-login-fields ${slLoginStep?'expanded':''}">${slFloat('email','Email address',slLoginEmail,'required type="email" maxlength="120" autocomplete="username"')}${slLoginStep?slFloat('password','Password','','type="password" required minlength="8" maxlength="12" autocomplete="current-password"'):''}</div>${slAuthError()}${slLoginStep?slRememberRow():`<div class="sl-login-privacy"><svg width="32" height="30" viewBox="0 0 32 30" aria-hidden="true"><circle cx="8" cy="7" r="5" fill="#438feb"/><circle cx="23" cy="7" r="5" fill="#c9e0fb"/><path d="M1 28v-8a7 7 0 0 1 14 0v8" fill="#438feb"/><path d="M17 28v-8a7 7 0 0 1 14 0v8" fill="#c9e0fb"/></svg><p>Your SecondLife Account information is used to sign you in, manage your account and support your buying and selling activities. <button type="button" data-sl-policy="privacy">See how your data is managed…</button></p></div>`}<button class="sl-login-submit" type="submit" ${slLoginStep||!slLoginEmail?'disabled':''}>${slLoginStep?'Sign In':'Continue'}</button>`;}


function slLoginArt(){let dots='';for(let r=0;r<3;r++)for(let i=0;i<36;i++){const a=i*Math.PI/18+r*.13,rad=62+r*10;dots+=`<circle cx="${90+rad*Math.cos(a)}" cy="${90+rad*Math.sin(a)}" r="${2.3+r*.55}" fill="hsl(${150+38*Math.sin(a)},48%,${60+r*4}%)"/>`;}return `<div class="sl-login-art"><svg viewBox="0 0 180 180" aria-hidden="true">${dots}</svg><div class="sl-login-art-logo">${storeLogo()}</div></div>`;}


function slLoginSync(f){const email=f.elements.email,pw=f.elements.password,b=f.querySelector('.sl-login-submit');if(b)b.disabled=!email.value.trim()||!email.validity.valid||(!!pw&&!pw.validity.valid);}


document.addEventListener('input',ev=>{const t=ev.target,f=t.closest?.('form[data-form="login"],form[data-form="sl-login-email"]');if(!f||!f.closest('.sl-auth-shell'))return;if(t.name==='email'){const changed=t.value!==slLoginEmail;slLoginEmail=t.value;if(slLoginStep&&changed){slLoginStep=0;f.querySelector('.sl-remember')?.remove();const pw=f.elements.password;(pw?.closest('.sl-password-wrap')||pw?.closest('.sl-float'))?.remove();f.dataset.form='sl-login-email';const fields=f.querySelector('.sl-login-fields');fields.classList.remove('expanded');const temp=document.createElement('template');temp.innerHTML=slLoginFields();const privacy=temp.content.querySelector('.sl-login-privacy');const b=f.querySelector('.sl-login-submit');if(privacy) b.before(privacy);b.textContent='Continue';}}slLoginSync(f);});


function slConsent(d){return `<div class="sl-consent"><input id="sl-terms" type="checkbox" name="terms" ${d.terms?'checked':''} required><div><label for="sl-terms">I have read and agree to the</label> <button type="button" data-sl-policy="terms">Terms and Conditions</button> and <button type="button" data-sl-policy="privacy">Privacy Policy</button>.</div></div>`;}


const slPolicies={terms:['Terms and Conditions',[['Account responsibilities','Provide accurate account information and use SecondLife responsibly. Your account starts as a buyer; seller access can be enabled from Profile.'],['Product listings','Sellers must describe the condition, quantity and price of items accurately. Misleading listings, counterfeit goods and fraudulent activity are prohibited.'],['Orders and payments','Review the order and delivery information before confirming a purchase. SecondLife is an academic demonstration platform; payment and delivery features may be simulated.'],['Disputes and refunds','Use the Cases feature to report transaction problems. Refunds and case outcomes depend on the platform workflow and applicable requirements.'],['Acceptable use','Do not misuse other accounts, interfere with the system or submit unlawful content.']]],privacy:['Privacy Policy',[['Information used','SecondLife uses account details, delivery addresses, contact information and transaction records provided through its features.'],['Purpose','These details support account access, product listings, orders, delivery, reviews and dispute handling.'],['Sharing','Information needed for transactions and delivery may be visible to relevant users and administrators. Avoid entering sensitive real-world information into this academic demonstration.'],['Account management','You can review or update supported personal details and addresses through Profile.'],['Scope','This notice describes the demonstration platform. It does not promise specific retention periods or security guarantees.']]]};





Object.assign(slPolicies,{


about:['About SecondLife',[['Great tech. A second life.','SecondLife is an academic marketplace demonstration for buying and selling second-hand electronics. A single account supports buying and eligible seller access.']]],


sales:['Sales and Refunds',[['Orders','Check the listing, price, quantity and address before placing an order. Offers and payments are subject to the applicable order status and expiry.'],['Payments and delivery','The application is an academic demonstration and payment and delivery workflows may be simulated.'],['Disputes','Use Cases to report transaction problems. Refunds or compensation are subject to the recorded case resolution and the applicable system workflow.']]],


legal:['Legal',[['Academic project','SecondLife is an academic demonstration, not an Apple service. This notice is informational and is not a substitute for applicable law or a professionally reviewed legal policy.'],['Responsible use','Use only information you are permitted to provide. Do not misuse other accounts, submit fraudulent listings or enter unnecessary sensitive information.']]],


sitemap:['Site Map',[['Navigation','The links below reflect your current workplace and access permissions.']]]


});


document.addEventListener('click',ev=>{const b=ev.target.closest('[data-sl-policy]');if(!b)return;const p=slPolicies[b.dataset.slPolicy];if(!p)return;let dialog=document.createElement('dialog');dialog.className='sl-policy-dialog';dialog.setAttribute('aria-labelledby','sl-policy-title');dialog.innerHTML=`<div class="sl-policy-top"><h2 id="sl-policy-title">${e(p[0])}</h2><button type="button" aria-label="Close">×</button></div><div class="sl-policy-body"><p class="sl-policy-note">SecondLife · Academic demonstration</p>${p[1].map(([h,t])=>`<h3>${e(h)}</h3><p>${e(t)}</p>`).join('')}${b.dataset.slPolicy==='sitemap'?slSiteMap():''}</div>`;document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{dialog.remove();b.focus();},{once:true});dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});dialog.showModal();});


document.addEventListener('change',ev=>{if(ev.target.matches('#sl-terms')){const f=ev.target.closest('form');f.querySelector('button[type=submit]').disabled=!ev.target.checked;}});






// SL_INLINE_FORM_ERRORS_V1
function slClearFormError(f){
  if(!f)return;
  for(const box of f.querySelectorAll('[data-form-error]')){
    box.hidden=true;box.textContent='';
  }
  for(const field of f.querySelectorAll('[data-sl-invalid]')){
    field.removeAttribute('data-sl-invalid');field.removeAttribute('aria-invalid');
    const id=field.dataset.slErrorDescription;
    if(id){const ids=(field.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!==id);if(ids.length)field.setAttribute('aria-describedby',ids.join(' '));else field.removeAttribute('aria-describedby');delete field.dataset.slErrorDescription;}
  }
  f.classList.remove('sl-has-inline-error','sl-login-invalid');
}
let slInlineErrorId=0;
function slShowFormError(f,message,fields=[],scroll=true){
  if(!f?.isConnected)return false;
  slClearFormError(f);
  let box=f.querySelector('[data-form-error]');
  if(!box){
    box=document.createElement('div');box.setAttribute('data-form-error','');
    const submit=[...f.querySelectorAll('button[type="submit"],input[type="submit"]')].find(b=>!b.closest('[hidden]'));
    if(submit)submit.before(box);else f.append(box);
  }
  box.classList.add('sl-inline-form-error');box.setAttribute('role','alert');
  if(!box.id)box.id='sl-inline-error-'+(++slInlineErrorId);
  box.textContent=String(message||'Unable to complete this action. Please try again.');box.hidden=false;
  f.classList.add('sl-has-inline-error');
  for(const name of fields){
    const el=f.elements.namedItem(name);
    if(!el||!el.setAttribute||el.type==='hidden'||el.disabled)continue;
    el.setAttribute('aria-invalid','true');el.setAttribute('data-sl-invalid','');
    const ids=(el.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);
    if(!ids.includes(box.id)){ids.push(box.id);el.setAttribute('aria-describedby',ids.join(' '));el.dataset.slErrorDescription=box.id;}
  }
  if(f.dataset.form==='login'&&fields.includes('password'))f.classList.add('sl-login-invalid');
  if(scroll){const rect=box.getBoundingClientRect();if(rect.bottom>window.innerHeight||rect.top<0)box.scrollIntoView({block:'nearest',behavior:'auto'});}
  return true;
}
function slFormFailureDetails(type,err){
  const status=err instanceof ApiError?err.status:0;
  const raw=String(err?.message||'Operation failed');let message=raw,fields=[];
  if(type==='login'&&status===401){message='Your email address or password is incorrect.';fields=['password'];}
  else if(type==='register'&&/passwords do not match/i.test(raw)){message='Your passwords do not match.';fields=['confirm'];}
  else if(type==='register'&&/supported password characters/i.test(raw)){message='Use 8–12 supported password characters.';fields=['password'];}
  else if(['register','profile'].includes(type)&&/email/i.test(raw)&&/already|in use|taken|registered|exist/i.test(raw)){message='This email address is already in use.';fields=['email'];}
  else if(['address','register-address','start-selling'].includes(type)&&/mobile number|phone number/i.test(raw))fields=['phone'];
  else if(type==='offer'&&/offer|amount|price/i.test(raw))fields=['price'];
  else if(type==='listing'&&/valid stock/i.test(raw))fields=['stock'];
  else if(type==='checkout'&&/choose a delivery address/i.test(raw))fields=['address'];
  else if(type==='resolve'&&/valid payout amount/i.test(raw))fields=['refund'];
  else if(type==='filter'&&/minimum price must not exceed/i.test(raw))fields=['min','max'];
  else if(type==='payment'){
    if(/expiry date/i.test(raw))fields=['slTxCardExpiry'];
    else if(/CVV/i.test(raw))fields=['slTxCardCvv'];
    else if(/cardholder/i.test(raw))fields=['slTxCardName'];
    else if(/card number/i.test(raw))fields=['slTxCardNumber'];
    else if(/mobile number/i.test(raw))fields=['slTxMobile'];
  }
  if(status>=500||/failed to fetch|networkerror|network request failed/i.test(raw))message='Unable to connect. Please try again.';
  return {message,fields,status};
}
function slHandleFormFailure(f,type,err){
  const d=slFormFailureDetails(type,err);
  // Preserve the global expired-session/logout protection for signed-in operations.
  // A rejected guest login is not an expired session.
  if(d.status===401&&!(type==='login'&&!sessionToken()))return false;
  if(!f.isConnected)return false;
  if(type==='login'&&d.status===401){
    const pw=f.elements.namedItem('password');
    // Do not keep a rejected password visible or retain it for another attempt.
    if(pw){pw.value='';pw.type='password';const b=pw.closest('.sl-password-wrap')?.querySelector('[data-sl-password-eye]');if(b){b.setAttribute('aria-pressed','false');b.title='Show password';b.innerHTML=slPasswordEye(false);}}
    slLoginSync(f);pw?.focus({preventScroll:true});
  }
  return slShowFormError(f,d.message,d.fields);
}
// Clear stale inline errors when a user actually edits a value. Native validation
// (including required, pattern, min/max and reportValidity) remains authoritative.
function slOnFormEdit(ev){const el=ev.target;if(!el.matches?.('input,select,textarea'))return;const f=el.closest('form[data-form]');if(f?.classList.contains('sl-has-inline-error'))slClearFormError(f);}
document.addEventListener('input',slOnFormEdit,true);
document.addEventListener('change',slOnFormEdit,true);

function slAuthError(){return '<div class="alert error" data-form-error role="alert" hidden></div>';}


function slAuthSteps(){return `<div class="sl-auth-steps" aria-label="Registration progress">${['Account','Personal details','Address'].map((s,i)=>`<div class="${registrationStep===i+1?'current':registrationStep>i+1?'done':''}"><span>${i+1}</span>${e(s)}</div>`).join('')}</div>`;}


function slAuthBack(label,action){return button(label,action,{},'sl-auth-back');}


function authPage(){const reg=authTab==='register',d=registrationDraft||{};let content='';if(!reg){content=`${slLoginArt()}<h1>SecondLife Account</h1><p class="sl-auth-sub">Sign in to your SecondLife Account</p>${form(slLoginStep===0?'sl-login-email':'login',slLoginFields())}<p class="sl-auth-switch">Don't have an account? ${button('Create your account','auth-tab',{tab:'register'},'sl-auth-back')}</p>`;}else{content=`<h1>${registrationStep===3?'Your address.':'Create your SecondLife Account.'}</h1><p class="sl-auth-sub">${registrationStep===3?'Add your delivery address to complete your account.':'One account for buying and selling.'}</p>${slAuthSteps()}`;if(registrationStep===1)content+=form('register',field('Email address','email',d.email||'','required type="email" maxlength="120" autocomplete="email"')+field('Password','password',d.password||'','type="password" required minlength="8" maxlength="12" autocomplete="new-password"')+field('Confirm password','confirm',d.password||'','type="password" required minlength="8" maxlength="12" autocomplete="new-password"')+'<p class="sl-auth-note">Use 8–12 supported password characters.</p>'+slAuthError()+submit('Continue →'));else if(registrationStep===2)content+=form('sl-register-personal',field('Username','name',d.name||'','required minlength="2" maxlength="120" autocomplete="name"')+slConsent(d)+'<p class="sl-auth-note">Your account starts as a buyer. You can start selling from Profile.</p>'+slAuthError()+`<button type="submit" ${d.terms?'':'disabled'}>Continue →</button>`+slAuthBack('← Back to account','register-back'));else content+=form('register-address','<div class="sl-auth-country"><span>Country / Region</span><strong>Malaysia</strong></div>'+addressFields(slRegAddress||{name:d.name})+slAuthError()+submit('Create account')+'<button type="submit" name="skip" value="1" formnovalidate class="sl-auth-back">Skip for now</button>'+slAuthBack('← Back to personal details','register-back'));content+=`<p class="sl-auth-switch">Already have an account? ${button('Sign in','auth-tab',{tab:'login'},'sl-auth-back')}</p>`;}return `<section class="sl-auth-content ${reg?(registrationStep===3?'sl-auth-address':''):'sl-login-page'}">${content}</section>`;}


function slAuthShell(content){const reg=authTab==='register';return `<div class="sl-auth-shell"><header class="sl-auth-header"><span class="sl-auth-brand">SecondLife Account</span><div class="sl-auth-nav"><button type="button" class="sl-auth-back" data-action="auth-tab" data-args='{"tab":"login"}' ${reg?'':'disabled aria-current="page"'}>Sign In</button><button type="button" class="sl-auth-back" data-action="auth-tab" data-args='{"tab":"register"}' ${reg?'disabled aria-current="page"':''}>Create Your Account</button></div></header><main id="main" tabindex="-1">${content}</main>${slSiteFooter()}</div>`;}


function slSaveAddress(){const f=root.querySelector('form[data-form="register-address"]');if(!f)return;const x=Object.fromEntries(new FormData(f));slRegAddress={name:x.name,phone:x.phone,label:x.label,parts:Object.fromEntries(['state','district','city','postcode','house','building','street','area'].map(k=>[k,x[k]||'']))};}


function slInitAuth(){const f=root.querySelector('form[data-form="register-address"]');if(f)updateAddressFields(f);}





// SecondLife shop scroll restoration v1
const slShopScrollMemory = new Map();
let slRenderedShopKey = null;
function slShopScrollKey(){
  const route=location.pathname.replace(/\/+$/, '');
  if(route!=='/buyer' && route!=='/buyer/products') return null;
  const v=view();
  return v.account && v.role==='BUYER' ? String(v.account.id || v.id || v.account.email || '') : null;
}
function slShopScrollShelves(){
  return [...document.querySelectorAll('.apple-shop .catalog-section .catalog-series-grid')];
}
function render(){
  const before=slShopScrollShelves();
  if(slRenderedShopKey!==null && before.length){
    const previous=slShopScrollMemory.get(slRenderedShopKey);
    const shelves=new Map(previous?.shelves || []);
    for(const shelf of before){const id=shelf.closest('.catalog-section')?.id;if(id)shelves.set(id,shelf.scrollLeft);}
    slShopScrollMemory.set(slRenderedShopKey,{y:window.scrollY,shelves});
  }
  slRenderWithoutScrollRestore();
  const after=slShopScrollShelves();
  slRenderedShopKey=after.length ? slShopScrollKey() : null;
  if(slRenderedShopKey===null)return;
  const saved=slShopScrollMemory.get(slRenderedShopKey);
  if(!saved)return;
  for(const shelf of after){
    const id=shelf.closest('.catalog-section')?.id;
    if(saved.shelves.has(id)){
      shelf.scrollTo({left:saved.shelves.get(id),behavior:'instant'});
      shelf.dispatchEvent(new Event('scroll'));
    }
  }
  window.scrollTo({top:saved.y,left:0,behavior:'instant'});
}

function slRenderWithoutScrollRestore(){root.classList.remove('sl-has-site-footer');if(loading||(!data&&error&&sessionToken())){root.classList.remove('sl-account-loaded');root.innerHTML=accountLoadingScreen(!loading);return;}const wasLoading=!!root.querySelector('.sl-account-loading');root.classList.toggle('sl-account-loaded',wasLoading);const shelfPositions=new Map([...document.querySelectorAll(".catalog-section .catalog-series-grid")].map(s=>[s.closest(".catalog-section").id,s.scrollLeft]));renderedState=JSON.stringify(data);const v=view();let route=location.pathname.split('/').filter(Boolean);if(!loading&&!error&&!v.account&&location.pathname!='/login'){history.replaceState({},'','/login');route=['login'];}if(v.account&&(!route.length||route[0]==='login')){history.replaceState({},'',home());route=[v.role.toLowerCase()];}const page=route[1]||(v.role==='BUYER'?'products':'overview');const signed=!!v.account;if(!signed||v.role!=='BUYER')shopSearchOpen=false;let content='';if(loading)content='<p role="status">Loading your account…</p>';else if(!data&&error)content=card(title('Connection unavailable',error)+button('Retry','refresh'));else if(!signed)content=authPage();else if(v.account.status!=='ACTIVE')content=empty('Account restricted');else if(route[0]!==v.role.toLowerCase())content=card(title('Access denied','This account cannot access the selected workplace.')+link('Return to my workplace',home()));else content=pageContent(page,route[2],route[3]);


root.classList.add('sl-has-site-footer');if(!signed){root.innerHTML=slAuthShell(content);slInitAuth();return;}root.innerHTML=signed&&['SELLER','ADMIN'].includes(v.role)?sellerHeader(v,page)+`<div class="shell seller-overview-shell seller-full-shell${v.admin?' admin-full-shell':''}"><main id="main" tabindex="-1"${page!=='overview'&&page!=='profile'?` class="apple-personal-page seller-activity-page personal-${e(page)}"`: ''}>${content}</main></div>`:signed&&v.role==='BUYER'?buyerHeader(v,page)+`<div class="shell buyer-shell"><main id="main" tabindex="-1"${['wishlist','orders','order','offers','reviews','seller-reviews','cases'].includes(page)?` class="apple-personal-page personal-${page}"`: ''}>${content}</main></div>`:`<header class="${signed&&v.role==='SELLER'&&page==='overview'?'seller-overview-header':signed&&v.role==='BUYER'&&page==='products'?'shop-topbar':''}"><div class="row">${signed?button('☰','menu',{},'ghost mobile-nav'):''}<a class="brand" data-nav href="${home()}"><span class="brand-mark">◇</span>SecondLife</a><span class="workspace-label muted">${signed?e(v.role==='BUYER'?'Buyer Marketplace':v.role[0]+v.role.slice(1).toLowerCase()+' workplace'):'Login page'}</span></div>${signed&&v.role==='BUYER'&&page==='products'?shopHeaderNav():''}${signed?`<div class="row"><div class="account-name"><b>${e(v.account.name)}</b><br><small>${e(v.role)}</small></div>${link('Notifications'+(data.notices.some(n=>!n.read)?' •':''),path('notification'),'ghost text-action')}<details class="account-menu"><summary aria-label="Account options">${e(v.account.name[0]||'U')}</summary><div class="menu-panel"><b>${e(v.account.name)}</b><p class="muted">${e(v.account.email)}</p><hr>${link('Profile',path('profile'),'secondary')}${v.role==='SELLER'||(v.role==='BUYER'&&v.account.sellerEnabled)?button(v.role==='SELLER'?'Switch to Buyer':'Switch to Seller','switch',{mode:v.role==='SELLER'?'BUYER':'SELLER'},'secondary'):''}${button('Sign out','logout',{},'danger')}</div></details></div>`:''}${signed&&v.role==='BUYER'&&page==='products'?shopSearchPanel():''}</header><div class="shell${signed&&v.role==='SELLER'&&page==='overview'?' seller-overview-shell':''}">${signed?`<aside><small>MENU</small><nav aria-label="Workplace navigation">${NAV[v.role].map(([p,l])=>`<a data-nav href="${path(p)}" ${p===page?'aria-current="page"':''}>${e(l)}${p==='cart'&&data.cart.length?' ('+data.cart.length+')':''}</a>`).join('')}</nav></aside>`:''}<main id="main" tabindex="-1">${content}</main></div>`;root.insertAdjacentHTML('beforeend',slSiteFooter());const slWork=root.querySelector('#main');if(slWork&&(v.seller||v.admin||(page==='order'&&slWork.querySelector('.classic-order-page'))||['wishlist','orders','offers','reviews','seller-reviews','cases','profile','notification','notifications'].includes(page)))slWork.classList.add('sl-workspace-unified');observeShopCards();initShopShelves(shelfPositions);}


function pageContent(page,id,extra){const filter=sellerMenuFilter();return (filter?`<div class="row between" style="margin-bottom:12px"><span class="muted">Showing: ${e(filter.replaceAll('_',' '))}</span>${link('Show all →',path(page),'seller-text-link')}</div>`:'')+pageContentUnfiltered(page,id,extra);}


function pageContentUnfiltered(page,id,extra){const v=view();if(page==='profile')return profile();if(['notification','notifications'].includes(page))return notices();if(page==='cases')return cases();if(v.role==='BUYER'){switch(page){case 'products':return catalog();case 'series':return `<div class="sl-market">${seriesPage(id)}</div>`;case 'product':return `<div class="sl-market">${detail(id)}</div>`;case 'seller-reviews':return sellerReviews(id);case 'wishlist':return wishlist();case 'cart':return cart();case 'checkout':return checkout();case 'offer':return detail(extra||id);case 'offers':return offers();case 'orders':return orders();case 'order':return orderDetail(id);case 'pay':return orderDetail(id,true);case 'reviews':return reviews();default:return catalog();}}switch(page){case 'overview':return overview();case 'earnings':return v.seller?salesSummary():empty('Access denied');case 'seller-reviews':return v.seller&&id===v.id?sellerReviews(id):empty('Access denied');case 'listings':return listings();case 'offers':return offers();case 'orders':return orders();case 'delivery':return orders(true);case 'users':return v.admin?users():empty('Access denied');case 'categories':return v.admin?categories():empty('Access denied');case 'settings':return v.admin?settings():empty('Access denied');default:return empty('Page not found');}}


function addressPicker(label,name,value,attrs,hint){return `<div class="address-picker" data-address-picker="${name}"><label class="field">${e(label)}<input name="${name}" value="${e(value)}" ${attrs} autocomplete="off" spellcheck="false" placeholder="Type to search"></label><button type="button" class="secondary address-choose" data-address-choose aria-expanded="false" aria-label="Show ${e(label)} options"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button><small class="address-hint">${e(hint)}</small><div class="address-options" data-address-options hidden></div></div>`;}


function closeAddressPicker(p){p.querySelector('[data-address-options]').hidden=true;p.querySelector('[data-address-choose]').setAttribute('aria-expanded','false');}


function showAddressPicker(p,all=false){const f=p.closest('form'),kind=p.dataset.addressPicker;if(kind==='district'&&noDistrict(f.elements.state.value))return;const x=Object.fromEntries(new FormData(f));for(const other of f.querySelectorAll('[data-address-picker]'))if(other!==p)closeAddressPicker(other);const rows=addressChoices(kind,x.state||'',x.city||'',all?'':x[kind]||'',undefined,undefined,x.district||'');const panel=p.querySelector('[data-address-options]');panel.innerHTML=rows.length?rows.map(r=>`<button type="button" class="address-option" data-address-value="${e(r.value)}" data-address-city="${e(r.city||'')}" data-address-state="${e(r.state||'')}">${e(r.label)}</button>`).join(''):`<p class="muted">${x.state||kind==='postcode'?'No matching suggestions within the selected region. Enter an unlisted address manually, or use Search by postcode only to change region.':'Select a state first.'}</p>`;panel.hidden=false;p.querySelector('[data-address-choose]').setAttribute('aria-expanded','true');}


function updateAddressFields(f,clear=false){const box=f.querySelector('[data-address-fields]');if(!box)return;f.setAttribute('autocomplete','off');if(clear){f.elements.city.value='';f.elements.postcode.value='';f.elements.district.value='';for(const p of box.querySelectorAll('[data-address-picker]'))closeAddressPicker(p);}const districtInput=f.elements.district;const na=noDistrict(f.elements.state.value);districtInput.readOnly=na;if(na)districtInput.value='';districtInput.placeholder=na?'Not applicable':'Type to search';const districtPicker=districtInput.closest('[data-address-picker]');districtPicker.querySelector('[data-address-choose]').disabled=na;districtPicker.querySelector('.address-hint').textContent=na?'This state or federal territory has no district subdivision.':'Town suggestions use available district references; confirm your district.';if(na)closeAddressPicker(districtPicker);const x=Object.fromEntries(new FormData(f));box.querySelector('[data-address-preview]').textContent=fullAddress(x);const notice=box.querySelector('[data-postcode-notice]');notice.textContent=postcodeNotice(x.state||'',x.city||'',x.postcode||'',undefined,x.district||'');notice.hidden=!notice.textContent;const mismatch=postalMismatch(x.state||'',x.city||'',x.postcode||'');const confirm=box.querySelector('[data-unlisted-confirm]');confirm.hidden=!mismatch;confirm.querySelector('input').disabled=!mismatch;if(!mismatch)confirm.querySelector('input').checked=false;const ref=postalTownReference(x.state||'',x.city||'',x.postcode||'');const reference=box.querySelector('[data-postal-reference]');reference.textContent=ref?'Postal town in the reference dataset: '+ref+'. Your selected locality stays '+x.city+'.':'';reference.hidden=!ref;}


function resetUnlistedConfirmation(f){const c=f.querySelector('[name=confirmUnlisted]');if(c)c.checked=false;}


function syncAddressChoice(f,kind,choice=null){const x=Object.fromEntries(new FormData(f));const y=reconcileAddress(x,kind,choice);for(const key of ['state','district','city','postcode'])f.elements[key].value=y[key];}


function chooseAddressValue(p,b){const f=p.closest('form'),kind=p.dataset.addressPicker;resetUnlistedConfirmation(f);f.elements[kind].value=b.dataset.addressValue;syncAddressChoice(f,kind,{city:b.dataset.addressCity,state:b.dataset.addressState});closeAddressPicker(p);f.elements[kind].focus();updateAddressFields(f);}


document.addEventListener('click',ev=>{const reset=ev.target.closest('[data-postcode-reset]');if(reset){const f=reset.closest('form');for(const key of ['state','district','city','postcode'])f.elements[key].value='';resetUnlistedConfirmation(f);updateAddressFields(f);f.elements.postcode.focus();showAddressPicker(f.elements.postcode.closest('[data-address-picker]'));return;}const p=ev.target.closest('[data-address-picker]');if(!p){for(const open of document.querySelectorAll('[data-address-picker]'))closeAddressPicker(open);return;}const b=ev.target.closest('[data-address-value]');if(b){chooseAddressValue(p,b);return;}if(ev.target.closest('[data-address-choose]')){if(p.querySelector('[data-address-options]').hidden)showAddressPicker(p,true);else closeAddressPicker(p);}else if(ev.target===p.querySelector('input'))showAddressPicker(p,true);});


document.addEventListener('keydown',ev=>{const p=ev.target.closest('[data-address-picker]');if(!p)return;if(ev.key==='Escape'&&!p.querySelector('[data-address-options]').hidden){ev.preventDefault();ev.stopPropagation();closeAddressPicker(p);p.querySelector('input').focus();}else if(ev.key==='ArrowDown'&&ev.target===p.querySelector('input')){ev.preventDefault();if(p.querySelector('[data-address-options]').hidden)showAddressPicker(p,true);p.querySelector('[data-address-value]')?.focus();}else if(['ArrowDown','ArrowUp'].includes(ev.key)&&ev.target.matches('[data-address-value]')){ev.preventDefault();const buttons=[...p.querySelectorAll('[data-address-value]')];const index=buttons.indexOf(ev.target)+(ev.key==='ArrowDown'?1:-1);(buttons[index]||p.querySelector('input')).focus();}});


document.addEventListener('mousedown',ev=>{if(ev.target.closest('[data-address-value]'))ev.preventDefault();});


document.addEventListener('focusout',ev=>{const p=ev.target.closest('[data-address-picker]');if(p&&ev.relatedTarget&&!p.contains(ev.relatedTarget))closeAddressPicker(p);});


function slTxAddressPhoneLocal(raw){const s=String(raw||'').trim().replace(/[\s()-]/g,'');return s.startsWith('+60')?s.slice(3):s.startsWith('60')?s.slice(2):s.startsWith('0')?s.slice(1):s;}
function slTxAddressPhoneField(raw){return `<label class="field">Mobile number<span class="sl-tx-phone"><span>+60</span><input name="phone" inputmode="tel" autocomplete="tel-national" required maxlength="10" pattern="1[0-9]{8,9}" value="${e(slTxAddressPhoneLocal(raw))}" placeholder="123456789"></span><small>Enter your number without the leading 0.</small></label>`;}
function slTxAddressPayload(x){const n=slTxAddressPhoneLocal(x.phone);if(!/^1[0-9]{8,9}$/.test(n))throw Error('Enter a valid Malaysian mobile number.');return addressPayload({...x,phone:'+60'+n});}
function addressFields(a={}){const p=a.parts||{};return `<div data-address-fields>${field('Address label','label',a.label||'Home','maxlength="40"')}${field('Contact name','name',a.name||'','required maxlength="120"')}${slTxAddressPhoneField(a.phone)}${select('State / Federal territory','state',[['','Select state'],...states],p.state||'','required')}${addressPicker('District (optional)','district',p.district||'','maxlength="80"','Filters towns with known or suggested district links; optional.')}${addressPicker('City / Town','city',p.city||'','required maxlength="100"','Search towns in the selected district, or type an unlisted town.')}<button type="button" class="secondary" data-postcode-reset>Search by postcode only (clear region)</button>${addressPicker('Postcode','postcode',p.postcode||'','required inputmode="numeric" pattern="[0-9]{5}" maxlength="5"','Only searches within your selected town and district.')}<p class="muted" data-postal-reference hidden></p><label class="check" data-unlisted-confirm hidden><input type="checkbox" name="confirmUnlisted" disabled> I have checked this unlisted town/postcode combination and confirm that it is my actual address.</label><p class="address-warning" data-postcode-notice role="status" hidden></p>${field('House / Unit / Lot','house',p.house||'','maxlength="60"')}${field('Building (optional)','building',p.building||'','maxlength="100"')}${field('Street / Road','street',p.street||'','maxlength="120"')}${field('Taman / Kampung (optional)','area',p.area||'','maxlength="100"')}<p class="muted">Malaysia · District suggestions are incomplete and may not cover every delivery address. Confirm the district or enter it manually.</p><p class="muted">Full address preview:</p><p data-address-preview>${e(a.fullAddress||'')}</p>${a.fullAddress&&!a.parts?'<p class="muted">Existing address: '+e(a.fullAddress)+'. Re-enter its details to upgrade it.</p>':''}</div>`;}


/* SL_WORKSPACE_UNIFIED_V1 */
function sellingForm(){
 const eligible=data.addresses.filter(a=>a.parts), preferred=eligible.find(a=>a.isDefaultDispatch)||eligible.find(a=>a.isDefault)||eligible[0];
 const options=eligible.map(a=>`<label class="sl-selling-choice"><input type="radio" name="addressId" value="${e(a.id)}" ${a.id===preferred?.id?'checked':''}><span><strong>${e(a.label||'Saved address')}</strong><small>${e(a.fullAddress)}</small></span></label>`).join('');
 const html=`<nav class="sl-auth-steps sl-selling-progress" aria-label="Seller setup progress">${['Address','Details','Review'].map((s,i)=>`<div data-sl-selling-progress="${i+1}"><span>${i+1}</span>${s}</div>`).join('')}</nav>
 <section data-sl-selling-step="1"><h3>Where will you ship from?</h3><p class="muted">Use a saved address or add a new dispatch address.</p><div class="sl-selling-options">${options}<label class="sl-selling-choice"><input type="radio" name="addressId" value="" ${preferred?'':'checked'}><span><strong>Add a new dispatch address</strong><small>Enter a different shipping location.</small></span></label></div><p class="sl-selling-note">Only your city and state are visible to buyers. Unstructured saved addresses must be updated in Profile before reuse.</p></section>
 <section data-sl-selling-step="2" hidden><h3>Your dispatch details.</h3><div data-sl-selling-saved hidden></div><fieldset data-new-dispatch hidden disabled style="border:0;padding:0;margin:0;min-width:0"><div class="sl-auth-country"><span>Country / Region</span><strong>Malaysia</strong></div>${addressFields({name:view().account.name,label:'Company'})}</fieldset></section>
 <section data-sl-selling-step="3" hidden><h3>Review your seller setup.</h3><div data-sl-selling-review></div><p class="sl-selling-note">Your buyer account, orders and saved delivery addresses will remain available. Only your city and state will be public.</p></section><div class="alert error" role="alert" data-form-error hidden></div><div class="sl-selling-actions"><button type="button" class="ghost" data-sl-selling-back hidden>Back</button><button type="button" data-sl-selling-next>Continue</button><button type="submit" hidden>Activate seller account</button></div>`;
 modal('Start selling.',form('start-selling',html));const f=dialog.querySelector('form[data-form="start-selling"]');dialog.classList.add('sl-selling-dialog');slSellingStep(f,1);
}
function slSellingId(f){return f.querySelector('input[name="addressId"]:checked')?.value||'';}
function slSellingRecord(f){const id=slSellingId(f);if(id){const a=data.addresses.find(a=>a.id===id&&a.parts);if(!a)throw Error('Choose a valid saved address.');return {name:a.name,phone:a.phone,label:a.label,address:a.fullAddress,region:[a.parts.city,a.parts.state].filter(Boolean).join(', ')};}const x=Object.fromEntries(new FormData(f));const a=slTxAddressPayload(x);return {name:a.name,phone:a.phone,label:a.label,address:fullAddress(x),region:[a.parts.city,a.parts.state].filter(Boolean).join(', ')};}
function slSellingSummary(a){return `<dl class="sl-selling-summary"><dt>Address label</dt><dd>${e(a.label||'Dispatch')}</dd><dt>Contact name</dt><dd>${e(a.name)}</dd><dt>Mobile number</dt><dd>${e(a.phone)}</dd><dt>Dispatch address</dt><dd>${e(a.address)}</dd><dt>Public location</dt><dd>${e(a.region)}</dd></dl>`;}
function slSellingStep(f,step){
 const id=slSellingId(f),fs=f.querySelector('[data-new-dispatch]');f.dataset.slSellingStep=String(step);
 for(const section of f.querySelectorAll('[data-sl-selling-step]'))section.hidden=Number(section.dataset.slSellingStep)!==step;
 fs.hidden=!!id;fs.disabled=!!id||step===1;
 const saved=f.querySelector('[data-sl-selling-saved]');saved.hidden=!id;if(id&&step===2)saved.innerHTML=slSellingSummary(slSellingRecord(f));
 if(!id&&step===2)updateAddressFields(f);
 for(const el of f.querySelectorAll('[data-sl-selling-progress]')){const n=Number(el.dataset.slSellingProgress);el.classList.toggle('current',n===step);el.classList.toggle('done',n<step);if(n===step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');}
 f.querySelector('[data-sl-selling-back]').hidden=step===1;f.querySelector('[data-sl-selling-next]').hidden=step===3;f.querySelector('button[type=submit]').hidden=step!==3;
 const error=f.querySelector('[data-form-error]');error.hidden=true;error.textContent='';dialog.scrollTop=0;
}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-sl-selling-next],[data-sl-selling-back]');if(!b||busy)return;const f=b.closest('form[data-form="start-selling"]');if(!f)return;const step=Number(f.dataset.slSellingStep);try{if(b.hasAttribute('data-sl-selling-back')){slSellingStep(f,Math.max(1,step-1));return;}if(step===1){slSellingStep(f,2);return;}if(step===2){if(!f.reportValidity())return;const a=slSellingRecord(f);f.querySelector('[data-sl-selling-review]').innerHTML=slSellingSummary(a);slSellingStep(f,3);}}catch(err){slShowFormError(f,err.message,slFormFailureDetails('start-selling',err).fields);}});
// Enter on an earlier step must never submit the account activation.
document.addEventListener('submit',ev=>{const f=ev.target;if(!f.matches('form[data-form="start-selling"][data-sl-selling-step]')||f.dataset.slSellingStep==='3')return;ev.preventDefault();ev.stopImmediatePropagation();f.querySelector('[data-sl-selling-next]').click();},true);


let profileSection='personal',profileOwner='';


const profileTabs=[['personal','Personal information'],['addresses','Addresses'],['seller','Seller workplace'],['account','Account management']];


function profile(){const {account:a,role}=view(),member=role!=='ADMIN';const owner=a.id+'|'+role;if(profileOwner!==owner){profileOwner=owner;profileSection='personal';}const tabs=profileTabs.filter(([id])=>member||['personal','account'].includes(id));if(!tabs.some(([id])=>id===profileSection))profileSection='personal';let content='';


if(profileSection==='personal')content=`<p class="profile-description">Manage your name and email address.</p><div class="profile-card"><div class="profile-detail"><div><small>Name</small><h3>${e(a.name)}</h3></div><span aria-hidden="true">${storeIcon('user')}</span></div><div class="profile-detail"><div><small>Email address</small><h3>${e(a.email)}</h3></div></div><button type="button" class="profile-link" data-profile-edit>Edit personal information</button></div>`;


if(profileSection==='addresses')content=`<p class="profile-description">Manage your shipping and dispatch addresses.</p><div class="profile-addresses">${data.addresses.map(a2=>card(`<div class="row between"><b>${e(a2.label)}</b><span>${a2.isDefault?chip('Default shipping'):''} ${a2.isDefaultDispatch?chip('Default dispatch'):''}</span></div><p>${e(a2.name)} · ${e(a2.phone)}<br>${e(a2.fullAddress)}</p><div class="row">${button('Edit','address-form',{id:a2.id},'secondary')}${!a2.isDefault?button('Set as shipping','command',{name:'address.default',data:{id:a2.id}},'secondary'):''}${a.sellerEnabled&&!a2.isDefaultDispatch?button('Set as dispatch','command',{name:'address.dispatch',data:{id:a2.id}},'secondary'):''}${button('Remove','confirm-command',{name:'address.delete',data:{id:a2.id},message:'Remove this address?'},'danger',a2.isDefaultDispatch)}</div>`)).join('')+(data.addresses.length?'':'<p class="muted">No saved addresses yet.</p>')}</div>${button('Add address','address-form',{},'profile-link')}<p class="profile-description">Your addresses are private. Only the dispatch city and state are public.</p>`;


if(profileSection==='seller')content=`<p class="profile-description">Manage your seller account and business activity.</p><div class="profile-card"><h3>${a.sellerEnabled?'Your seller account':'Start selling'}</h3><p class="profile-description">${a.sellerEnabled?'Public seller location: '+e(a.region||'Not set'):'Use your existing account to sell.'}</p>${a.sellerEnabled?button(role==='SELLER'?'Switch to Buyer':'Switch to Seller','switch',{mode:role==='SELLER'?'BUYER':'SELLER'},'profile-link'):button('Start Selling','start-selling',{},'profile-link')}</div>`;


if(profileSection==='account')content=`<p class="profile-description">Manage your SecondLife account.</p><div class="profile-card"><h3>Deactivate account</h3><p class="profile-description">An administrator can restore your account.</p>${button('Deactivate my account','confirm-command',{name:'deactivate',data:{},message:'Deactivate your account?'},'profile-link danger',data.orders.some(o=>['AWAITING_PAYMENT','PAID'].includes(o.status)))}</div>`;


return `<div class="apple-profile"><div class="profile-layout"><div class="profile-sidebar"><div class="profile-avatar" aria-hidden="true">${e((a.name||'U')[0].toUpperCase())}</div><h1>${e(a.name)}</h1><p class="profile-email">${e(a.email)}</p><p class="profile-role">${e(role[0]+role.slice(1).toLowerCase())} account</p><nav aria-label="Account sections">${tabs.map(([id,label])=>`<button type="button" data-profile-section="${id}" ${id===profileSection?'aria-current="true"':''}>${label}</button>`).join('')}</nav></div><section class="profile-content"><h2>${tabs.find(([id])=>id===profileSection)[1]}</h2>${content}</section></div></div>`;}


document.addEventListener('click',ev=>{const b=ev.target.closest('[data-profile-section],[data-profile-edit]');if(!b||!b.closest('.apple-profile'))return;if(b.hasAttribute('data-profile-section')){profileSection=b.dataset.profileSection;render();document.querySelector('[data-profile-section="'+profileSection+'"]')?.focus({preventScroll:true});return;}const a=view().account;modal('Edit personal information',form('profile',field('Username','name',a.name,'required minlength="2" maxlength="120"')+field('Email','email',a.email,'type="email" required maxlength="120"')+submit('Save changes')));});


function notices(){const all=[...data.notices].sort((a,b)=>Number(a.read)-Number(b.read)||b.at-a.at);return `<section class="sl-library-list"><header class="sl-library-head"><div><h1>Notifications.</h1><p>Stay up to date with your SecondLife activity.</p></div>${all.some(n=>!n.read)?button('Mark all as read','command',{name:'notice.all',data:{}},'ghost'):''}</header>${all.length?all.map(n=>`<article class="sl-notice-row" data-unread="${!n.read}"><span class="sl-notice-marker" aria-hidden="true"></span><div><div class="row between"><h2>${e(n.title)}${!n.read?' <span class="sl-notice-unread-label">· Unread</span>':''}</h2><small>${e(date(n.at))}</small></div><p>${e(n.body)}</p>${!n.read?button('Mark as read','command',{name:'notice.read',data:{id:n.id}},'ghost'):''}</div></article>`).join(''):empty('No notifications yet')}</section>`;}


function sellerRating(a){const count=Number(a?.reviewCount)||0;if(!count)return '<span class="muted">No reviews yet</span>';const rating=Math.max(0,Math.min(5,Number(a?.rating)||0));return `<span class="rating"><span class="rating-stars" aria-hidden="true">${'★'.repeat(Math.round(rating))}${'☆'.repeat(5-Math.round(rating))}</span> <b>${e(rating.toFixed(2).replace(/0+$/,'').replace(/\.$/,''))} / 5</b> <span class="muted">(${count} ${count===1?'review':'reviews'})</span></span>`;}


function contactBlock(label,record,legacy=''){if(!record?.fullAddress)return `<section class="contact-block"><h3>${e(label)}</h3><p class="muted">${legacy?e(legacy):'Not recorded for this order.'}</p></section>`;return `<section class="contact-block"><h3>${e(label)}</h3><dl><dt>Contact name</dt><dd>${e(record.name||'Not recorded')}</dd><dt>Contact number</dt><dd>${e(record.phone||'Not recorded')}</dd><dt>Address</dt><dd>${e(record.fullAddress)}</dd></dl></section>`;}


function listingCard(p){const a=account(p.sellerId);return `<article class="card product"><a data-nav href="${path('product',p.id)}" aria-label="View ${e(p.title)}">${photo(p)}</a><div class="product-info"><a data-nav href="${path('product',p.id)}"><h3>${e(p.title)}</h3></a><div class="price">${money(p.price)}</div><small>${e(a?.name||'Seller')} · ${e(a?.region||'')}</small><p>${e(p.condition)} ${ownListing(p,view().id)?chip('Your listing'):''} ${available(p)<=0?chip(p.stock===0?'SOLD':'Unavailable'):''}</p>${slWishButton(p.id)}</div></article>`;}


const categorySlug=name=>'category-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-');


const seriesKey=(category,series)=>category+'|'+series;


let seriesSelections=new Map();


const catalogIcons={'Smartphones':'phone','Tablets':'tablet','Laptops':'laptop','Desktop Computers':'desktop','Smartwatches':'watch','Audio & Headphones':'audio','Monitors':'monitor','Accessories':'accessory'};


const iconPaths={phone:'<rect x="26" y="8" width="28" height="56" rx="6"/><path d="M36 13h8M35 58h10"/>',tablet:'<rect x="13" y="10" width="54" height="52" rx="5"/><path d="M36 57h8"/>',laptop:'<rect x="15" y="10" width="50" height="39" rx="3"/><path d="M15 49 6 61h68L65 49M32 55h16"/>',desktop:'<rect x="9" y="13" width="62" height="43" rx="4"/><path d="M30 56v6h20v-6M25 65h30"/>',monitor:'<rect x="8" y="12" width="64" height="42" rx="3"/><path d="M40 54v10M26 64h28"/>',watch:'<rect x="24" y="20" width="32" height="32" rx="9"/><path d="M31 20V6h18v14M31 52v14h18V52M56 30h5"/>',audio:'<path d="M15 38v-6a25 25 0 0 1 50 0v6M15 34h11v25H15zM54 34h11v25H54z"/>',accessory:'<path d="m16 53 38-38 10 10-38 38-12 2zM47 22l10 10"/>'};


function catalogArt(category,listing){if(listing&&validPhoto(listing.imageUrl))return photo(listing);return `<div class="catalog-art" aria-label="Illustrative device icon"><svg viewBox="0 0 80 72" role="img" aria-label="${e(category)} illustration" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${iconPaths[catalogIcons[category]]||iconPaths.accessory}</svg><small>Device illustration</small></div>`;}


const catalogConditions=catalogData.conditions;


const COURIERS=['J&T Express','Pos Laju','DHL Express','DHL eCommerce','Ninja Van','GDEX','City-Link Express','Skynet','SPX Express','ABX Express (KEX)','FedEx','UPS','Lalamove'];


const malaysiaDate=value=>value?new Intl.DateTimeFormat('en-MY',{timeZone:'Asia/Kuala_Lumpur',dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'—';


function normalizedCondition(value){return value==='Like new'?'Like New':value;}


function matchCatalogFilter(p,f){return (!f.q||[p.title,p.category,p.desc,account(p.sellerId)?.name].some(x=>String(x||'').toLowerCase().includes(f.q.trim().toLowerCase())))&&(!f.condition||normalizedCondition(p.condition)===f.condition)&&(!f.min||p.price>=Number(f.min))&&(!f.max||p.price<=Number(f.max));}


function sortCatalog(items,sort){return [...items].sort((a,b)=>sort==='hi'?b.price-a.price:sort==='rating'?(account(b.sellerId)?.rating||0)-(account(a.sellerId)?.rating||0)||a.price-b.price:sort==='battery'?(b.batteryHealth??-1)-(a.batteryHealth??-1)||a.price-b.price:a.price-b.price);}


// Recent searches are private to this browser and account.


const recentSearchMemory=new Map();


function recentSearchKey(){const account=view().account;return 'secondlife.recent-searches.'+String(account?.id||account?.email||'guest');}


function recentSearches(){const key=recentSearchKey();try{const raw=localStorage.getItem(key);if(raw!==null){const list=JSON.parse(raw);if(Array.isArray(list))return list.filter(x=>typeof x==='string'&&x.trim()).slice(0,5);}}catch{}return recentSearchMemory.get(key)||[];}


function saveRecentSearches(list){const key=recentSearchKey();recentSearchMemory.set(key,list);try{localStorage.setItem(key,JSON.stringify(list));}catch{}}


function rememberSearch(q){q=String(q||'').trim().slice(0,120);if(q)saveRecentSearches([q,...recentSearches().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,5));}


function recentSearchMarkup(){const list=recentSearches();return list.length?`<div class="search-history-title"><span>Recent searches</span><button type="button" data-clear-search-history>Clear history</button></div><div class="search-history-list">${list.map((q,i)=>`<div class="search-history-item"><button type="button" data-recent-search="${i}">${e(q)}</button><button type="button" data-remove-search="${i}" aria-label="Remove ${e(q)}">×</button></div>`).join('')}</div>`:'';}


function filterFields(f){return `<div class="minimal-search"><div class="minimal-search-main">${storeIcon('search')}<input name="q" aria-label="Search SecondLife" placeholder="Search SecondLife" maxlength="120" autocomplete="off" value="${e(f.q||'')}"><button type="button" class="shop-search-close" data-shop-search-close aria-label="Close search">×</button></div><div class="minimal-search-filters">${select('Condition','condition',[['','All conditions'],...catalogConditions],f.condition)}<div class="minimal-price"><span>Price range (RM)</span><div><input name="min" aria-label="Minimum price (RM)" inputmode="decimal" pattern="[0-9]+([.][0-9]{1,2})?" placeholder="Min" value="${e(f.min||'')}"><span>–</span><input name="max" aria-label="Maximum price (RM)" inputmode="decimal" pattern="[0-9]+([.][0-9]{1,2})?" placeholder="Max" value="${e(f.max||'')}"></div></div>${select('Sort by','sort',[['lo','Lowest price'],['hi','Highest price'],['rating','Seller rating'],['battery','Battery health']],f.sort||'lo')}<div class="minimal-search-actions"><button type="button" data-reset-search>Reset filters</button><button type="submit">Show results <span aria-hidden="true">→</span></button></div></div><div data-search-history>${recentSearchMarkup()}</div></div>`;}


// Keep the active form intact while editing or removing a history entry.


document.addEventListener('click',ev=>{const b=ev.target.closest('[data-recent-search],[data-remove-search],[data-clear-search-history],[data-reset-search]');if(!b)return;const f=b.closest('form[data-form="filter"]');if(!f)return;if(b.hasAttribute('data-recent-search')){const q=recentSearches()[Number(b.dataset.recentSearch)];if(q!==undefined){f.elements.q.value=q;f.requestSubmit();}return;}if(b.hasAttribute('data-reset-search')){for(const n of ['q','condition','min','max'])f.elements[n].value='';f.elements.sort.value='lo';f.elements.q.focus();return;}if(b.hasAttribute('data-clear-search-history'))saveRecentSearches([]);else saveRecentSearches(recentSearches().filter((_,i)=>i!==Number(b.dataset.removeSearch)));f.querySelector('[data-search-history]').innerHTML=recentSearchMarkup();f.elements.q.focus();});


// Catalogue navigation uses the existing reference image library.


const categoryCoverIds={'Smartphones':['iphone-17-pro','iphone-16-pro-max'],'Tablets':['ipad-pro-m4-11','ipad-air-m2-11'],'Laptops':['mba-m3-13','mbp-m4pro-16'],'Desktop Computers':['imac-m4','mac-mini-m4'],'Smartwatches':['watch-s10-42','watch-ultra2'],'Audio & Headphones':['airpods-pro2-usbc','homepod-2'],'Monitors':['studio-display-2022','pro-display-xdr'],'Accessories':['magic-mouse-usbc','magic-keyboard-usbc','pencil-pro']};


function categoryCover(category){const ids=[...(categoryCoverIds[category]||[]),...catalogData.models.filter(m=>m.category===category).map(m=>m.id)];const id=ids.find(id=>catalogData.images?.[id]?.model?.file);return id?systemPhoto(id):catalogArt(category);}


// Animate only newly visible cards; never hide content if motion is unsupported.


let shopRevealObserver=null;const revealedShopCards=new Set();


function observeShopCards(){shopRevealObserver?.disconnect();if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;shopRevealObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;const el=entry.target,key=el.getAttribute('href');if(!revealedShopCards.has(key)){revealedShopCards.add(key);el.classList.add('shop-reveal');}shopRevealObserver.unobserve(el);}}, {threshold:0.15});document.querySelectorAll('.apple-shop .catalog-series-card').forEach(el=>{if(!revealedShopCards.has(el.getAttribute('href')))shopRevealObserver.observe(el);});}


// Single-row product shelves and compact storefront navigation.


let shopSearchOpen=false;





const storeTaglines={'Smartphones':'Find your next favourite.','Tablets':'More possibilities.','Laptops':'Power your ideas.','Desktop Computers':'Made for more.','Smartwatches':'Every second counts.','Audio & Headphones':'Sound like never before.','Monitors':'See things differently.','Accessories':'Complete your experience.'};


function storeLogo(){return `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M34 15H19a8 8 0 0 0 0 16h5M28 9l6 6-6 6M14 33h15a8 8 0 0 0 0-16h-5M20 27l-6 6 6 6"/></svg>`;}


function storeIcon(kind){const icons={search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',cart:'<rect x="5" y="7" width="14" height="14" rx="2"/><path d="M9 8V5a3 3 0 0 1 6 0v3"/>',bell:'<path d="M18 9a6 6 0 0 0-12 0c0 5-2 6-2 8h16c0-2-2-3-2-8M10 21h4"/>',user:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="3"/><path d="M6 18a6 6 0 0 1 12 0"/>'};return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[kind]}</svg>`;}


function buyerHeader(v,page){return `<header class="shop-topbar final-store-header"><div class="store-nav-inner"><a class="store-symbol" data-nav data-store-home href="${path('products')}" aria-label="SecondLife Shop">${storeLogo()}</a><nav class="store-categories" aria-label="Shop categories"><a class="store-home-link" data-nav data-store-home href="${path('products')}">Store</a>${catalogData.categories.map(c=>`<button type="button" data-mega-category="${e(c)}" aria-expanded="false" aria-controls="store-mega">${e(c)}</button>`).join('')}</nav><button type="button" class="store-icon" data-shop-search aria-label="Search and filters" aria-controls="shop-search-panel" aria-expanded="${shopSearchOpen}">${storeIcon('search')}</button><a class="store-icon" data-nav data-store-personal="cart" aria-controls="store-cart" aria-expanded="false" href="${path('cart')}" aria-label="Cart (${data.cart.length})">${storeIcon('cart')}${data.cart.length?`<span class="store-count">${data.cart.length}</span>`:''}</a><button type="button" class="store-icon" data-store-personal="notices" aria-controls="store-notices" aria-expanded="false" aria-label="Notifications${data.notices.some(n=>!n.read)?', unread':''}">${storeIcon('bell')}${data.notices.some(n=>!n.read)?'<i class="store-dot"></i>':''}</button><button type="button" class="store-icon" data-store-personal="account" aria-controls="store-account" aria-expanded="false" aria-label="Account options">${storeIcon('user')}</button></div><div id="store-mega" class="store-mega" hidden></div>${shopSearchPanel()}${storePersonalPanels(v)}${storeCartPanel()}</header>`;}


// Seller workplace shares the storefront navigation and personal panel behavior.


function sellerHeader(v,page){return `<header class="shop-topbar final-store-header seller-store-header${v.admin?' admin-store-header':''}"><div class="store-nav-inner"><a class="store-symbol" data-nav href="${path('overview')}" aria-label="SecondLife ${v.admin?'admin':'seller'} overview">${storeLogo()}</a><nav class="store-categories seller-top-links" aria-label="${v.admin?'Admin':'Seller'} workplace navigation">${NAV[v.role].map(([p,l])=>`<button type="button" class="store-home-link" data-seller-mega="${e(p)}" aria-controls="store-mega" aria-expanded="false" ${p===page?'aria-current="page"':''}>${e(l)}</button>`).join('')}</nav><button type="button" class="store-icon" data-store-personal="notices" aria-controls="store-notices" aria-expanded="false" aria-label="Notifications${data.notices.some(n=>!n.read)?', unread':''}">${storeIcon('bell')}${data.notices.some(n=>!n.read)?'<i class="store-dot"></i>':''}</button><button type="button" class="store-icon" data-store-personal="account" aria-controls="store-account" aria-expanded="false" aria-label="Account options">${storeIcon('user')}</button></div><section id="store-mega" class="store-mega" aria-label="${v.admin?'Admin':'Seller'} navigation options" hidden></section>${storePersonalPanels(v)}</header>`;}


// Buyer account and notifications share the storefront panel animation.


function storePersonalPanels(v){


 const nav=(label,page)=>link(label,path(page),'store-personal-link');


 const recent=[...data.notices].sort((a,b)=>Number(a.read)-Number(b.read)||b.at-a.at);


 return `<section id="store-account" class="store-mega store-personal-panel" aria-label="My account" hidden><div class="store-mega-inner store-account-inner"><div><small>My account</small><h2>${e(v.account.name)}</h2><p class="muted">Current role: ${e(v.role)}</p>${nav('Profile','profile')}${v.role==='SELLER'?button('Switch to Buyer','switch',{mode:'BUYER'},'store-personal-link'):!v.admin&&v.account.sellerEnabled?button('Switch to Seller','switch',{mode:'SELLER'},'store-personal-link'):''}</div><div><small>${v.admin?'Administration':v.role==='SELLER'?'Business':'Shopping'}</small>${v.admin?nav('Users','users')+nav('Listings','listings')+nav('Settings','settings'):v.role==='SELLER'?nav('My listings','listings')+nav('Orders','orders')+nav('Incoming offers','offers'):nav('Wishlist','wishlist')+nav('Orders','orders')+nav('Offers','offers')}</div><div><small>Manage account</small>${v.role==='SELLER'?link('Received reviews',path('seller-reviews',v.id),'store-personal-link'):v.admin?nav('Reports & disputes','cases'):nav('Reviews','reviews')}${v.admin?'':nav('Cases','cases')}${button('Sign out','logout',{},'store-personal-link store-signout')}</div></div></section><section id="store-notices" class="store-mega store-personal-panel" aria-label="Notifications" hidden><div class="store-mega-inner store-notices-inner"><div><small>Your updates</small><h2>Notifications</h2><p class="muted">${data.notices.filter(n=>!n.read).length} unread</p>${data.notices.some(n=>!n.read)?button('Mark all as read','command',{name:'notice.all',data:{}},'store-personal-link'):''}</div><div class="store-notice-list" tabindex="0" aria-label="All notifications, scroll for more">${recent.length?recent.map(n=>`<article class="store-notice-preview"><strong>${n.read?'':'<span class="store-notice-unread" aria-label="Unread"></span>'}${e(n.title)}</strong><span>${e(n.body)}</span><small>${e(date(n.at))}</small>${!n.read?button('Mark as read','command',{name:'notice.read',data:{id:n.id}},'store-notice-read'): ''}</article>`).join(''):'<p>No notifications yet.</p>'}</div></div></section>`;


}


function closePersonalPanels(except=''){


 for(const kind of ['account','notices','cart'])if(kind!==except){animateStorePanel(document.getElementById('store-'+kind),false);document.querySelector('[data-store-personal="'+kind+'"]')?.setAttribute('aria-expanded','false');}


}


function storeCartPanel(){const lines=cartLines();return `<section id="store-cart" class="store-mega store-personal-panel" aria-label="Shopping cart" hidden><div class="store-mega-inner store-notices-inner"><div><small>Your shopping</small><h2>Shopping cart</h2><p>${lines.length} product listings</p>${link('Open cart',path('cart'),'store-personal-link')}</div><div class="store-notice-list" tabindex="0">${lines.map(l=>{const p=product(l.productId);return `<a class="store-notice-preview" data-nav href="${path('cart')}"><strong>${e(p?.title||'Product')}</strong><span>Quantity: ${cartQty(l)} · ${money(p?.price||0)}</span></a>`;}).join('')||'<p>Your cart is empty.</p>'}</div></div></section>`;}


function togglePersonalPanel(kind,force){


 const panel=document.getElementById('store-'+kind),toggle=document.querySelector('[data-store-personal="'+kind+'"]');if(!panel||!toggle)return;


 const open=force??(toggle.getAttribute('aria-expanded')!=='true');clearTimeout(megaCloseTimer);closeStoreMega();setShopSearch(false,false);closePersonalPanels(kind);animateStorePanel(panel,open);toggle.setAttribute('aria-expanded',String(open));


}


function storeHero(){return `<div class="store-hero"><h1>SecondLife</h1><div class="store-hero-logo">${storeLogo()}</div><p>Great tech.<br>A second life.</p></div><nav class="store-picture-nav" aria-label="Browse product categories">${catalogData.categories.map(c=>{const m=catalogData.models.find(m=>m.category===c&&catalogData.images?.[m.id]?.model?.file)||catalogData.models.find(m=>m.category===c);return `<button type="button" data-action="category-jump" data-args="${e(JSON.stringify({category:c}))}">${systemPhoto(m?.id)||catalogArt(c)}<strong>${e(c)}</strong></button>`;}).join('')}</nav>`;}


let megaCloseTimer;


const storePanelTimers=new WeakMap();


// Admin panels share the same screen area. Reverse an interrupted exit,
// and switch directly between panels without stacking translucent layers.
const adminAnimations=new WeakMap();
function animateAdminPanel(panel,open){
 const header=panel.parentElement;
 if(open===(!panel.hidden&&!panel.inert))return;
 const previous=adminAnimations.get(panel);
 let switching=false;
 if(open){
  for(const other of header.querySelectorAll('.store-mega:not([hidden])')){
   if(other===panel)continue;
   switching=true;
   adminAnimations.get(other)?.cancel();
   adminAnimations.delete(other);
   other.hidden=true;
   other.inert=true;
   other.classList.remove('store-panel-closing');
  }
  panel.hidden=false;
 }
 panel.inert=!open;
 panel.classList.toggle('store-panel-closing',!open);
 if(switching||!panel.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){
  previous?.cancel();
  adminAnimations.delete(panel);
  panel.hidden=!open;
  panel.classList.remove('store-panel-closing');
  return;
 }
 if(previous){
  previous.reverse();
  return;
 }
 const duration=190;
 const motion=panel.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'translateY(0)'}],
  {duration,easing:'cubic-bezier(.2,.65,.35,1)',fill:'both'});
 if(!open){motion.currentTime=duration;motion.reverse();}
 adminAnimations.set(panel,motion);
 motion.onfinish=()=>{
  if(adminAnimations.get(panel)!==motion||motion.playState!=='finished')return;
  panel.hidden=panel.inert;
  panel.classList.remove('store-panel-closing');
  adminAnimations.delete(panel);
  motion.cancel();
 };
}

function animateStorePanel(panel,open){
 if(panel?.parentElement?.classList.contains('admin-store-header'))return animateAdminPanel(panel,open);


 if(!panel)return;


 if(open){


  clearTimeout(storePanelTimers.get(panel));


  if(panel.hidden){panel.hidden=false;panel.classList.add('store-panel-closing');void panel.offsetHeight;}


  panel.inert=false;panel.classList.remove('store-panel-closing');return;


 }


 if(panel.hidden||panel.classList.contains('store-panel-closing'))return;


 clearTimeout(storePanelTimers.get(panel));


 panel.inert=true;panel.classList.add('store-panel-closing');


 const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?0:460;


 storePanelTimers.set(panel,setTimeout(()=>{if(panel.classList.contains('store-panel-closing')){panel.hidden=true;panel.classList.remove('store-panel-closing');}},delay));


}


function closeStoreHeaderPanels(){closeStoreMega();setShopSearch(false,false);closePersonalPanels();}


function closeStoreMega(){clearTimeout(megaCloseTimer);const panel=document.getElementById('store-mega');animateStorePanel(panel,false);document.querySelectorAll('[data-mega-category],[data-seller-mega]').forEach(b=>b.setAttribute('aria-expanded','false'));}


function openStoreMega(c){clearTimeout(megaCloseTimer);const panel=document.getElementById('store-mega');if(!panel)return;setShopSearch(false,false);closePersonalPanels();const series=[...new Set(catalogData.models.filter(m=>m.category===c).map(m=>m.series))];panel.innerHTML=`<div class="store-mega-inner"><div><small>Shop ${e(c)}</small><button type="button" data-store-jump="${e(c)}">Explore all ${e(c)}</button></div><div><small>Explore models</small><div class="store-mega-links">${series.map(s=>`<a data-nav href="${e(path('series',seriesKey(c,s)))}">${e(s)}</a>`).join('')}</div></div></div>`;animateStorePanel(panel,true);document.querySelectorAll('[data-mega-category]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.megaCategory===c)));}


document.addEventListener('pointerover',ev=>{if(ev.pointerType!=='mouse')return;const h=ev.target.closest('.final-store-header');if(!h)return;clearTimeout(megaCloseTimer);const b=ev.target.closest('[data-seller-mega],[data-mega-category],[data-shop-search],[data-store-personal]');if(!b||b.contains(ev.relatedTarget))return;if(shopSearchOpen&&document.activeElement?.matches('#shop-search-panel input,#shop-search-panel select')&&!b.hasAttribute('data-shop-search'))return;if(b.hasAttribute('data-seller-mega'))openSellerMega(b.dataset.sellerMega);else if(b.hasAttribute('data-mega-category'))openStoreMega(b.dataset.megaCategory);else if(b.hasAttribute('data-shop-search')){closeStoreMega();closePersonalPanels();setShopSearch(true,false);}else togglePersonalPanel(b.dataset.storePersonal,true);});


document.addEventListener('pointerout',ev=>{const h=ev.target.closest('.final-store-header');if(ev.pointerType==='mouse'&&h&&!h.contains(ev.relatedTarget)){clearTimeout(megaCloseTimer);megaCloseTimer=setTimeout(()=>{if(shopSearchOpen&&document.activeElement?.matches('#shop-search-panel input,#shop-search-panel select'))return;if(h.isConnected)closeStoreHeaderPanels();},h.classList.contains("admin-store-header")?80:220);}});


document.addEventListener('click',ev=>{const store=ev.target.closest('[data-store-home]');if(store&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey&&ev.button===0){ev.preventDefault();ev.stopImmediatePropagation();filters={q:'',category:'',condition:'',min:'',max:'',sort:''};closeStoreMega();setShopSearch(false,false);closePersonalPanels();go(path('products'));return;}const b=ev.target.closest('[data-mega-category]'),j=ev.target.closest('[data-store-jump]');if(b){openStoreMega(b.dataset.megaCategory);return;}if(j){const c=j.dataset.storeJump;closeStoreMega();if(!document.getElementById(categorySlug(c)))go(path('products'));document.getElementById(categorySlug(c))?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}if(!ev.target.closest('#store-mega,[data-seller-mega]'))closeStoreMega();const personal=ev.target.closest('[data-store-personal]');if(personal){if(personal.dataset.storePersonal==='cart')return;togglePersonalPanel(personal.dataset.storePersonal,true);return;}if(!ev.target.closest('.store-personal-panel'))closePersonalPanels();});


document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){const active=document.querySelector('[data-store-personal][aria-expanded="true"],[data-seller-mega][aria-expanded="true"]');active?.focus();closeStoreMega();closePersonalPanels();}});





function shopHeaderNav(){return `<nav class="shop-header-nav" aria-label="Shop categories">${catalogData.categories.map(c=>`<button type="button" data-action="category-jump" data-args="${e(JSON.stringify({category:c}))}">${e(c)}</button>`).join('')}</nav><button type="button" class="shop-search-toggle" data-shop-search aria-label="Search and filters" aria-controls="shop-search-panel" aria-expanded="${shopSearchOpen}"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></button>`;}


function shopSearchPanel(){return `<section id="shop-search-panel" class="shop-search-panel" aria-label="Search and filters" ${shopSearchOpen?'':'hidden'}><div class="shop-search-inner">${form('filter',filterFields(filters))}</div></section>`;}


function setShopSearch(open,focus=true){shopSearchOpen=open;const panel=document.getElementById('shop-search-panel'),toggle=document.querySelector('[data-shop-search]');if(!panel||!toggle)return;animateStorePanel(panel,open);toggle.setAttribute('aria-expanded',String(open));if(focus){if(open)panel.querySelector('input[name="q"]')?.focus();else toggle.focus();}}


document.addEventListener('click',ev=>{if(ev.target.closest('[data-shop-search]')){if(!document.querySelector('.apple-shop'))go(path('products'));setShopSearch(true);return;}if(ev.target.closest('[data-shop-search-close]')){setShopSearch(false);return;}if(shopSearchOpen&&!ev.target.closest('#shop-search-panel'))setShopSearch(false,false);});


document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&shopSearchOpen&&document.getElementById('shop-search-panel')){ev.preventDefault();setShopSearch(false);}});


function initShopShelves(positions){document.querySelectorAll('.catalog-section .catalog-series-grid').forEach(shelf=>{const section=shelf.closest('.catalog-section');const prev=section.querySelector('[data-shelf-prev]'),next=section.querySelector('[data-shelf-next]');if(!prev||!next)return;const update=()=>{const max=shelf.scrollWidth-shelf.clientWidth;prev.disabled=shelf.scrollLeft<2;next.disabled=shelf.scrollLeft>=max-2;prev.hidden=next.hidden=max<2;};const move=direction=>{const card=shelf.querySelector('.catalog-series-card');const gap=parseFloat(getComputedStyle(shelf).columnGap)||0;const width=(card?.offsetWidth||260)+gap;const count=Math.max(1,Math.floor(shelf.clientWidth/width));shelf.scrollBy({left:direction*width*count,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));shelf.addEventListener('scroll',update,{passive:true});if(positions.has(section.id))shelf.scrollLeft=positions.get(section.id);update();});}


window.addEventListener('resize',()=>document.querySelectorAll('.catalog-series-grid').forEach(s=>s.dispatchEvent(new Event('scroll'))));


function catalog(){const all=view().products, items=sortCatalog(all.filter(p=>matchCatalogFilter(p,filters)),filters.sort),active=!!(filters.q||filters.condition||filters.min||filters.max);


 const sections=catalogData.categories.map(c=>{const models=catalogData.models.filter(m=>m.category===c),names=[...new Set(models.map(m=>m.series))];return `<section id="${categorySlug(c)}" class="catalog-section"><div class="catalog-section-heading"><h2>${e(c)}. <span>${e(storeTaglines[c]||'Explore the range.')}</span></h2><div class="shelf-controls"><button type="button" data-shelf-prev aria-label="Previous ${e(c)} products">‹</button><button type="button" data-shelf-next aria-label="Next ${e(c)} products">›</button></div></div><div class="catalog-series-grid" tabindex="0" aria-label="${e(c)} product series">${names.map(series=>{const matching=all.filter(p=>p.catalog?.category===c&&p.catalog?.series===series&&available(p)>0);const sellers=new Set(matching.map(p=>p.sellerId)).size;const slFairOrBetter=matching.filter(p=>['Brand New','Like New','Excellent','Good','Fair'].includes(normalizedCondition(p.condition))&&Number.isFinite(Number(p.price))&&Number(p.price)>0);const low=slFairOrBetter.length?Math.min(...slFairOrBetter.map(p=>Number(p.price))):null;return `<a class="card catalog-series-card" data-nav href="${e(path('series',seriesKey(c,series)))}"><div class="series-copy"><h3>${e(series)}</h3><p class="muted">${sellers?sellers+' seller'+(sellers===1?'':'s'):'No listings yet'}</p>${low===null?(matching.length?'<p class="muted">No Fair or better offers</p>':''):`<p class="price">From ${money(low)} <small class="muted">(Fair or better)</small></p>`}</div>${slSeriesPhoto(models,series)||catalogArt(c)}<span class="catalog-card-link">Explore models <span aria-hidden="true">↗</span></span></a>`;}).join('')}</div></section>`;}).join('');


 const legacy=items.filter(p=>!p.catalog);return `<div class="apple-shop">${storeHero()}`+(active?`<section id="shop-search-results"><h2>Search results (${items.length})</h2>${items.length?`<div class="grid">${items.map(listingCard).join('')}</div>`:empty('No matching products')}</section>`:'')+sections+`</div>`;}


function slColourSwatch(name){const n=name.toLowerCase().replace(/[^a-z]/g,'');const palette={black:'#29292b',jetblack:'#242426',blueblack:'#34394a',navy:'#35466b',awesomenavy:'#35466b',white:'#f3f2ef',silver:'#d6d7da',silvershadow:'#b9bcc3',gray:'#77787b',grey:'#77787b',awesomegray:'#88898c',cobaltviolet:'#79728f',skyblue:'#b8d1e6',icyblue:'#c8d9ec',awesomeicyblue:'#c8d9ec',glacier:'#a5bdd0',burgundy:'#713c48',pinkgold:'#dfb7ad',mint:'#b4d6c5',awesomelavender:'#b7a6cf',awesomecharcoal:'#45474a',awesomegraygreen:'#82928b',cosmicorange:'#e87335',deepblue:'#35466b',titaniumblack:'#343437',titaniumsilverblue:'#aab4c5',titaniumgray:'#8b8986',titaniumnatural:'#a9a49b',graphite:'#45484d',awesomegraphite:'#45484d',pistachio:'#c6d5ad',cream:'#eee5d3',midnight:'#242b35',nightsky:'#252d3c',starlight:'#eee8dc',lavender:'#c8bddb',sage:'#a4b69e',teal:'#68aeb0',ultramarine:'#6575d9',awesomeolive:'#89917a',awesomelime:'#d4e3ae',naturaltitanium:'#a9a49b',deserttitanium:'#c8ab98',blueberry:'#809bbd'};if(palette[n])return palette[n];for(const [word,val] of Object.entries({black:'#303034',white:'#f4f3ef',silver:'#d2d3d5',gray:'#85858a',grey:'#85858a',blue:'#809bbd',pink:'#e5b6c4',green:'#a0b8a1',purple:'#9d8bb9',violet:'#81719c',gold:'#d4b98e',red:'#b64a50',orange:'#e68a49',yellow:'#e4d08a',brown:'#92765e'})){if(n.includes(word))return val;}return '';}
/* SecondLife photo integrity v1 */
function slSafePhoto(m,colour,allowed=m.colors){
 const assets=catalogData.images?.[m.id]||{};
 const refs=assets.colors||{};
 const entries=Object.entries(refs).filter(([c,r])=>r?.integrity===1 && r.file);
 const exact=colour?entries.find(([c])=>c===colour):null;
 const modelRef=assets.model?.file?assets.model:null;
 const render=(file,alt,note)=>({
   html:`<div class="photo system-photo sl-integrity-photo"><img src="${e('/assets/catalog-images/'+file)}" alt="${e(alt)}" decoding="async"></div>`,
   note
 });
 if(exact){
   const [shown,r]=exact;
   return render(r.file, m.name+' — '+shown+' catalogue reference', 'Colour reference image · actual item condition may vary.');
 }
 const preferred=colour?entries[0]:slPreferredPhotoEntry(m,allowed);
 if(preferred){
   const [shown,r]=preferred;
   const note=colour
     ? 'Selected colour photo unavailable · showing '+shown+' instead.'
     : 'Model preview image · showing available finish '+shown+'.';
   return render(r.file, m.name+' — '+shown+' catalogue reference', note);
 }
 if(modelRef){
   const note=colour
     ? 'Selected colour photo unavailable · showing model reference image instead.'
     : 'Model reference image · colour not guaranteed.';
   return render(modelRef.file, m.name+' catalogue reference', note);
 }
 return {
   html:`<div class="photo sl-integrity-placeholder"><span>Product photo unavailable</span><small>${e(m.name)}</small></div>`,
   note: colour ? 'Selected colour photo unavailable.' : 'Model photo unavailable.'
 };
}

/* SL_SELLER_LIST_DISCOUNT_V1 */
function slSellerListPrice(p){
 const sale=Number(p.price),original=Number(p.originalPrice);
 if(!Number.isFinite(sale)||sale<=0||!Number.isFinite(original)||original<=sale)return `<strong class="price">${money(p.price)}</strong>`;
 const saved=(Math.round(original*100)-Math.round(sale*100))/100;
 const percent=Math.round(saved/original*100);
 return `<div class="sl-seller-list-price"><del aria-label="Original price ${money(original)}">${money(original)}</del><strong class="price" aria-label="Discounted price ${money(sale)}">${money(sale)}</strong><small>Save ${money(saved)}${percent>0?' · '+percent+'% off':''}</small></div>`;
}

function seriesPage(id){let key;try{key=decodeURIComponent(id||'');}catch{return empty('Series unavailable');}const rows=catalogData.models.filter(m=>seriesKey(m.category,m.series)===key);if(!rows.length)return empty('Series unavailable');const base=rows[0];const f=seriesSelections.get(key)||{model:'',storage:'',color:'',condition:'',conditionChosen:false,sort:'lo'};seriesSelections.set(key,f);const m=rows.find(x=>x.id===f.model);const storage=m?.storage||[];const storageReady=!!m&&(!storage.length||storage.includes(f.storage));const colors=m?(m.allowed&&storage.length?(m.allowed[f.storage]||[]):m.colors||[]):[];const colorReady=storageReady&&(!colors.length||colors.includes(f.color));const complete=colorReady&&f.conditionChosen===true;const matches=complete?sortCatalog(view().products.filter(p=>available(p)>0&&p.catalog?.model===m.id&&(!storage.length||p.catalog.storage===f.storage)&&(!colors.length||p.catalog.color===f.color)&&(!f.condition||normalizedCondition(p.condition)===f.condition)),f.sort):[];const sellers=new Set(matches.map(p=>p.sellerId)).size;
const choose=(label,value,field,current,sub='',swatch='')=>`<button type="button" class="sl-config-choice ${current===value?'active':''}" aria-pressed="${current===value}" data-action="series-select" data-args="${e(JSON.stringify({key,field,value}))}">${swatch?`<span class="sl-colour-dot" style="--swatch:${swatch}" aria-hidden="true"></span>`:''}<strong>${e(label)}</strong>${sub?`<small>${e(sub)}</small>`:''}</button>`;
const slLockedChoices=(values)=>[...new Set(values)];const storagePreview=m?storage:slLockedChoices(rows.flatMap(x=>x.storage||[]));const colourPreview=slFinishOrder(storageReady?colors:slLockedChoices((m?[m]:rows).flatMap(x=>x.colors||[])));const stage=(name,hint,ready,body)=>`<section class="sl-config-stage ${ready?'':'sl-config-locked'}"><h2>${e(name)} <span>${e(hint)}</span></h2><fieldset ${ready?'':'disabled'} aria-label="${e(name)}"><div class="sl-config-reveal">${body}</div></fieldset></section>`;
const safe=m?slSafePhoto(m,f.color,storageReady?colors:m.colors):null;const preview=safe?safe.html:(typeof slSeriesPhoto==='function'?slSeriesPhoto(rows,base.series):systemPhoto(base.id));const note=safe?safe.note:'Catalogue reference image · actual item condition may vary.';
const steps=stage('Model.','Which is best for you?',true,`<div class="sl-choice-grid">${rows.map(x=>choose(x.name,x.id,'model',f.model,x.screen||'')).join('')}</div>`)+(!storagePreview.length?'':stage('Storage.','How much space do you need?',!!m,`<div class="sl-choice-grid">${storagePreview.map(v=>choose(v,v,'storage',m?f.storage:null)).join('')}</div>`))+(!colourPreview.length?'':stage('Finish.','Pick your favourite colour.',storageReady,`<div class="sl-colour-grid">${colourPreview.map(v=>choose(v,v,'color',storageReady?f.color:null,'',slColourSwatch(v))).join('')}</div>`))+stage('Condition.','Make it your own.',colorReady,`<div class="sl-choice-grid">${[['','All conditions'],...catalogConditions.map(v=>[v,v])].map(([v,label])=>choose(label,v,'condition',f.conditionChosen?f.condition:null)).join('')}</div>`);
return link('‹ Back to shop',path('products'),'ghost')+title(base.series,base.category+' · '+(base.brand||'Apple'))+`<div class="catalog-config sl-progressive"><div>${card(preview+`<p class="sl-reference-note">${e(note)}</p><h2>${e(m?.name||base.series)}</h2><p class="muted">${e(m?.screen||'Choose your model to get started.')}</p>${m?.source?`<a href="${e(m.source)}" target="_blank" rel="noopener noreferrer">Technical specifications</a>`:''}`,'catalog-preview')}</div><div class="catalog-options sl-config-steps">${steps}</div></div>${complete?`<section class="sl-offer-section sl-config-reveal"><div class="row between catalog-result-heading"><div><h2>Find your seller.</h2><p class="muted">${e([m.name,f.storage,f.color,f.condition||'All conditions'].filter(Boolean).join(' · '))}</p><p>${sellers} seller${sellers===1?'':'s'} · ${matches.length} offer${matches.length===1?'':'s'}</p></div>${select('Sort by','sort',[['lo','Lowest price'],['hi','Highest price'],['rating','Seller rating'],['battery','Battery health']],f.sort,`data-series-filter="${e(key)}"`)}${matches.length?`<strong class="price">From ${money(Math.min(...matches.map(p=>p.price)))}</strong>`:''}</div>${matches.length?matches.map(p=>{const a=account(p.sellerId),own=ownListing(p,view().id);return card(`<div class="catalog-seller-row"><div class="catalog-seller-photo">${slSafePhoto(m,f.color).html}</div><div class="grow"><h3>${e(a?.name||'Seller')}</h3><p>${e(p.title)}</p><p class="muted">${sellerRating(a)} · ${e(normalizedCondition(p.condition))} · ${available(p)} available</p>${p.batteryHealth!=null?`<p class="muted">Battery health: ${e(p.batteryHealth)}%</p>`:''}</div><div class="catalog-seller-actions">${slSellerListPrice(p)}${button(own?'Your listing':'Buy',own?'own-listing':'buy-now',{id:p.id,qty:1},'',own)}${link('View details',path('product',p.id),'ghost sl-offer-link')}</div></div>`,'catalog-seller-card');}).join(''):empty('No matching listings. Try another condition or configuration.')}</section>`:`<section class="sl-config-stage sl-config-locked"><h2>Find your seller.</h2><p>Complete your selection to see available offers.</p></section>`}`;}

function listingCatalogFields(p){if(p.id&&!p.catalog)return `<p class="muted">Existing marketplace model (retained for historical compatibility)</p>${select('Product model','modelId',[[p.modelId,p.title]],p.modelId,'required')}`;const spec=p.catalog||{};const category=spec.category||'',series=spec.series||'',m=catalogData.models.find(v=>v.id===spec.model);return `<div data-listing-catalog>${select('Category','catalogCategory',[['','Choose category'],...catalogData.categories],category,'required')}${select('Series','catalogSeries',[['','Choose series'],...new Set(catalogData.models.filter(v=>v.category===category).map(v=>v.series))],series,'required')}${select('Model','catalogModel',[['','Choose model'],...catalogData.models.filter(v=>v.category===category&&v.series===series).map(v=>[v.id,v.name])],spec.model||'','required')}${m?.screen?`<p class="muted">Display / case size: ${e(m.screen)}</p>`:''}${m?.storage.length?select('Storage','catalogStorage',[['','Choose storage'],...m.storage],spec.storage||'','required'):'<input type="hidden" name="catalogStorage" value="">'}${m?.colors.length?select('Colour','catalogColor',[['','Choose colour'],...(m.allowed&&spec.storage?m.allowed[spec.storage]||[]:m.colors)],spec.color||'','required'):'<input type="hidden" name="catalogColor" value="">'}${category==='Smartphones'?field('Battery health (%) · optional','battery',p.batteryHealth??'','type="number" min="0" max="100" step="1" inputmode="numeric" placeholder="e.g. 95"'):'<input type="hidden" name="battery" value="">'}</div>`;}


function updateListingCatalog(f,name){const x=Object.fromEntries(new FormData(f)),category=x.catalogCategory,series=name==='catalogCategory'?'':x.catalogSeries,model=['catalogCategory','catalogSeries'].includes(name)?'':x.catalogModel;const p={catalog:{category,series,model,storage:name==='catalogModel'?'':x.catalogStorage,color:name==='catalogModel'?'':x.catalogColor},batteryHealth:category==='Smartphones'?x.battery:''};const old=f.querySelector('[data-listing-catalog]');const tmp=document.createElement('div');tmp.innerHTML=listingCatalogFields(p);old.replaceWith(tmp.firstElementChild);refreshListingPhoto(f);}


function quantityStepper(kind,value,max){const limit=Math.max(0,max);return `<div class="quantity-stepper" data-quantity-stepper="${kind}" data-max="${limit}"><button type="button" class="secondary" data-quantity-step="-1" aria-label="Decrease quantity" ${value<=1||!limit?'disabled':''}>−</button><input type="text" inputmode="numeric" pattern="[0-9]+" data-${kind}-quantity aria-label="${kind==='purchase'?'Checkout quantity':'Product quantity'}" value="${e(value)}" ${!limit?'disabled':''}><button type="button" class="secondary" data-quantity-step="1" aria-label="Increase quantity" ${value>=limit||!limit?'disabled':''}>+</button></div>`;}


function readQuantity(el,max){const n=Number(el?.value);if(!Number.isSafeInteger(n)||n<1||n>max)throw Error('Choose a quantity between 1 and '+max+'.');return n;}


function productChoice(id){const p=product(id),wrap=document.querySelector('[data-product-purchase]');return readQuantity(wrap?.querySelector('[data-product-quantity]'),available(p));}


function startDirect(id,qty){const p=product(id);if(!p||ownListing(p,view().id)||account(p.sellerId)?.status!=='ACTIVE'||!Number.isSafeInteger(qty)||qty<1||qty>available(p))throw Error('Product or quantity unavailable');const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');go(path('checkout')+'?'+new URLSearchParams({direct:id,qty:String(qty),price:Number(p.price).toFixed(2),key}));}


function directRequest(){const q=new URLSearchParams(location.search);if(!q.has('direct'))return null;return {id:q.get('direct'),qty:Number(q.get('qty')),price:q.get('price'),key:q.get('key')};}


function directValid(d){const p=product(d.id);return !!p&&!ownListing(p,view().id)&&account(p.sellerId)?.status==='ACTIVE'&&Number.isSafeInteger(d.qty)&&d.qty>0&&d.qty<=available(p)&&moneyCents(d.price)===Math.round(p.price*100)&&/^[a-f0-9]{32}$/.test(d.key||'');}


function paintStepper(stepper){const input=stepper.querySelector('input'),limit=Number(stepper.dataset.max),q=Number(input.value);stepper.querySelector('[data-quantity-step="-1"]').disabled=q<=1||!limit;stepper.querySelector('[data-quantity-step="1"]').disabled=q>=limit||!limit;}


document.addEventListener('click',ev=>{const b=ev.target.closest('[data-quantity-step]');if(!b||b.disabled||busy)return;const w=b.closest('[data-quantity-stepper]'),input=w.querySelector('input'),max=Number(w.dataset.max),q=Math.max(1,Math.min(max,(Number(input.value)||1)+Number(b.dataset.quantityStep)));input.value=String(q);input.dispatchEvent(new Event('change',{bubbles:true}));});


document.addEventListener('change',ev=>{const el=ev.target;if(!el.matches('[data-product-quantity]'))return;const w=el.closest('[data-quantity-stepper]'),limit=Number(w.dataset.max);try{readQuantity(el,limit);}catch(err){el.value=String(Math.max(1,Math.min(limit,Number.isSafeInteger(Number(el.value))?Number(el.value):1)));toast(err.message,'error');}paintStepper(w);});


function detail(id){const p=product(id),v=view();if(!p||(!p.enabled&&!ownListing(p,v.id)))return empty('Product unavailable');const a=account(p.sellerId),own=ownListing(p,v.id);const ok=available(p)>0&&a?.status==='ACTIVE';const specs=p.catalog?[p.catalog.screen,p.catalog.storage,p.catalog.color].filter(Boolean).join(' · '):'';return `<div class="sl-refined-detail"><div class="sl-refined-product-head"><div><p class="sl-refined-eyebrow">${e(p.category)}</p><h1>${e(p.title)}</h1></div></div><div class="split sl-refined-product-grid"><section class="sl-refined-hero">${photoDetail(p)}</section><section class="sl-refined-buy"><p class="sl-refined-eyebrow">${e(p.condition)}</p>${slPublicPrice(p)}${specs?`<p class="sl-refined-spec">${e(specs)}</p>`:''}${p.batteryHealth!==null&&p.batteryHealth!==undefined?`<p>Battery health: <strong>${e(p.batteryHealth)}%</strong></p>`:''}${p.desc?`<p class="sl-refined-description">${e(p.desc)}</p>`:''}<p class="sl-refined-stock">${available(p)} available</p>${own?'<p class="muted">This is your own listing. You cannot purchase it or make an offer.</p>':''}${!own&&ok?`<div data-product-purchase><label class="field">Quantity</label>${quantityStepper('product',1,available(p))}</div>`:''}<div class="sl-refined-buy-actions">${button('Buy now',own?'own-listing':'buy-now',{id},'full',!own&&!ok)}${button('Add to cart',own?'own-listing':'cart-add',{id},'secondary full',!own&&!ok)}<div class="sl-refined-extra">${button('Make offer',own?'own-listing':'offer-form',{id},'ghost',!own&&!ok)}${slWishButton(id)}</div></div><section class="sl-refined-seller"><h2>About the seller.</h2><p><strong>${e(a?.name||'Seller')}</strong></p><p>${e(a?.region||'')}</p><p class="muted">${sellerRating(a)} · ${e(a?.sales||0)} sales</p>${a?.reviewCount?link('View all seller reviews',path('seller-reviews',p.sellerId),'secondary'):''}${own?'':`<div class="sl-refined-report">${button('Report product','case-form',{caseType:'PRODUCT_REPORT',subjectId:id},'ghost')}${button('Report seller','case-form',{caseType:'USER_REPORT',subjectId:p.sellerId},'ghost')}</div>`}</section></section></div></div>`;}


function sellerReviews(id){const a=account(id),v=view();if(!a||!(id===v.id||data.products.some(p=>p.sellerId===id)))return empty('Seller unavailable');const entries=(data.publicReviews||[]).filter(r=>r.sellerId===id);return title('Seller reviews',a.name)+card(`<p>${sellerRating(a)}</p><p class="muted">Reviews from verified completed purchases. Buyer identities are private.</p>`)+(entries.length?entries.map(r=>{const rating=Math.max(0,Math.min(5,Number(r.rating)||0));return card(`<div class="row between"><strong>Verified buyer</strong><small>${r.createdAt?e(new Date(r.createdAt).toLocaleDateString('en-MY')):''}</small></div><p class="rating"><span class="rating-stars" aria-hidden="true">${'★'.repeat(Math.round(rating))}${'☆'.repeat(5-Math.round(rating))}</span> ${e(rating)} / 5</p><p class="wrap">${e(r.text||'Rating only')}</p>`,'public-review');}).join(''):card('<p class="muted">No public reviews to display.</p>'));}


function wishlist(){return `<section class="sl-library-list"><header class="sl-library-head"><div><h1>Your wishlist.</h1><p>Keep the things you love in one place.</p></div>${link('Continue shopping',path('products'),'ghost')}</header>${data.wishlist.length?data.wishlist.map(w=>{const p=product(w.productId);return `<article class="sl-wish-row"><div class="sl-wish-photo">${photo(p)}</div><div><h2>${e(p?.title||w.productId)}</h2><p class="sl-wish-price">${money(p?.price)}</p><div class="sl-wish-actions">${link('View product',path('product',w.productId),'secondary')}${slWishButton(w.productId,true)}</div><details><summary>${w.note?'Edit note':'Add a note'}</summary>${form('wish-note',field('Note','note',w.note,'maxlength="120"')+submit('Save note'),{id:w.productId})}</details></div></article>`;}).join(''):empty('Your wishlist is empty')}</section>`;}


const linePayload=(l,extra={})=>({id:l.id,revision:l.revision,...extra});


const cartLines=()=>data.cart.filter(l=>l.buyerId===view().id);


const cartQty=l=>cartDrafts.get(l.id)?.qty??l.qty;


const maxPurchase=l=>Math.min(cartQty(l),available(product(l.productId)));


const buyQty=l=>purchaseQty.get(l.id)??maxPurchase(l);


const validPurchase=l=>Number.isInteger(buyQty(l))&&buyQty(l)>0&&buyQty(l)<=maxPurchase(l);


const checkoutCartLines=()=>cartLines().filter(l=>selected.has(l.id)).map(l=>({...l,qty:buyQty(l)}));


const totalFor=lines=>lines.reduce((n,l)=>n+l.qty*linePrice(l,product(l.productId),data.offers,chosen[l.productId]),0);


function cartSummaryData(){const all=cartLines().filter(l=>selected.has(l.id)),valid=all.every(validPurchase),lines=checkoutCartLines(),stale=lines.some(l=>invalidSelectedOffer(l,data.offers,chosen));return {count:lines.reduce((n,l)=>n+l.qty,0),total:money(totalFor(lines)),warning:!valid?'Adjust checkout quantities to available stock.':stale?'Remove unavailable offers before checkout.':'',disabled:!lines.length||stale||!valid};}


function cartSummary(){const v=cartSummaryData();return `<h2>Order summary</h2><p data-cart-summary-count>${v.count} selected items</p><p class="price" data-cart-summary-total>${v.total}</p><p class="offer-warning" data-cart-summary-warning ${v.warning?'':'hidden'}>${e(v.warning)}</p>${button('Checkout','navigate',{url:path('checkout')},'full',v.disabled)}`;}


function paintCart(){


  if(!data||view().role!=='BUYER')return;


  for(const row of document.querySelectorAll('[data-cart-row]')){


    const l=cartLines().find(l=>l.id===row.dataset.cartRow);if(!l)continue;


    row.dataset.cartRevision=l.revision;const limit=maxPurchase(l),buy=row.querySelector('[data-purchase-quantity]');


    if(buy){const w=buy.closest('[data-quantity-stepper]');w.dataset.max=String(limit);buy.disabled=!limit;if(buy!==document.activeElement)buy.value=String(buyQty(l));paintStepper(w);}


    const check=row.querySelector('[data-select]');if(check){check.disabled=!limit;check.checked=selected.has(l.id);}


    const remain=row.querySelector('[data-remaining]');if(remain)remain.textContent=String(cartQty(l)-buyQty(l));


  }


  const summary=document.querySelector('[data-cart-summary]');if(summary){const v=cartSummaryData();summary.querySelector('[data-cart-summary-count]').textContent=v.count+' selected items';summary.querySelector('[data-cart-summary-total]').textContent=v.total;const warning=summary.querySelector('[data-cart-summary-warning]');warning.textContent=v.warning;warning.hidden=!v.warning;summary.querySelector('button[data-action="navigate"]').disabled=v.disabled;}


}


function stageCartQty(l,qty){


  const limit=available(product(l.productId)),before=cartQty(l);


  if(!Number.isSafeInteger(qty)||qty<1||(qty>before&&qty>limit)){toast('Enter a valid quantity within available stock.','error');paintCart();return;}


  if(qty===before)return;


  ++epoch;cartDrafts.set(l.id,{id:l.id,revision:l.revision,qty});


  if(purchaseQty.has(l.id)&&purchaseQty.get(l.id)>maxPurchase(l))purchaseQty.set(l.id,maxPurchase(l));


  paintCart();clearTimeout(cartTimer);cartTimer=setTimeout(()=>{void flushCartEdits().catch(err=>toast(err.message,'error'));},500);


}


async function flushCartEdits(){


  clearTimeout(cartTimer);if(cartFlight)return cartFlight;if(!cartDrafts.size)return;


  const actor=view().id;


  cartFlight=(async()=>{


    try{


      while(cartDrafts.size){


        const batch=[...cartDrafts.values()].slice(0,100);++epoch;


        const reply=await api('/api/commands/cart.quantities',{data:{lines:batch}});


        if(view().id!==actor||reply.state.actor!==actor)throw Error('Account changed during cart update.');


        data=reply.state;


        for(const edit of batch){const saved=cartLines().find(l=>l.id===edit.id);if(saved)cartRevisionAliases.set(edit.id+':'+edit.revision,saved.revision);}


        for(const edit of batch){


          const latest=cartDrafts.get(edit.id);if(latest===edit)cartDrafts.delete(edit.id);


          else if(latest){const authoritative=cartLines().find(l=>l.id===edit.id);if(!authoritative)throw Error('Cart line no longer exists.');cartDrafts.set(edit.id,{...latest,revision:authoritative.revision});}


        }


        paintCart();


      }


    }catch(err){cartDrafts.clear();try{const latest=await api('/api/state');if(view().id===actor&&latest.actor===actor){data=latest;if(!dialog.open)render();}}catch{}paintCart();throw Error('Cart quantities were not fully saved. Review the current cart and try again. '+err.message);}


    finally{cartFlight=null;}


  })();


  return cartFlight;


}


window.addEventListener('beforeunload',ev=>{if(hasCartEdits()){ev.preventDefault();ev.returnValue='';}});


function cart(){const lines=cartLines();return `<div class="sl-bag">${link('‹ Continue shopping',path('products'),'ghost sl-bag-back')}<div class="sl-bag-head"><h1>Your bag.</h1><p>Choose the items and quantities you want to purchase.</p></div><div class="sl-bag-grid"><section aria-label="Items in your bag">${lines.length?lines.map(l=>{const p=product(l.productId),q=cartQty(l),limit=maxPurchase(l);return `<article class="sl-bag-item" data-cart-row="${e(l.id)}" data-cart-revision="${e(l.revision)}"><div class="sl-bag-select"><input type="checkbox" aria-label="Select ${e(p?.title||l.productId)}" data-select="${e(l.id)}" ${selected.has(l.id)?'checked':''} ${!limit?'disabled':''}></div><div class="sl-bag-photo">${photo(p)}</div><div class="sl-bag-copy"><h2>${e(p?.title||l.productId)}</h2><p class="sl-bag-meta">${e(account(p?.sellerId)?.name||'Seller')}${p?.condition?' · '+e(p.condition):''}</p><p class="sl-bag-price">${money(linePrice(l,p,data.offers,chosen[l.productId]))}<small> each</small></p>${!limit?chip('Unavailable'):''}${available(p)<q&&limit?'<p class="muted">Some units are unavailable; choose a smaller checkout quantity.</p>':''}${chosen[l.productId]?`<p class="${invalidSelectedOffer(l,data.offers,chosen)?'offer-warning':'muted'}">${invalidSelectedOffer(l,data.offers,chosen)?'Selected offer is no longer available. The displayed price is the regular price.':'Accepted offer selected.'}</p>${button('Use regular price','clear-selected-offer',{id:l.productId},'secondary')}`:''}<p class="sl-bag-meta">In your bag: ${q}</p><div class="sl-bag-actions">${button('Remove','command',{name:'cart.delete',data:linePayload(l)},'danger')}${button('Refresh price','command',{name:'cart.refresh',data:linePayload(l)},'ghost')}</div></div><div class="cart-quantity-controls"><label>Checkout quantity</label>${quantityStepper('purchase',buyQty(l),limit)}<small>Remaining after purchase: <b data-remaining>${q-buyQty(l)}</b></small></div></article>`;}).join(''):empty('Your bag is empty')}</section><aside class="sl-bag-summary" aria-label="Order summary"><div data-cart-summary>${cartSummary()}</div><p class="muted cart-help">Other units stay in your bag after payment.</p></aside></div></div>`;}


function visibleCartLine(row){const l=cartLines().find(l=>l.id===row.dataset.cartRow);if(!l||row.dataset.cartRevision!==l.revision){toast('Cart changed elsewhere. Review the refreshed cart.','error');render();return null;}return l;}


document.addEventListener('change',ev=>{const el=ev.target;if(!el.matches('[data-purchase-quantity]'))return;const l=visibleCartLine(el.closest('[data-cart-row]'));if(!l)return;try{purchaseQty.set(l.id,readQuantity(el,maxPurchase(l)));}catch(err){toast(err.message,'error');}el.value=String(buyQty(l));paintCart();});


document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.matches('[data-purchase-quantity],[data-product-quantity]')){ev.preventDefault();ev.target.blur();}});


/* SL_TRANSACTION_UI_V1: scoped checkout, simulated payment controls */
/* SL_REFINED_PURCHASE_V2 */
function slTxAddressCards(addresses,address){
 const selectedAddress=addresses.find(a=>a.id===address),other=addresses.filter(a=>a.id!==address);
 const option=a=>`<label class="sl-tx-address"><input type="radio" name="address" value="${e(a.id)}" ${a.id===address?'checked':''} required><span><strong>${e(a.label||'Address')}${a.isDefault?' <small class="sl-tx-tag">Default</small>':''}</strong><span>${e(a.name||'')}</span><span>${e(a.fullAddress||'')}</span>${a.phone?`<small>${e(a.phone)}</small>`:''}</span></label>`;
 return `<div class="sl-tx-address-head"><div><h2>Delivery address.</h2></div></div>${addresses.length?`<fieldset class="sl-tx-addresses"><legend class="sl-tx-sr">Choose delivery address</legend>${selectedAddress?option(selectedAddress):''}${other.length?(selectedAddress?`<details class="sl-refined-address-more"><summary>Choose another address (${other.length})</summary><div>${other.map(option).join('')}</div></details>`:other.map(option).join('')):''}</fieldset>`:'<p class="muted">No saved address yet. Add one to continue.</p>'}${button('+ Add a new address','checkout-address',{},'ghost sl-refined-add-address')}`;
}
function slTxCheckoutLayout(items,addresses,address,direct){
 const total=items.reduce((n,x)=>n+x.qty*x.unit,0),sellers=new Set(items.map(x=>x.p?.sellerId)).size,units=items.reduce((n,x)=>n+x.qty,0);
 const rows=items.map(({p,qty,unit})=>`<article class="sl-tx-item"><div class="sl-tx-thumb">${p?photo(p):''}</div><div class="sl-tx-item-info"><strong>${e(p?.title||'Item')}</strong><small>${e(account(p?.sellerId)?.name||'Seller')}${p?.condition?' · '+e(p.condition):''}</small><small>Qty ${e(qty)} · ${money(unit)} each</small></div><strong>${money(qty*unit)}</strong></article>`).join('');
 return `<div class="sl-tx-checkout sl-refined-checkout"><div class="sl-refined-checkout-top"><nav class="sl-tx-steps" aria-label="Checkout progress"><b aria-current="step">Review</b><span aria-hidden="true">›</span><span>Payment</span><span aria-hidden="true">›</span><span>Confirmation</span></nav>${direct?link('Back to listing',path('product',items[0].p.id),'ghost'):link('Back to cart',path('cart'),'ghost')}</div><h1>Review your order.</h1><p class="sl-refined-intro">${direct?'Buy now · Your cart is not changed':'Check your items and choose where they should arrive.'}</p>${form('checkout',`<div class="sl-tx-grid"><div><section class="sl-refined-section"><h2>${direct?'Your item':'Your items'} <small>(${units})</small></h2>${rows}<p class="sl-tx-foot">Catalogue images are references. Actual item condition may vary.</p></section><section class="sl-refined-section sl-refined-delivery">${slTxAddressCards(addresses,address)}</section></div><div class="sl-refined-summary"><h2>Order total</h2><strong class="sl-refined-total">${money(total)}</strong><dl class="sl-tx-totals"><dt>Items (${units})</dt><dd>${money(total)}</dd><dt>Seller${sellers===1?'':'s'}</dt><dd>${sellers}</dd></dl>${sellers>1?'<p class="sl-tx-foot">Separate orders are created for each seller. Pay each order individually.</p>':''}<button type="submit" class="full" ${address?'':'disabled'}>Place order${sellers>1?'s':''}</button><p class="sl-tx-foot">Simulated checkout. No real charge.</p></div></div>`)}</div>`;
}
function checkout(){const direct=directRequest();if(direct)return directCheckoutPage(direct);const lines=checkoutCartLines();if(cartLines().some(l=>selected.has(l.id)&&!validPurchase(l)))return card(title('Quantity unavailable','Return to your cart and choose an available checkout quantity.')+link('Return to cart',path('cart')));const addresses=data.addresses;const address=deliveryAddressChoice(addresses,checkoutAddress);if(lines.some(l=>invalidSelectedOffer(l,data.offers,chosen)))return card(title('Offer unavailable','Return to your cart and explicitly choose the regular price or a new offer.')+link('Return to cart',path('cart')));if(!lines.length)return card(title('Checkout','Select items in your cart first.')+link('Return to cart',path('cart')));return slTxCheckoutLayout(lines.map(l=>({p:product(l.productId),qty:l.qty,unit:linePrice(l,product(l.productId),data.offers,chosen[l.productId])})),addresses,address,false);}
function directCheckoutPage(d){const p=product(d.id);if(!directValid(d))return card(title('Purchase unavailable','Price or quantity has changed. Return to the listing to review it.')+link('Return to listing',path('product',d.id),'secondary'));const addresses=data.addresses,address=deliveryAddressChoice(addresses,checkoutAddress);return slTxCheckoutLayout([{p,qty:d.qty,unit:p.price}],addresses,address,true);}


function offers(){const v=view();return title(v.seller?'Incoming offers':'Offers')+card((view().seller&&!view().admin?((h,r)=>slSellerRows(h,r,'offers')):table)(['Product','Price','Status','Expires','Actions'],v.offers.filter(o=>!sellerMenuFilter()||offerStatus(o)===sellerMenuFilter()).map(o=>{const status=offerStatus(o);let actions='';if(v.seller&&status==='PENDING')actions=button('Accept','command',{name:'offer.decide',data:{id:o.id,accept:true}})+button('Reject','command',{name:'offer.decide',data:{id:o.id,accept:false}},'danger');if(v.role==='BUYER'&&['PENDING','ACCEPTED'].includes(status)&&!o.usedBy)actions=button('Withdraw','command',{name:'offer.withdraw',data:{id:o.id}},'secondary')+(status==='ACCEPTED'?button('Use offer','use-offer',{id:o.id}):'');return [e(product(o.productId)?.title||o.productId),money(o.proposed),chip(status),e(date(o.expiresAt)),`<div class="row">${actions}</div>`];})));}


function orders(delivery=false){const v=view();if(v.role==='BUYER'&&!delivery)return classicOrderList();let items=v.orders.filter(o=>(!delivery||['PAID','COMPLETED'].includes(o.status))&&(!sellerMenuFilter()||(delivery?o.tracking:o.status)===sellerMenuFilter()));const q=rowFilter.trim().toLowerCase();items=items.filter(o=>!q||[o.id,o.status,o.tracking,...o.lines.map(l=>l.title)].some(t=>String(t||'').toLowerCase().replaceAll('_',' ').includes(q))).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));return title(delivery?'Delivery':v.admin?'Orders & payments':'Orders')+card(form('order-filter',`<div class="row order-search">${field('Search orders','query',rowFilter,'placeholder="Order ID, item or status" maxlength="120"')}${submit('Search')}${button('Clear','clear-order-filter',{},'ghost')}</div>`)+(view().admin?((h,r)=>adminRows(h,r,'orders')):view().seller?((h,r)=>slSellerRows(h,r,'orders')):table)(['Order','Items','Total','Status','Delivery','Actions'],items.map(o=>[e(o.id),e(o.lines.map(l=>l.title+' × '+l.qty).join(', ')),money(o.total),chip(o.cancelReason==='PAYMENT_TIMEOUT'?'EXPIRED':o.status),chip(o.tracking),button('View','order-view',{id:o.id},'secondary')+(delivery&&v.admin?slAdminAdvance(o):'')])));}


// Payment is a prototype: the choice is UI-only, as in the original React Pay screen.


const paymentMethods=[['fpx','Online banking (FPX)'],['card','Credit / debit card'],['ewallet','E-wallet']];


const paymentChoices=new Map(),paymentAttempts=new Map();


const paymentKey=id=>JSON.stringify([view().id,id]);


function paymentCountdown(deadline){const seconds=Math.max(0,Math.ceil((Number(deadline)-Date.now())/1000)||0);const h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60,s=seconds%60;return `${h?`${h}h `:''}${m}m ${s}s`;}


function paymentExpired(o){return !Number.isFinite(Number(o.payDeadline))||Number(o.payDeadline)<=Date.now();}


// Demo-only payment details. Never send bank/card/phone input to API or storage.
const slTxBanks={'Maybank':[12],'CIMB Bank':[10,14],'Public Bank':[10],'RHB Bank':[14],'Hong Leong Bank':[11,13],'Bank Islam':[14]};
const slTxWallets=['Touch n Go eWallet','GrabPay','Boost','ShopeePay'];
const slTxCards=['Visa test card','Mastercard test card'];
function slTxPhone(raw){const s=String(raw||'').trim().replace(/[\s()-]/g,'');const n=s.startsWith('+60')?s.slice(3):s.startsWith('60')?s.slice(2):s.startsWith('0')?s.slice(1):s;return /^(?:11\d{8}|1[02346789]\d{7})$/.test(n)?n:'';}
function slTxSavedPhones(){const rows=[...(data?.addresses||[])].sort((a,b)=>Number(!!b.isDefault)-Number(!!a.isDefault));const seen=new Set();return rows.flatMap(a=>{const n=slTxPhone(a.phone);if(!n||seen.has(n))return [];seen.add(n);return [{n,label:(a.label||'Saved address')+' · +60 '+n+(a.isDefault?' (Default)':'')}];});}
/* SL_MANUAL_TEST_CARD_V1: fictional card details, local validation only. */
const slManualCardNetworks={'4000000000000000':'Visa test card','5000000000000000':'Mastercard test card'};
function slManualCardDigits(raw){return String(raw||'').replace(/\s/g,'');}
function slManualCardExpiry(raw,now=new Date()){
 const m=/^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(String(raw||'').trim());
 if(!m)return false;
 const y=2000+Number(m[2]),month=Number(m[1]);
 return y>now.getFullYear()||(y===now.getFullYear()&&month>=now.getMonth()+1);
}
function slManualCardValidate(x){
 const number=slManualCardDigits(x.slTxCardNumber),network=Object.hasOwn(slManualCardNetworks,number)?slManualCardNetworks[number]:'';
 if(!network)throw Error('Enter one of the fictional test card numbers shown below the card.');
 const name=String(x.slTxCardName||'').trim();
 if(!name||name.length>80||!/[\p{L}]/u.test(name)||/[\d\p{Cc}]/u.test(name))throw Error('Enter a valid cardholder name (test name only).');
 if(!slManualCardExpiry(x.slTxCardExpiry))throw Error('Enter a valid, unexpired test expiry date (MM/YY).');
 if(x.slTxCardCvv!=='000')throw Error('For this simulation, enter the fictional CVV 000.');
 return network;
}
function slManualCardFields(expired=false){
 const off=expired?'disabled':'',name=String(view().account?.name||'').slice(0,80);
 return `<div class="sl-tx-method-box sl-manual-card"><h3>Enter your card details</h3><div class="sl-manual-card-preview" aria-hidden="true"><div class="sl-manual-card-top"><strong>BANK CARD</strong><b data-sl-card-network>TEST CARD</b></div><span class="sl-manual-chip"></span><div class="sl-manual-pan" data-sl-card-pan>•••• •••• •••• ••••</div><div class="sl-manual-card-bottom"><div><small>CARDHOLDER NAME</small><span data-sl-card-name>${e(name.toUpperCase()||'CARDHOLDER')}</span></div><div><small>VALID THRU</small><span data-sl-card-expiry>MM/YY</span></div></div></div><p class="sl-manual-notice">Simulation only. Do not enter real card details. No real charge or bank connection.</p><div class="sl-manual-fields"><label class="field">Card number<input name="slTxCardNumber" type="text" inputmode="numeric" maxlength="19" autocomplete="off" spellcheck="false" placeholder="0000 0000 0000 0000" required ${off}></label><p class="sl-manual-examples">Test Visa: 4000 0000 0000 0000<br>Test Mastercard: 5000 0000 0000 0000</p><label class="field">Cardholder name<input name="slTxCardName" type="text" maxlength="80" autocomplete="off" value="${e(name)}" required ${off}></label><div class="sl-manual-field-row"><label class="field">Expiry date<input name="slTxCardExpiry" type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="MM/YY" required ${off}></label><label class="field">CVV<input name="slTxCardCvv" type="password" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="000" required ${off}></label></div><p class="sl-tx-foot">Use a future test expiry date and test CVV 000. The name is editable. Card fields are not sent to the server or saved.</p></div></div>`;
}
function slManualCardInput(f,el){
 const fields=f.elements;if(!fields.slTxCardNumber)return;
 if(el.name==='slTxCardNumber')el.value=el.value.replace(/[^\d]/g,'').slice(0,16).replace(/(.{4})(?=.)/g,'$1 ');
 if(el.name==='slTxCardExpiry'){const digits=el.value.replace(/\D/g,'').slice(0,4);el.value=digits.length>2?digits.slice(0,2)+'/'+digits.slice(2):digits;}
 if(el.name==='slTxCardCvv')el.value=el.value.replace(/\D/g,'').slice(0,3);
 const n=slManualCardDigits(fields.slTxCardNumber.value),network=Object.hasOwn(slManualCardNetworks,n)?slManualCardNetworks[n]:'';
 f.querySelector('[data-sl-card-network]').textContent=network?network.split(' ')[0].toUpperCase():'TEST CARD';
 // Show only known fictional PANs; mask everything else.
 f.querySelector('[data-sl-card-pan]').textContent=network?fields.slTxCardNumber.value:'•••• •••• •••• ••••';
 f.querySelector('[data-sl-card-name]').textContent=fields.slTxCardName.value.trim().toUpperCase()||'CARDHOLDER';
 f.querySelector('[data-sl-card-expiry]').textContent=fields.slTxCardExpiry.value||'MM/YY';
}
document.addEventListener('input',ev=>{const el=ev.target,f=el.closest?.('form[data-form="payment"]');if(f&&el.name?.startsWith('slTxCard'))slManualCardInput(f,el);});

function slFinalBankFields(expired=false,amount=''){
 const off=expired?'disabled':'',banks=Object.keys(slTxBanks);
 return `<div class="sl-tx-method-box sl-final-fpx sl-flow-bank"><p class="sl-flow-eyebrow">Online banking · FPX</p><h3>Which bank would you like to use?</h3><label class="field sl-flow-bank-select">Bank<select name="slTxBank" required ${off}><option value="">Select your bank</option>${banks.map(b=>`<option value="${e(b)}">${e(b)}</option>`).join('')}</select></label><h3 class="sl-flow-account-title">Choose an account.</h3><p class="sl-flow-note">Fictional accounts for this demonstration.</p><div class="sl-flow-accounts">${[['savings','Savings account','0000 0000 0001'],['current','Current account','0000 0000 0002']].map(([v,t,n])=>`<label class="sl-flow-account"><input type="radio" name="slTxBankAccount" value="${v}" ${off}><span><strong>${t}</strong><small>${n}</small></span></label>`).join('')}</div></div>`;
}
function slFinalBankReview(f){}

function slTxPayFields(method,expired=false,amount=''){const off=expired?'disabled':'';if(method==='fpx')return slFinalBankFields(expired,amount);
 if(method==='ewallet'){const phones=slTxSavedPhones(),first=phones[0]?.n||'';
 const brands=[['Touch n Go eWallet','Touch ’n Go','eWallet','tng'],['GrabPay','GrabPay','','grab'],['Boost','Boost','','boost'],['ShopeePay','ShopeePay','','shopee']];
 const format=n=>'+60 '+n.slice(0,2)+' '+n.slice(2,-4)+' '+n.slice(-4);
 return `<div class="sl-tx-method-box sl-wallet-v2"><div class="sl-wallet-group" role="group" aria-label="Choose your e-wallet"><h3>Choose your e-wallet.</h3><div class="sl-wallet-grid">${brands.map(([value,title,sub,brand])=>`<label class="sl-wallet-tile"><input type="radio" name="slTxWallet" value="${e(value)}" required ${off}><span class="sl-wallet-brand sl-wallet-${brand}">${e(title)}${sub?`<small>${e(sub)}</small>`:''}</span><span class="sl-wallet-radio" aria-hidden="true"></span></label>`).join('')}</div></div><div class="sl-wallet-group sl-wallet-number" role="group" aria-label="Mobile number"><h3>Which mobile number?</h3>${phones.map((p,i)=>`<label class="sl-wallet-source"><input type="radio" name="slTxPhoneSource" value="${e(p.n)}" ${i===0?'checked':''} ${off}><span class="sl-wallet-radio" aria-hidden="true"></span><span><strong>${e(format(p.n))}</strong><small>${e(p.label.split(' · ')[0])}${p.label.endsWith('(Default)')?' · Default':''}</small></span></label>`).join('')}<label class="sl-wallet-source"><input type="radio" name="slTxPhoneSource" value="manual" ${first?'':'checked'} ${off}><span class="sl-wallet-radio" aria-hidden="true"></span><span>${phones.length?'Use another number':'Enter your mobile number'}</span></label><div data-sl-wallet-manual ${first?'hidden':''}><label class="field">Mobile number<span class="sl-tx-phone"><span>+60</span><input name="slTxMobile" inputmode="tel" autocomplete="off" maxlength="10" value="${e(first)}" placeholder="123456789" required ${first?'readonly':''} ${off}></span></label><p class="sl-wallet-help">Enter digits only, without the leading 0.</p></div></div><p class="sl-wallet-help">Simulated wallet payment · Format check only.</p></div>`;}
 return slManualCardFields(expired);
}
function slTxValidate(method,x){if(method==='fpx'){if(!Object.hasOwn(slTxBanks,x.slTxBank))throw Error('Choose a bank.');if(!['savings','current'].includes(x.slTxBankAccount))throw Error('Choose a fictional test account.');if(x.slTxBankConsent!=='yes')throw Error('Confirm the simulated payment authorization.');return x.slTxBank;}if(method==='ewallet'){if(!slTxWallets.includes(x.slTxWallet))throw Error('Choose an e-wallet.');const raw=String(x.slTxMobile||'');if(!/^(?:11\d{8}|1[02346789]\d{7})$/.test(raw))throw Error('Enter a valid Malaysian mobile number after +60. Do not include the leading 0.');if(x.slTxPhoneSource!=='manual'&&!slTxSavedPhones().some(p=>p.n===raw&&p.n===x.slTxPhoneSource))throw Error('Choose a saved number or enter another number.');return x.slTxWallet;}if(method==='card')return slManualCardValidate(x);throw Error('Choose a supported test payment method.');}
/* SL_PAYMENT_FLOW_V1 — one shared three-step flow, simulated only. */
function slFlowExpired(f){const c=f.querySelector('[data-payment-clock]');return !c||!Number.isFinite(Number(c.dataset.paymentClock))||Number(c.dataset.paymentClock)<=Date.now();}
function slFlowError(f,message=''){if(message)slShowFormError(f,message,slFormFailureDetails('payment',Error(message)).fields);else slClearFormError(f);}
function slFlowStep(f,step){
 const box=f.querySelector('.sl-purchase-wizard');box.dataset.step=String(step);
 for(const s of box.querySelectorAll('[data-sl-flow-step]'))s.hidden=Number(s.dataset.slFlowStep)!==step;
 for(const s of box.querySelectorAll('[data-sl-flow-progress]')){if(Number(s.dataset.slFlowProgress)===step)s.setAttribute('aria-current','step');else s.removeAttribute('aria-current');}
 const consent=f.elements.slTxBankConsent;consent.checked=false;consent.required=step===3&&f.elements.paymentMethod.value==='fpx';
 slFlowError(f);box.querySelector(`[data-sl-flow-step="${step}"] [data-sl-flow-heading]`)?.focus({preventScroll:true});
 box.scrollIntoView({block:'start'});
}
function slFlowDetails(f,method){
 const panel=f.querySelector('[data-sl-tx-method]');
 if(panel.dataset.method!==method){panel.innerHTML=slTxPayFields(method,slFlowExpired(f));panel.dataset.method=method;}
 slFlowStep(f,2);
}
function slFlowReview(f){
 const x=Object.fromEntries(new FormData(f)),method=x.paymentMethod;
 // Validate the actual entered fields before review. FPX consent is collected on the review page.
 const provider=slTxValidate(method,{...x,slTxBankConsent:method==='fpx'?'yes':x.slTxBankConsent});
 const lines=[['Payment method',paymentMethods.find(([v])=>v===method)?.[1]||''],['Provider',provider]];
 if(method==='fpx'){lines.push(['Account',x.slTxBankAccount==='savings'?'Savings account':'Current account'],['Account number',x.slTxBankAccount==='savings'?'0000 0000 0001':'0000 0000 0002']);}
 else if(method==='card'){lines.push(['Test card','•••• •••• •••• '+slManualCardDigits(x.slTxCardNumber).slice(-4)],['Cardholder',x.slTxCardName],['Expiry date',x.slTxCardExpiry]);}
 else if(method==='ewallet')lines.push(['Mobile number','+60 '+x.slTxMobile]);
 lines.push(['Recipient','SecondLife'],['Amount due',f.querySelector('.payment-amount strong')?.textContent||'']);
 const target=f.querySelector('[data-sl-flow-summary]');target.innerHTML=lines.map(([k,v])=>`<dt>${e(k)}</dt><dd>${e(v)}</dd>`).join('');
 f.querySelector('[data-sl-flow-consent]').hidden=method!=='fpx';
 slFlowStep(f,3);
}
function slTxPayChange(f,el){
 if(el.name==='paymentMethod'){
  if(!paymentMethods.some(([v])=>v===el.value)||slFlowExpired(f))return;
  paymentChoices.set(paymentKey(JSON.parse(f.dataset.args).id),el.value);slFlowDetails(f,el.value);return;
 }
 slFlowError(f);
 if(el.name==='slTxPhoneSource'){const n=f.elements.slTxMobile;n.readOnly=el.value!=='manual';n.value=n.readOnly?el.value:'';const manual=f.querySelector('[data-sl-wallet-manual]');if(manual)manual.hidden=n.readOnly;}
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-sl-flow-next],[data-sl-flow-back]');if(!b)return;
 const f=b.closest('form[data-form="payment"]'),box=f?.querySelector('.sl-purchase-wizard');if(!box)return;
 if(slFlowExpired(f)){slFlowError(f,'Payment time has run out.');return;}
 const step=Number(box.dataset.step);
 if(b.hasAttribute('data-sl-flow-back')){if(step===2){for(const radio of f.querySelectorAll('[name=paymentMethod]'))radio.checked=false;}slFlowStep(f,Math.max(1,step-1));return;}
 if(step===2){try{slFlowReview(f);}catch(err){slFlowError(f,err.message);}}
});
document.addEventListener('submit',ev=>{
 const f=ev.target;if(!f.matches('form[data-form="payment"]'))return;const box=f.querySelector('.sl-purchase-wizard');if(!box)return;
 if(box.dataset.step!=='3'||slFlowExpired(f)){ev.preventDefault();ev.stopImmediatePropagation();slFlowError(f,slFlowExpired(f)?'Payment time has run out.':'Complete the payment details and review before paying.');}
},true);
function paymentForm(o,standalone=false){
 const key=paymentKey(o.id),attempt=paymentAttempts.get(key),expired=paymentExpired(o),off=expired?'disabled':'';
 const clock=`<p class="payment-deadline${expired?' overdue':''}"><span data-payment-clock="${e(o.payDeadline)}" role="timer">${expired?'Payment time has run out.':`Pay within ${paymentCountdown(o.payDeadline)} (by ${e(date(o.payDeadline))})`}</span></p>`;
 const descriptions={fpx:'Pay directly from a bank account.',card:'Use a fictional Visa or Mastercard.',ewallet:'Use your mobile wallet.'};
 const methods=`<div class="sl-flow-methods">${paymentMethods.map(([value,label])=>`<label class="sl-flow-method"><input type="radio" name="paymentMethod" value="${e(value)}" ${off}><span><strong>${e(label)}</strong><small>${e(descriptions[value])}</small></span><span class="sl-flow-chevron" aria-hidden="true">›</span></label>`).join('')}</div>`;
 const failure=attempt?.ok===false?`<div class="alert error" role="alert"><b>Payment failed</b><p>${e(attempt.reason||'Simulated payment declined. Retry before the deadline.')}</p></div>`:'';
 const controls=`<div class="payment-actions"><button type="submit" name="outcome" value="success" class="full" data-pay-label="${e('Pay '+money(o.total))}" ${off}>${e('Pay '+money(o.total))}</button><details class="sl-pay-demo"><summary>Test a declined payment</summary><p class="muted">For coursework testing only.</p><button type="submit" name="outcome" value="declined" class="secondary full" ${off}>Simulate declined payment</button></details></div>`;
 const back=`<button type="button" class="sl-flow-back" data-sl-flow-back ${off}>‹ Back</button>`;
 const body=`<div class="sl-purchase-wizard" data-step="1"><nav class="sl-flow-progress" aria-label="Payment progress">${['Method','Details','Review'].map((v,i)=>`<span data-sl-flow-progress="${i+1}" ${i===0?'aria-current="step"':''}>${i+1}. ${v}</span>`).join('')}</nav>${failure}<section data-sl-flow-step="1"><h2 tabindex="-1" data-sl-flow-heading>How would you like to pay?</h2><p class="sl-flow-note">Choose a payment method to continue.</p>${methods}</section><section data-sl-flow-step="2" hidden><h2 tabindex="-1" data-sl-flow-heading>Payment details.</h2><div data-sl-tx-method></div><div class="sl-flow-nav">${back}<button type="button" class="sl-flow-continue" data-sl-flow-next ${off}>Continue</button></div></section><section data-sl-flow-step="3" hidden><h2 tabindex="-1" data-sl-flow-heading>Review your payment.</h2><div class="sl-flow-total"><span>Amount due</span><strong>${money(o.total)}</strong></div><dl class="sl-flow-summary" data-sl-flow-summary></dl><label class="sl-flow-consent" data-sl-flow-consent hidden><input type="checkbox" name="slTxBankConsent" value="yes" ${off}> <span>I authorize this simulated payment.</span></label>${controls}${back}</section><div class="alert error" role="alert" data-form-error hidden></div><p class="sl-pay-disclosure">Simulated payment. No real money will be charged.</p>${standalone?link('Back to order',path('order',o.id),'ghost full'):''}</div>`;
 return `<div class="sl-polished-pay">${form('payment',`<div class="payment-amount"><span>Amount due</span><strong>${money(o.total)}</strong></div>${clock}${body}`,{id:o.id})}${standalone?'':button('Cancel order','confirm-command',{name:'order.cancel',data:{id:o.id},message:'Cancel this order?'},'danger full')}</div>`;
}

/* Legacy bank-number filler removed: FPX is bank selection only. */
function updatePaymentClock(){for(const el of document.querySelectorAll('[data-payment-clock]')){const deadline=Number(el.dataset.paymentClock),expired=!Number.isFinite(deadline)||deadline<=Date.now();el.textContent=expired?'Payment time has run out.':`Pay within ${paymentCountdown(deadline)} (by ${date(deadline)})`;el.closest('.payment-deadline')?.classList.toggle('overdue',expired||deadline-Date.now()<300000);if(expired){for(const control of el.closest('form').querySelectorAll('button[type=submit],input[name=paymentMethod]'))control.disabled=true;}}}


function paymentReceipt(o){
 const attempt=paymentAttempts.get(paymentKey(o.id)),method=paymentMethods.find(([value])=>value===attempt?.method)?.[1];
 const removed=attempt?.removedUnits??attempt?.removed??0,kept=attempt?.changedLines??attempt?.kept??0,remaining=attempt?.remainingUnits??0;
 const cartNote=attempt?.directPurchase?'Your shopping cart was not changed.':attempt?.ok===true&&!attempt.alreadyPaid?`${removed} purchased item${removed===1?'':'s'} removed from your cart.${remaining?` ${remaining} unpurchased unit${remaining===1?' remains':'s remain'}.`:''}${kept?` ${kept} updated cart line${kept===1?' was':'s were'} left unchanged.`:''}`:'';
 return `<div class="payment-page sl-polished-success"><section aria-label="Payment confirmation"><span class="sl-confirm-check" aria-hidden="true">✓</span><h1>Payment received.</h1><p class="sl-confirm-sub">${o.refund?'See order details for refund information.':o.status==='PAID'&&o.tracking==='PENDING'?'Your order is confirmed. The seller will prepare your shipment.':'Your payment has been recorded.'}</p><p class="sl-confirm-amount">${money(o.total)}</p><dl class="sl-tx-receipt"><dt>Order number</dt><dd>${e(o.id)}</dd><dt>Paid with</dt><dd>${method?e(method+(attempt?.provider?' · '+attempt.provider:'')):'Not retained by this simulator'}</dd><dt>Paid at (MYT)</dt><dd>${o.paidAt?e(malaysiaDate(o.paidAt)):'Not recorded'}</dd></dl>${cartNote?`<p class="sl-confirm-cart">${e(cartNote)}</p>`:''}<div class="payment-receipt-actions">${link('View order',path('order',o.id))}${link('Continue shopping',home(),'secondary')}${link('All orders',path('orders'),'ghost')}</div><p class="sl-pay-disclosure">Simulated payment. No real money was charged.</p></section></div>`;
}


async function submitPayment(o,method,success,provider){if(!o||o.status!=='AWAITING_PAYMENT'||paymentExpired(o))throw Error('Order is no longer payable. Refresh your orders.');if(!paymentMethods.some(([value])=>value===method))throw Error('Choose a payment method.');const key=paymentKey(o.id);paymentChoices.set(key,method);const result=await command('payment',{id:o.id,success});paymentAttempts.set(key,{...result,method,provider});if(result?.ok===true){go(path('pay',o.id));}else{render();if(!document.querySelector('form[data-form="payment"] .alert.error[role="alert"]:not([hidden])'))toast(result?.reason||'Simulated payment declined','error');}}


/* SL_ORDER_LAYOUT_V1 — buyer order overview and separate payment route */
function slOrderItems(o){return (o.lines||[]).map(l=>`<div class="sl-order-item"><div class="sl-order-thumb">${product(l.productId)?photo(product(l.productId)):'<span class="muted">Photo unavailable</span>'}</div><div class="sl-order-item-copy"><strong>${e(l.title)}</strong><small>Qty ${e(l.qty)}</small></div><strong class="sl-order-line-price">${money(l.unitPrice*l.qty)}</strong></div>`).join('');}
function slOrderDelivery(o){const c=o.shippingContact;return `<section class="sl-order-delivery"><h2>Delivery address.</h2>${c?.fullAddress?`<p><strong>${e(c.name||'Not recorded')}</strong></p><p>${e(c.phone||'Not recorded')}</p><p>${e(c.fullAddress)}</p>`:`<p>${e(o.address||'Not recorded')}</p>`}</section>`;}
function slOrderOverview(o){const cancelled=o.status==='CANCELLED',expired=!cancelled&&paymentExpired(o),pending=!cancelled&&!expired;const reason=cancelled?(o.cancelReason==='PAYMENT_TIMEOUT'?'The payment deadline passed. This order was cancelled.':'This order is no longer active.'):expired?'The payment deadline has passed. Refresh your orders to see the latest status.':'Complete payment to confirm your order.';return `<div class="sl-order-overview">${link('‹ My orders',path('orders'),'ghost')}<div class="sl-order-head"><p class="sl-order-kicker">Order ${e(o.id)}</p><h1>${cancelled?'Your order was cancelled.':expired?'Payment time has expired.':'Your order is awaiting payment.'}</h1><p>${e(reason)}</p></div><div class="sl-order-layout"><div class="sl-order-left"><section class="sl-order-products"><h2>Your items.</h2>${slOrderItems(o)}</section>${slOrderDelivery(o)}</div><div role="complementary" class="sl-order-side"><h2>Order summary.</h2><p class="sl-order-meta">${e(account(o.sellerId)?.name||'Seller')}</p><dl><dt>Items</dt><dd>${money(o.subtotal??o.total)}</dd>${o.shipping!=null?`<dt>Shipping</dt><dd>${money(o.shipping)}</dd>`:''}<dt class="sl-order-total">${pending?'Amount due':'Order total'}</dt><dd class="sl-order-total">${money(o.total)}</dd></dl>${pending?`<p class="sl-order-meta">Pay by ${e(date(o.payDeadline))}</p>${link('Continue to payment',path('pay',o.id),'full')}`:link('Continue shopping',home(),'full')}${pending?button('Cancel order','confirm-command',{name:'order.cancel',data:{id:o.id},message:'Cancel this order?'},'ghost full'):link('View all orders',path('orders'),'ghost full')}${cancelled?link('Return to cart',path('cart'),'ghost full'):''}</div></div></div>`;}
function slOrderPaymentPage(o){return `<div class="sl-order-payment">${link('‹ Back to order',path('order',o.id),'ghost')}<div class="sl-order-head"><p class="sl-order-kicker">Order ${e(o.id)}</p><h1>Complete your payment.</h1><p>Choose how you would like to pay for your order.</p></div><div class="sl-order-payment-layout"><div class="sl-order-payment-main">${paymentForm(o,true)}</div><div role="complementary" class="sl-order-side sl-order-payment-summary"><h2>Your order.</h2><p class="sl-order-meta">${e(account(o.sellerId)?.name||'Seller')}</p>${slOrderItems(o)}<details><summary>Delivery address</summary>${slOrderDelivery(o)}</details>${button('Cancel order','confirm-command',{name:'order.cancel',data:{id:o.id},message:'Cancel this order?'},'ghost full')}</div></div></div>`;}

function orderDetail(id,pay=false){const o=view().orders.find(o=>o.id===id);if(!pay&&view().role==='BUYER'&&o&&['PAID','COMPLETED'].includes(o.status))return classicBuyerOrder(o);if(!o)return empty('Order not found');if(!pay||view().role!=='BUYER'){if(view().role==='BUYER'&&!o.refund&&['AWAITING_PAYMENT','CANCELLED'].includes(o.status))return slOrderOverview(o);return title('Order '+id)+orderBody(o);}if(['PAID','COMPLETED'].includes(o.status))return paymentReceipt(o);const heading=title('Pay for your order',o.id+' · '+(account(o.sellerId)?.name||'Seller'));if(o.status==='AWAITING_PAYMENT')return paymentExpired(o)?slOrderOverview(o):slOrderPaymentPage(o);if(o.status==='CANCELLED'&&!o.refund)return slOrderOverview(o);const msg=o.cancelReason==='PAYMENT_TIMEOUT'?'Payment time has run out. This order expired.':o.status==='CANCELLED'?'This order was cancelled.':'This order is no longer payable.';return `<div class="payment-page">${heading}<p class="alert error" role="alert">${e(msg)}</p>${card(`<div class="payment-amount"><span>Amount due</span><strong>${money(o.total)}</strong></div>`,'payment-card')}${link('Back to order',path('order',o.id),'ghost full')}</div>`;}


/* SL_DISCOUNT_ADMIN_DELIVERY_V1 */
function slAdminAdvance(o){if(!view().admin||o.status!=='PAID'||!String(o.trackingNumber||'').startsWith('SL-DEMO-')||!['SHIPPED','IN_TRANSIT'].includes(o.tracking))return '';const next=o.tracking==='SHIPPED'?'In transit':'Delivered';return button('Advance to '+next,'confirm-command',{name:'delivery.admin.advance',data:{id:o.id,expected:o.tracking},message:'Advance this simulated shipment to '+next+'? Buyer receipt confirmation is still required.'},'secondary sl-admin-advance');}

function slAdminOriginalOrderBody(o){const v=view();let actions='';if(v.role==='BUYER'){if(o.status==='AWAITING_PAYMENT')actions=paymentForm(o);if(o.status==='PAID'&&o.tracking==='DELIVERED')actions+=button('Confirm receipt','command',{name:'delivery.receipt',data:{id:o.id}});if(o.status==='COMPLETED')actions+=button('Write / edit review','review-form',{id:o.id});}if(v.seller&&o.status==='PAID'&&o.tracking==='CANCELLED')actions+='<p class="alert">This shipment was cancelled. Open a dispute if assistance is required.</p>';if(v.seller&&o.status==='PAID'&&o.tracking==='PENDING')actions+=form('ship',select('Courier company','courier',[['','Choose a courier'],...COURIERS],COURIERS.includes(o.courier)?o.courier:'','required')+`<p class="muted">A unique simulated tracking number is generated automatically when you ship.</p>${submit('Ship order')}`,{id:o.id})+(o.courier?button('Cancel delivery','confirm-command',{name:'delivery.cancel',data:{id:o.id},message:'Cancel delivery?'},'danger'):'');if(!v.admin&&['PAID','COMPLETED'].includes(o.status))actions+=button('Open dispute','case-form',{caseType:'ORDER_DISPUTE',orderId:o.id},'secondary');if(v.admin)actions+=slAdminAdvance(o);if(v.admin&&o.refund&&!refundProcessed(o))actions+=button('Simulate refund processing','confirm-command',{name:'refund',data:{id:o.id},message:'Process the approved simulated refund and any additional compensation?'});return card(`<h2>${e(o.id)}</h2><div class="row">${chip(o.status)}${chip(o.tracking)}</div><hr>${o.lines.map(l=>`<p>${e(l.title)} × ${l.qty} — ${money(l.unitPrice*l.qty)}</p>`).join('')}<p class="price">${money(o.total)}</p>${contactBlock('Shipping information',o.shippingContact,o.address)}${v.seller||v.admin?contactBlock('Dispatch information (at order creation)',o.dispatchAddress):''}<p>Courier: ${e(o.courier||'—')} · ${e(o.trackingNumber||'—')}</p>${o.refund?`<strong>${refundProcessed(o)?'Refund processed':'Refund authorised'}</strong>${payoutDetails(o)}`:''}${o.status==='CANCELLED'&&v.role==='BUYER'?`<p class="muted">Stock is released after cancellation. Unchanged cart quantities remain. If a checkout reports a stale revision, use Refresh price.</p>${link('Return to cart',path('cart'),'secondary')}`:''}<h3>Tracking timeline</h3>${data.events.filter(x=>x.orderId===o.id).map(x=>`<p>${e(String(x.type).replaceAll('_',' '))} · ${e(date(x.at))}</p>`).join('')}<hr><div class="stack">${actions}</div>`);}


function reviews(){return title('Reviews')+card(table(['Order','Rating','Review','Actions'],view().orders.filter(o=>o.status==='COMPLETED').map(o=>{const r=data.reviews.find(r=>r.orderId===o.id&&r.reviewerId===view().id&&!r.removed);return[e(o.id),r?e(r.rating)+' / 5':'—',e(r?.text||''),button(r?'Edit':'Write review','review-form',{id:o.id},'secondary')+(r?button('Remove','confirm-command',{name:'review.remove',data:{id:o.id},message:'Remove review?'},'danger'):'')];})));}


function payoutDetails(o){const r=o.refund;if(!r)return '';const principal=r.refundAmount??r.amount,extra=r.compensationAmount??0;return `<p>${money(r.amount)} · ${e(r.reason||'')}</p>${extra>0?`<p>Original payment refund: ${money(principal)}</p><p>Additional simulated compensation: ${money(extra)}</p>`:''}`;}


function openResolve(a){


  const c=view().cases.find(x=>x.id===a.id);if(!c)return;


  const o=view().orders.find(x=>x.id===c.orderId),dispute=(c.caseType||c.type)==='ORDER_DISPUTE',paid=Number(o?.paidAmount??o?.total??0);


  const eligible=dispute&&o&&['PAID','COMPLETED'].includes(o.status)&&o.paymentStatus==='SUCCESS'&&!o.refund&&paid>0;


  const max=eligible?maxPayoutCents(paid):0;


  const note=`<label class="field">Decision note<textarea name="note" required maxlength="120" placeholder="Reason for this decision"></textarea><small data-note-budget>Keep your decision concise.</small></label>`;


  let payout='';


  if(dispute){payout=`<p>Original payment: <strong>${money(paid)}</strong></p>`;


    if(eligible){payout+=`<div data-payout data-paid="${e(paid)}"><p>Maximum total payout: <strong>${money(max/100)}</strong> (3× payment, subject to amount limit)</p>${select('Payout option','payoutPreset',[['0','No payout'],['0.5','50% refund'],['1','Full refund'],['2','Double total payout'],['3','Triple total payout'],['custom','Custom amount']],'0')}${moneyField('Total payout (RM)','refund',0,0,max/100,true)}<div class="summary" data-payout-breakdown></div><p class="muted">Simulated only. Total payout includes the refund plus any extra seller-funded compensation. One payout per order.</p></div>`;}


    else payout+=`<p class="muted">${o?.refund?'A payout is already authorised or processed for this order.':'Only successfully paid, unrefunded orders are eligible.'} You can still resolve the case without another payout.</p>`;


  }


  modal('Resolve case',form('resolve',note+payout+'<div class="alert error" data-form-error hidden></div>'+submit('Resolve case'),a));const f=dialog.querySelector('form');paintPayout(f);


}


function paintPayout(f){


  const block=f.querySelector('[data-payout]'),amount=f.elements.refund?moneyCents(f.elements.refund.value):0,paid=block?Math.round(Number(block.dataset.paid)*100):0;


  if(block){const breakdown=block.querySelector('[data-payout-breakdown]');breakdown.innerHTML=amount===null?'<p>Enter a valid amount.</p>':`<p>Refund: ${money(Math.min(paid,amount)/100)}</p><p>Additional compensation: ${money(Math.max(0,amount-paid)/100)}</p><strong>Total to buyer: ${money(amount/100)}</strong>`;}


  const note=f.elements.note,base={note:note.value.trim(),refund_amount:centsText(amount??0)};if(amount>paid&&block)base.compensated=true;


  const used=JSON.stringify(base).length,empty=JSON.stringify({...base,note:''}).length;


  note.setCustomValidity(used>120?'Decision note is too long for this payout record. Shorten the note.':'');


  f.querySelector('[data-note-budget]').textContent=`Decision note capacity: about ${120-empty} plain characters (${Math.max(0,120-used)} remaining; quotation marks may use more space).`;


}


function caseAction(c,v){if(v.admin&&c.status==='OPEN')return button('Resolve','resolve-form',{id:c.id});if(!v.admin&&c.reporterId===v.id&&c.status==='OPEN')return button('Withdraw','confirm-command',{name:'case.withdraw',data:{id:c.id},message:'Withdraw this case?'},'secondary');const o=v.orders.find(o=>o.id===c.orderId),r=o?.refund;return e(c.resolution||'')+(v.admin&&r?.caseId===c.id&&!refundProcessed(o)?`<p>${money(r.amount)} authorised</p>${button('Process payout','confirm-command',{name:'refund',data:{id:o.id},message:'Process the approved simulated payout of '+money(r.amount)+'?'})}`:'');}


function cases(){const v=view();return title(v.admin?'Reports & disputes':'Cases')+(!v.admin?button('Create case','case-form',{},'secondary'):'')+card((view().admin?((h,r)=>adminRows(h,r,'cases')):view().seller?((h,r)=>slSellerRows(h,r,'cases')):table)(['Case','Type','Subject','Details','Status','Actions'],v.cases.filter(c=>!sellerMenuFilter()||c.status===sellerMenuFilter()).map(c=>[e(c.id),e(c.caseType||c.type),e(c.orderId||c.productId||c.subjectId),e(c.details),chip(c.status),caseAction(c,v)])));}


function overview(){const v=view();if(v.admin)return adminOverview(v);if(v.seller&&!v.admin)return sellerOverview(v);const orders=v.orders,paid=orders.filter(o=>['PAID','COMPLETED'].includes(o.status));const metrics=[['Sales / transaction volume',money(salesTotals(paid).net)],['Pending offers',v.offers.filter(o=>offerStatus(o)==='PENDING').length],['Ready to ship',orders.filter(o=>o.status==='PAID'&&o.tracking==='PENDING').length],['Open cases',v.cases.filter(c=>c.status==='OPEN').length]];return title(v.admin?'Admin overview':'Seller overview')+(!v.admin?card(`<div class="row between"><div><h2>Your seller rating</h2>${sellerRating(v.account)}${v.account.reviewCount?`<p>${link('View received reviews',path('seller-reviews',v.id),'ghost')}</p>`:''}</div>${button('New listing','listing-form')}</div>`):'')+`<div class="grid metrics">${metrics.map(([l,x])=>card(`<small>${e(l)}</small><p class="metric">${e(x)}</p>`)).join('')}</div><h2 style="margin-top:20px">Recent transactions</h2>`+card(table(['Order','Total','Status','Action'],[...orders].sort((a,b)=>b.createdAt-a.createdAt).slice(0,6).map(o=>[e(o.id),money(o.total),chip(o.status),button('View','order-view',{id:o.id},'secondary')])));}


function sellerOverview(v){


  const orders=v.orders,paid=orders.filter(o=>['PAID','COMPLETED'].includes(o.status));


  const metrics=[['Sales / transaction volume',money(salesTotals(paid).net),'earnings','View sales summary'],['Pending offers',v.offers.filter(o=>offerStatus(o)==='PENDING').length,'offers','View offers'],['Ready to ship',orders.filter(o=>o.status==='PAID'&&o.tracking==='PENDING').length,'delivery','Manage delivery'],['Open cases',v.cases.filter(c=>c.status==='OPEN').length,'cases','View cases']];


  return `<div class="seller-overview"><section class="seller-hero"><div><small>SECOND LIFE / SELLER WORKPLACE</small><h1>Overview.</h1><p>Welcome back, ${e(v.account.name)}.</p></div><div class="seller-hero-logo">${storeLogo()}</div><div class="seller-hero-actions"><h2>Great tech.<br>New opportunities.</h2>${button('Create listing +','listing-form',{},'seller-primary')}${link('Manage listings →',path('listings'),'seller-text-link')}</div></section><section aria-label="Seller performance"><h2 class="seller-section-title">Your business. <span>At a glance.</span></h2><div class="seller-metrics">${metrics.map(([label,value,target,action])=>`<a data-nav href="${path(target)}" class="seller-metric"><small>${e(label)}</small><strong>${e(value)}</strong><span>${e(action)} →</span></a>`).join('')}</div></section><div class="seller-rating-card"><div><small>YOUR REPUTATION</small><h2>Your seller rating</h2>${sellerRating(v.account)}</div>${link('View received reviews →',path('seller-reviews',v.id),'seller-text-link')}</div><section id="seller-recent-transactions" class="catalog-section seller-order-shelf"><div class="row between seller-section-heading"><h2 class="seller-section-title">Recent transactions. <span>Stay up to date.</span></h2><div class="seller-order-tools">${link('View all orders →',path('orders'),'seller-text-link')}<div class="shelf-controls"><button type="button" data-shelf-prev aria-label="Previous orders">‹</button><button type="button" data-shelf-next aria-label="Next orders">›</button></div></div></div>${orders.length?`<div class="catalog-series-grid seller-order-track" tabindex="0" aria-label="Recent orders, scroll horizontally">${[...orders].sort((a,b)=>b.createdAt-a.createdAt).map(o=>`<button type="button" class="catalog-series-card seller-order-card" data-action="order-view" data-args="${e(JSON.stringify({id:o.id}))}" aria-label="View order ${e(o.id)}"><span class="seller-order-top"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="4" y="7" width="16" height="15" rx="3"/><path d="M8 8V5a4 4 0 0 1 8 0v3"/></svg>${chip(o.status)}</span><small>Order number</small><strong class="seller-order-id">${e(o.id)}</strong><small>Total amount</small><strong class="seller-order-amount">${money(o.total)}</strong><span class="seller-order-link">View order →</span></button>`).join('')}</div>`:empty('No recent transactions')}</section></div>`;


}


function salesSummary(){const orders=view().orders.filter(o=>['PAID','COMPLETED'].includes(o.status)&&(o.paymentStatus===undefined||['SUCCESS','REFUNDED'].includes(o.paymentStatus)));const totals=salesTotals(orders);return title('Sales summary','Simulated order transactions, not a withdrawable wallet.')+card('<p class="muted">SecondLife uses simulated payments and refunds. No actual balance is held and withdrawals are not supported.</p>')+`<div class="grid metrics">${[['Gross payments',totals.gross],['Refunds processed',totals.refunded],['Extra compensation processed',totals.compensated],['Net sales',totals.net],['Completed net sales',totals.completed],['Paid orders awaiting completion',totals.pending]].map(([label,value])=>card(`<small>${e(label)}</small><p class="metric">${money(value)}</p>`)).join('')}</div><h2 id="seller-sales-history" style="margin-top:20px">Transaction history</h2>`+card((view().seller&&!view().admin?((h,r)=>slSellerRows(h,r,'sales')):table)(['Order','Gross','Refund','Extra compensation','Net','Status','Actions'],[...orders].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).map(o=>{const r=refundProcessed(o)?Number(o.refund.refundAmount??o.refund.amount):0,extra=refundProcessed(o)?Number(o.refund.compensationAmount??0):0;return [e(o.id),money(o.total),money(r),money(extra),money(Number(o.total)-r-extra),chip(o.status),button('View','order-view',{id:o.id},'secondary')];})));}


function listings(){if(view().seller&&!view().admin)return slSellerCards();if(view().admin)return adminListingCards();const v=view(),items=data.products.filter(p=>(v.admin||p.sellerId===v.id)&&(!sellerMenuFilter()||(!p.enabled?'Disabled':p.stock===0?'SOLD':'ACTIVE')===sellerMenuFilter()));return title(v.admin?'Listings':'My listings')+(!v.admin?button('New listing','listing-form'):'')+card(table(['Product','Seller','Price','Stock','Status','Actions'],items.map(p=>[`<div class="row"><div class="thumb">${photo(p)}</div>${e(p.title)}</div>`,e(account(p.sellerId)?.name||p.sellerId),money(p.price),`${p.stock} (${p.reserved} reserved)`,chip(!p.enabled?'Disabled':p.stock===0?'SOLD':'ACTIVE'),v.admin?button(p.enabled?'Disable':'Restore','confirm-command',{name:'listing.moderate',data:{id:p.id,enabled:!p.enabled},message:'Change listing availability?'},'secondary'):button(p.stock===0?'Restock / edit':'Edit','listing-form',{id:p.id},'secondary')])));}


function users(){return title('Users')+card((view().admin?((h,r)=>adminRows(h,r,'users')):table)(['Name','Email','Role','Status','Actions'],data.accounts.map(a=>[e(a.name),e(a.email),e(a.role==='SELLER'?'Buyer + Seller':a.role),chip(a.status),a.role==='ADMIN'?'Admin account':button(a.status==='ACTIVE'?'Suspend':'Restore','confirm-command',{name:'account.status',data:{id:a.id,status:a.status==='ACTIVE'?'SUSPENDED':'ACTIVE'},message:'Change account status? This affects both workplaces.'},'secondary')])));}


function slAdminOriginalCategories(){return title('Categories')+card('<h2>Electronics categories</h2><p class="muted">Create any missing standard categories without changing or deleting existing products.</p>'+button('Initialize standard categories','command',{name:'catalog.setup',data:{}},'secondary'))+card(form('category',field('Category name','name','','required maxlength="100"')+submit('Add category')))+card((view().admin?((h,r)=>adminRows(h,r,'categories')):table)(['Category','Actions'],data.categories.map(c=>[e(c),catalogData.categories.includes(c)?'<span class="muted">Standard catalogue</span>':button('Rename','category-form',{old:c},'secondary')+button('Delete','confirm-command',{name:'category.delete',data:{name:c},message:'Delete category?'},'danger')])));}


function settings(){if(view().admin)return adminSettings();const s=data.settings;return title('Settings')+card('<p class="muted">These shared settings apply to newly created orders, offers and shipments. Existing deadlines are not changed. New shipping estimates are set by the server mode. Normal shipments take hours; a local development server may enable accelerated demo shipments. The legacy delivery delay setting is retained for older clients only.</p>'+form('settings',field('Payment timeout (minutes)','paymentMinutes',s.paymentMinutes,'type="number" min="1" max="1440" required')+field('Offer expiry (hours)','offerHours',s.offerHours,'type="number" min="1" max="168" required')+field('Initial delivery delay cap (seconds)','cooldownSeconds',s.cooldownSeconds,'type="number" min="1" max="86400" required')+submit('Save settings')));}


function openAddress(id,fromCheckout=false){const a=data.addresses.find(a=>a.id===id)||{name:view().account.name};modal(id?'Edit address':'Add address',form('address',addressFields(a)+check('Use as my default shipping address','isDefault',a.isDefault)+'<div class="alert error" data-form-error hidden></div>'+submit(fromCheckout?'Save and use address':'Save address'),{id,fromCheckout}));updateAddressFields(dialog.querySelector('form'));}


function refreshListingPhoto(f){const m=f.elements.catalogModel?.value, color=f.elements.catalogColor?.value||'', url=f.elements.imageUrl.value;f.querySelector('#listing-preview').innerHTML=(m?systemPhoto(m,color):'')+(validPhoto(url)?`<h3>Actual product photo</h3>${actualPhoto({imageUrl:url})}`:'');f.querySelector('button[type=submit]').disabled=!!f.elements.modelId&&!validPhoto(url);}


function slSellerLegacyListing(id){const p=product(id)||{};modal(id?'Edit listing':'New listing',form('listing',`<div id="listing-preview">${photo(p)}</div><label class="field">Actual product photo (optional for catalogue listings)<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label><p id="photo-status" class="muted">${p.imageUrl?'Current actual photo retained':'Optional for catalogue listings. Legacy listings require a photo.'}</p><input type="hidden" name="imageUrl" value="${e(p.imageUrl||'')}"><input type="hidden" name="uploadToken" value="">`+listingCatalogFields(p)+slDiscountFields(p)+field('Stock','stock',p.stock??1,`type="number" min="${id?(p.reserved||0):1}" step="1" required`)+select('Condition','condition',catalogConditions,normalizedCondition(p.condition)||'Good')+area('Description','desc',p.desc)+(id&&!p.enabled?'<p class="muted">Disabled listing: only Admin can restore availability.</p>':check('Listing enabled','enabled',p.enabled??true))+`<button type="submit" ${id&&!p.catalog&&!validPhoto(p.imageUrl)?'disabled':''}>${id?'Save listing':'Publish listing'}</button>`,{id}));}


function openCase(a){const v=view();const types=['ORDER_DISPUTE','PRODUCT_REPORT','USER_REPORT'];const selectedType=a.caseType||'ORDER_DISPUTE';const eligible=v.orders.filter(o=>['PAID','COMPLETED'].includes(o.status));modal('Create case',form('case',select('Case type','caseType',types,selectedType)+`<div data-case-target>${caseTarget(selectedType,a)}</div>`+area('Describe the problem','details')+submit('Submit case')));}


function caseTarget(type,a={}){if(type==='ORDER_DISPUTE')return select('Order','target',[['','Choose order'],...view().orders.filter(o=>['PAID','COMPLETED'].includes(o.status)).map(o=>[o.id,o.id+' — '+o.lines.map(l=>l.title).join(', ')])],a.orderId,'required');if(type==='PRODUCT_REPORT')return select('Product','target',[['','Choose product'],...data.products.filter(p=>p.sellerId!==view().id).map(p=>[p.id,p.title])],a.subjectId,'required');return select('User','target',[['','Choose user'],...data.accounts.filter(u=>u.id!==view().id).map(u=>[u.id,u.name])],a.subjectId,'required');}


function showOrder(id){const o=view().orders.find(o=>o.id===id);if(!o)return; if(view().role==='BUYER')go(path('order',id));else modal('Order details',orderBody(o));}


async function withAction(fn){if(busy)return;setBusy(true);try{await flushCartEdits();await fn();}catch(err){if(err instanceof ApiError&&err.status===401)logout();toast(err.message||'Operation failed','error');}finally{setBusy(false);}}


async function perform(name,payload){const removedProduct=name==='cart.delete'?cartLines().find(l=>l.id===payload.id)?.productId:null;const result=await command(name,payload);if(removedProduct&&result?.ok!==false){delete chosen[removedProduct];purchaseQty.delete(payload.id);selected.delete(payload.id);}closeDialog();render();if(name==='deactivate'){logout();return;}toast(result?.ok===false?result.reason||'Operation unsuccessful':(name==='case.resolve'&&payload.refund>0?'Payout authorised. Process it from Cases or Orders.':name==='refund'?'Simulated payout processed.':'Changes saved'),result?.ok===false?'error':'');return result;}


root.addEventListener('error',ev=>{if(ev.target instanceof HTMLImageElement){const p=ev.target.parentElement;ev.target.remove();p.textContent='No photo available';}},true);dialog.addEventListener('error',ev=>{if(ev.target instanceof HTMLImageElement){const p=ev.target.parentElement;ev.target.remove();p.textContent='No photo available';}},true);


document.addEventListener('click',ev=>{const nav=ev.target.closest('a[data-nav]');if(nav&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&ev.button===0){ev.preventDefault();go(nav.getAttribute('href'));return;}const b=ev.target.closest('button[data-action]');if(!b||b.disabled)return;const action=b.dataset.action,a=JSON.parse(b.dataset.args||'{}');if(action==='sl-wish-toggle'){slWishSet(a.id);return;}if(busy&&action!=='close')return;switch(action){case 'auth-tab':authTab=a.tab;registrationDraft=null;registrationStep=1;slRegAddress=null;slLoginEmail='';slLoginStep=0;render();return;case 'sl-login-back':slLoginStep=0;render();return;case 'register-back':if(registrationStep===3)slSaveAddress();registrationStep=Math.max(1,registrationStep-1);render();return;case 'menu':document.querySelector('aside')?.classList.toggle('open');return;case 'navigate':if(hasCartEdits())void withAction(()=>go(a.url));else go(a.url);return;case 'close':closeDialog();return;case 'logout':if(hasCartEdits())void withAction(()=>logout());else logout();return;case 'refresh':if(!data&&sessionToken()&&!refreshing){loading=true;error='';render();}void refresh(true);return;case 'reset-filter':filters={q:'',category:'',condition:'',min:'',max:'',sort:''};render();return;case 'cart-tab':cartTab='ACTIVE';render();return;case 'category-jump':document.getElementById(categorySlug(a.category))?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});return;case 'series-select':{const f=seriesSelections.get(a.key);if(!f)return;if(a.field==='model'){if(f.model!==a.value){f.model=a.value;f.storage='';f.color='';f.condition='';f.conditionChosen=false;}}else if(a.field==='storage'){if(f.storage!==a.value){f.storage=a.value;f.color='';f.condition='';f.conditionChosen=false;}}else if(a.field==='color'){if(f.color!==a.value){f.color=a.value;f.condition='';f.conditionChosen=false;}}else if(a.field==='condition'){f.condition=a.value;f.conditionChosen=true;}render();return;}case 'clear-selected-offer':delete chosen[a.id];render();return;case 'classic-order-tab':classicOrderTab=a.tab;render();return;case 'classic-order-clear':rowFilter='';render();return;case 'clear-order-filter':rowFilter='';render();return;case 'start-selling':sellingForm();return;case 'address-form':openAddress(a.id);return;case 'checkout-address':openAddress(undefined,true);return;case 'own-listing':toast('You cannot buy or make an offer on your own listing.','error');return;case 'offer-form':{const p=product(a.id);if(!p)return;slOfferDialog(p,a.id);return;}case 'order-view':showOrder(a.id);return;case 'review-form':{const r=data.reviews.find(r=>r.orderId===a.id&&r.reviewerId===view().id&&!r.removed);modal('Review',form('review',select('Rating','rating',[1,2,3,4,5],r?.rating||5)+area('Review','text',r?.text)+`<div class="row">${submit('Save review')}${r?button('Delete review','confirm-command',{name:'review.remove',data:{id:a.id},message:'Delete your rating and written review?'},'danger'):''}</div>`,a));return;}case 'case-form':openCase(a);return;case 'resolve-form':openResolve(a);return;case 'listing-form':openListing(a.id);return;case 'category-form':modal('Rename category',form('category',field('Category name','name',a.old,'required maxlength="100"')+submit('Rename'),a));return;case 'confirm-command':{const current=epoch;if(document.querySelector('.confirm-dialog'))return;void confirmAction(a.message).then(accepted=>{if(accepted&&current===epoch)void withAction(()=>perform(a.name,a.data));});return;}}


void withAction(async()=>{switch(action){case 'switch':await auth('/api/auth/switch-workspace',{mode:a.mode,includeState:true});break;case 'command':case 'confirm-command':await perform(a.name,a.data);break;case 'cart-add':await perform('cart.add',{id:a.id,qty:productChoice(a.id)});break;case 'buy-now':startDirect(a.id,a.qty??productChoice(a.id));break;case 'cart-qty':{const l=cartLines().find(l=>l.id===a.id);if(l)stageCartQty(l,a.qty);break;}case 'use-offer':{const o=view().offers.find(o=>o.id===a.id);if(!o||offerStatus(o)!=='ACCEPTED'||o.usedBy)throw Error('Offer is unavailable');const existing=cartLines().find(l=>l.productId===o.productId);await command(existing?'cart.move':'cart.add',existing?linePayload(existing,{status:'ACTIVE'}):{id:o.productId,qty:1});chosen[o.productId]=o.id;go(path('cart'));toast('Offer selected for checkout');break;}case 'register-delivery':{const f=b.closest('form');if(!f.reportValidity())return;const x=Object.fromEntries(new FormData(f));await perform('delivery.register',{id:a.id,courier:x.courier,tracking:x.tracking});break;}}});});


document.addEventListener('change',ev=>{const el=ev.target;const af=el.closest('form');if(el.matches('[data-series-filter]')){const f=seriesSelections.get(el.dataset.seriesFilter);if(f){f[el.name]=el.value;render();}return;}if(af?.dataset.form==='listing'&&['catalogCategory','catalogSeries','catalogModel'].includes(el.name)){updateListingCatalog(af,el.name);return;}if(af?.dataset.form==='listing'&&el.name==='catalogStorage'){const m=catalogData.models.find(v=>v.id===af.elements.catalogModel?.value);if(m?.allowed){if(!m.allowed[el.value]?.includes(af.elements.catalogColor?.value))af.elements.catalogColor.value='';updateListingCatalog(af,el.name);return;}}if(af?.dataset.form==='listing'&&['catalogColor','catalogStorage'].includes(el.name)){refreshListingPhoto(af);return;}if(af?.dataset.form==='resolve'&&el.name==='payoutPreset'){const amount=af.elements.refund;if(el.value!=='custom'){amount.value=centsText(presetPayoutCents(af.querySelector('[data-payout]').dataset.paid,el.value));validateMoneyField(amount);}paintPayout(af);return;}if(af?.dataset.form==='payment'){const box=af.querySelector('[data-form-error]');if(box)box.hidden=true;slTxPayChange(af,el);return;}if(af?.dataset.form==='checkout'&&el.name==='address'){checkoutAddress=el.value;af.querySelector('button[type=submit]').disabled=!deliveryAddressChoice(data.addresses,checkoutAddress);return;}if(af?.querySelector('[data-address-fields]')){if(el.name==='addressId'){const fs=af.querySelector('[data-new-dispatch]');fs.hidden=!!el.value;fs.disabled=!!el.value||af.dataset.slSellingStep==='1';return;}if(['state','district','city','postcode'].includes(el.name)){resetUnlistedConfirmation(af);syncAddressChoice(af,el.name);}updateAddressFields(af);}if(el.matches('[data-select]')){const l=visibleCartLine(el.closest('[data-cart-row]'));if(!l)return;if(el.checked){selected.add(l.id);if(!purchaseQty.has(l.id))purchaseQty.set(l.id,buyQty(l));}else selected.delete(l.id);paintCart();return;}if(el.name==='caseType'){el.closest('form').querySelector('[data-case-target]').innerHTML=caseTarget(el.value);return;}if(el.name==='photo'&&el.files?.length){const f=el.closest('form'),status=f.querySelector('#photo-status'),submitButton=f.querySelector('button[type=submit]');if(busy)return;const previous=f.elements.imageUrl.value;submitButton.disabled=true;status.textContent='Uploading…';void withAction(async()=>{try{const result=await uploadPhoto(el.files[0]);f.elements.imageUrl.value=result.imageUrl;f.elements.uploadToken.value=result.uploadToken;refreshListingPhoto(f);status.textContent='Actual photo uploaded';}catch(err){status.textContent=err.message;status.setAttribute('role','alert');submitButton.disabled=!!f.elements.modelId&&!validPhoto(previous);if(err instanceof ApiError&&err.status===401)throw err;}});}});


document.addEventListener('input',ev=>{const f=ev.target.closest('form');if(f?.querySelector('[data-address-fields]')){const picker=ev.target.closest('[data-address-picker]');if(picker){const kind=ev.target.name;resetUnlistedConfirmation(f);if(kind==='district'){f.elements.city.value='';f.elements.postcode.value='';}else if(kind==='city'){f.elements.postcode.value='';}else if(kind==='postcode'&&/^\d{5}$/.test(ev.target.value))syncAddressChoice(f,'postcode');showAddressPicker(picker);}updateAddressFields(f);}});


document.addEventListener('submit',ev=>{const f=ev.target;if(!f.matches('form[data-form]'))return;ev.preventDefault();if(busy)return;const type=f.dataset.form,a=JSON.parse(f.dataset.args||'{}'),x=Object.fromEntries(new FormData(f));const run=async()=>{switch(type){case 'login':slLoginEmail=x.email.trim();await auth('/api/auth/login',{email:slLoginEmail,password:x.password},!!x.remember);break;case 'sl-login-email':slLoginEmail=x.email.trim();slLoginStep=1;render();root.querySelector('input[name="password"]')?.focus();break;case 'register':if(x.password!==x.confirm)throw Error('Passwords do not match.');if(!/^[a-zA-Z0-9!@#$%^&*()?]{8,12}$/.test(x.password))throw Error('Use 8–12 supported password characters.');{const submitButton=f.querySelector('button[type=submit]');submitButton.disabled=true;submitButton.textContent='Checking email…';try{const email=x.email.trim().toLowerCase();const result=await api('/api/auth/check-email',{email});if(result.available!==true)throw Error('Unable to verify email. Please try again.');if(!f.isConnected||authTab!=='register'||registrationStep!==1)return;const current=Object.fromEntries(new FormData(f));if(['email','password','confirm'].some(key=>current[key]!==x[key]))throw Error('Details changed. Please click Continue again.');registrationDraft={...registrationDraft,email,password:x.password};registrationStep=2;render();}finally{if(f.isConnected){submitButton.disabled=false;submitButton.textContent='Continue →';}}}break;case 'sl-register-personal':if(!registrationDraft)throw Error('Restart registration.');if(!x.terms)throw Error('Accept the terms to continue.');registrationDraft={...registrationDraft,name:x.name,terms:true};registrationStep=3;render();break;case 'register-address':{if(!registrationDraft)throw Error('Restart registration.');const skip=ev.submitter?.name==='skip';await auth('/api/auth/register',{email:registrationDraft.email,password:registrationDraft.password,name:registrationDraft.name,...(skip?{}:{address:slTxAddressPayload(x)})});registrationDraft=null;registrationStep=1;slRegAddress=null;break;}case 'order-filter':rowFilter=x.query||'';render();break;case 'classic-order-search':rowFilter=x.query||'';render();break;case 'filter':if(x.min&&x.max&&Number(x.min)>Number(x.max))throw Error('Minimum price must not exceed maximum price.');rememberSearch(x.q);filters=x;shopSearchOpen=false;if(location.pathname!==path('products'))go(path('products'));else render();requestAnimationFrame(()=>document.getElementById('shop-search-results')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));break;case 'start-selling':await auth('/api/auth/start-selling',x.addressId?{addressId:x.addressId}:{address:slTxAddressPayload(x)});break;case 'profile':await perform('profile',{name:x.name,email:x.email,region:view().account.region});break;case 'address':if(a.fromCheckout){const result=await command('address.save',{...slTxAddressPayload(x),isDefault:!!x.isDefault});checkoutAddress=deliveryAddressChoice(data.addresses,result?.addressId||'');closeDialog();render();toast(checkoutAddress?'Address saved and selected':'Address saved. Select it to continue.');break;}await perform('address.save',{id:a.id,...slTxAddressPayload(x),isDefault:!!x.isDefault});if(new URLSearchParams(location.search).get('redirect')==='/buyer/checkout'&&view().role==='BUYER')go('/buyer/checkout');break;case 'offer':await perform('offer.create',{id:a.id,price:Number(x.price)});break;case 'wish-note':await perform('wishlist.note',{id:a.id,note:x.note});break;case 'checkout':{const direct=directRequest();if(direct){if(!directValid(direct))throw Error('Price or quantity has changed. Start again from the listing.');if(!x.address||!data.addresses.some(a=>a.id===x.address))throw Error('Choose a delivery address');const result=await command('checkout.direct',{...direct,address:x.address});go(path('pay',result.orders[0]));toast('Order created');break;}const lines=checkoutCartLines();if(cartLines().some(l=>selected.has(l.id)&&!validPurchase(l)))throw Error('Checkout quantity is no longer available.');if(!lines.length)throw Error('Select at least one item');if(lines.some(l=>invalidSelectedOffer(l,data.offers,chosen)))throw Error('Selected offer is no longer available. Return to your cart and choose a price.');if(!x.address||!data.addresses.some(a=>a.id===x.address))throw Error('Choose a delivery address');const result=await command('checkout',{address:x.address,lines:checkoutLines(lines,data.products,data.offers,chosen)});for(const l of lines){delete chosen[l.productId];purchaseQty.delete(l.id);}selected.clear();go(result.orders?.length===1?path('pay',result.orders[0]):path('orders'));toast('Order created');break;}case 'payment':{const provider=slTxValidate(x.paymentMethod,x);const order=view().orders.find(o=>o.id===a.id);if(!order||order.status!=='AWAITING_PAYMENT'||paymentExpired(order))throw Error('Order is no longer payable. Refresh your orders.');await submitPayment(order,x.paymentMethod,ev.submitter?.value!=='declined',provider);break;}case 'ship':await perform('delivery.ship',{id:a.id,courier:x.courier});break;case 'review':await perform('review.save',{id:a.id,rating:Number(x.rating),text:x.text});break;case 'case':await perform('case.create',{caseType:x.caseType,...(x.caseType==='ORDER_DISPUTE'?{orderId:x.target}:{subjectId:x.target}),details:x.details});break;case 'resolve':{const cents=x.refund===undefined?0:moneyCents(x.refund);if(cents===null)throw Error('Enter a valid payout amount.');await perform('case.resolve',{id:a.id,note:x.note,refund:cents/100});break;}case 'listing':if(!Number.isInteger(Number(x.stock))||Number(x.stock)<(a.id?(product(a.id)?.reserved||0):1))throw Error('Enter valid stock (new listings require at least one item).');if(!x.catalogModel&&!validPhoto(x.imageUrl))throw Error('Upload a valid photo for this legacy listing first.');await perform('listing.save',{id:a.id,...(x.catalogModel?{catalog:{model:x.catalogModel,storage:x.catalogStorage||'',color:x.catalogColor||''},battery:x.battery===''||x.battery===undefined?null:Number(x.battery)}:{modelId:x.modelId}),...slListingPrices(x),stock:Number(x.stock),condition:x.condition,desc:x.desc,enabled:!!x.enabled,imageUrl:x.imageUrl,uploadToken:x.uploadToken});break;case 'category':await perform('category.save',{name:x.name,old:a.old});break;case 'settings':await perform('settings.save',Object.fromEntries(Object.entries(x).map(([k,v])=>[k,Number(v)])));break;}};void withAction(async()=>{slClearFormError(f);try{await run();}catch(err){if(!slHandleFormFailure(f,type,err))throw err;}});});


window.addEventListener('popstate',render);setInterval(updatePaymentClock,1000);render();if(sessionToken())void refresh(true);setInterval(()=>{if(!document.hidden&&!dialog.open&&!document.querySelector('.confirm-dialog')&&(!document.activeElement||!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)))void refresh();},15000);





// Classic buyer order tracking, based on the original Orders.tsx Timeline and OrderDetail.


function classicBuyerOrder(o){


  const steps=[['PENDING','Pending','Waiting for the seller to ship.'],['SHIPPED','Shipped','Handed to the courier. The next tracking updates are automatic.'],['IN_TRANSIT','In transit','On its way to you.'],['DELIVERED','Delivered','Delivered to your address. Please check your item before confirming receipt.']];


  const idx=steps.findIndex(([state])=>state===o.tracking),done=o.status==='COMPLETED',paid=o.status==='PAID';


  const stageTimes={PENDING:o.paidAt,SHIPPED:o.shippedAt,IN_TRANSIT:o.transitAt,DELIVERED:o.deliveredAt};


  const eta=o.tracking==='DELIVERED'&&o.deliveredAt?`<div class="tracking-eta"><small>Delivered on (MYT)</small><strong>${e(malaysiaDate(o.deliveredAt))}</strong></div>`:o.estimatedDeliveryAt&&['SHIPPED','IN_TRANSIT'].includes(o.tracking)?`<div class="tracking-eta"><small>Estimated delivery (MYT)</small><strong>${e(malaysiaDate(o.estimatedDeliveryAt))}</strong></div>`:'';


  const timeline=idx<0?`<p class="classic-tracking-note">${o.tracking==='CANCELLED'?'Shipment cancelled. Contact the seller or open a case.':'Tracking status unavailable.'}</p>`:`<ol class="classic-tracking-list" aria-label="Delivery progress">${steps.map(([state,label,hint],i)=>`<li class="${i<idx?'past':i===idx?'current':'future'}" ${i===idx?'aria-current="step"':''}><span class="classic-step-marker" aria-hidden="true">${i<idx?'✓':i+1}</span><div><strong>${e(label)}${i===idx?' (current)':''}</strong>${stageTimes[state]?`<small>${e(malaysiaDate(stageTimes[state]))} MYT</small>`:''}${i===idx?`<p>${e(hint)}</p>`:''}</div></li>`).join('')}</ol>`;


  const items=o.lines.map(l=>{const p=product(l.productId);return `<div class="classic-order-item"><div class="thumb">${photo(p)}</div><div class="classic-item-name"><b>${e(l.title)}</b><small>${money(l.unitPrice)} × ${e(l.qty)}</small></div><strong>${money(l.unitPrice*l.qty)}</strong></div>`;}).join('');


  const contact=o.shippingContact?.fullAddress?`<dl class="classic-order-contact"><dt>Recipient name</dt><dd>${e(o.shippingContact.name||'Not recorded')}</dd><dt>Contact number</dt><dd>${e(o.shippingContact.phone||'Not recorded')}</dd><dt>Shipping address</dt><dd>${e(o.shippingContact.fullAddress)}</dd></dl>`:`<p>${e(o.address||'Not recorded')}</p>`;


  const events=(data.events||[]).filter(x=>x.orderId===o.id).slice().sort((a,b)=>a.at-b.at).map(x=>`<li>${e(String(x.type).replaceAll('_',' '))} · ${e(date(x.at))}</li>`).join('');


  const tracking=card(`<div class="classic-tracking-heading"><h2><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h12v12H3zM15 9h4l3 4v4h-7"/><circle cx="7" cy="18" r="2" fill="white"/><circle cx="18" cy="18" r="2" fill="white"/></svg> Tracking</h2><small>Internal demo tracking</small></div>${eta}${timeline}<p class="classic-tracking-note">Shipment deadlines are saved when the seller dispatches. Tracking updates automatically. Confirm receipt only after your parcel is delivered.</p><div class="classic-tracking-actions">${button('Confirm Receipt','command',{name:'delivery.receipt',data:{id:o.id}},'full',!(paid&&o.tracking==='DELIVERED'))}</div>${done?'<div class="classic-order-completed" role="status"><span aria-hidden="true">✓</span><div><b>Order completed</b><p>You confirmed receipt. Tracking stays at Delivered.</p></div></div>':''}`,'classic-tracking-card');


  const feedback=done?card(`<h2>How was it?</h2><p class="muted">Rate your items to help other buyers.</p><div class="row">${button('Rate items','review-form',{id:o.id})}${button('Report a problem','case-form',{caseType:'ORDER_DISPUTE',orderId:o.id},'ghost')}</div>`,'classic-feedback'):button('Something wrong? Open a case','case-form',{caseType:'ORDER_DISPUTE',orderId:o.id},'ghost full');


  return `<div class="classic-order-page">${link('‹ My orders',path('orders'),'ghost')}<div class="classic-order-heading"><div>${title('Order '+o.id,(account(o.sellerId)?.name||'Seller')+(o.createdAt?' · placed '+date(o.createdAt):''))}</div>${chip(o.status)} </div><div class="classic-order-grid"><div class="classic-order-column">${o.refund?card(`<h2>${refundProcessed(o)?'Refund processed':'Refund authorised'}</h2>${payoutDetails(o)}`):''}${card(`<h2>Order items</h2>${items}<dl class="classic-order-totals"><dt>Items</dt><dd>${money(o.subtotal??o.total)}</dd><dt>Shipping</dt><dd>${money(o.shipping??0)}</dd><dt class="total">Total</dt><dd class="total">${money(o.total)}</dd></dl>`)}${card('<h2>Delivery address</h2>'+contact)}${card(`<h2>Shipment details</h2><p>Courier: ${e(o.courier||'Not recorded')}</p><p>Tracking number: ${e(o.trackingNumber||'Not recorded')}</p>${events?`<details><summary>Tracking history</summary><ul class="classic-events">${events}</ul></details>`:''}`)}</div><div class="classic-order-column">${card(`<h2>Payment receipt</h2>${link('View payment receipt',path('pay',o.id),'secondary full')}`)}${tracking}${feedback}</div></div></div>`;


}





document.addEventListener('input',ev=>{const el=ev.target;if(el.matches('[data-money-min]'))onMoneyInput(el);if(el.name==='note'&&el.closest('form[data-form="resolve"]'))paintPayout(el.closest('form'));});





setInterval(()=>{if(!document.hidden&&!dialog.open&&!document.querySelector('.confirm-dialog')&&document.querySelector('.classic-tracking-card')&&!busy&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)){const pending=view().orders?.some(o=>o.status==='PAID'&&['SHIPPED','IN_TRANSIT'].includes(o.tracking));if(pending)void refresh();}},5000);





// Seller mega menu v1


function sellerMenuFilter(){return ['SELLER','ADMIN'].includes(view().role)?new URLSearchParams(location.search).get('sellerStatus')||'':'';}


const adminMenus=new WeakMap();
function buildAdminGroups(){
 // Avoid path() here. It derives the entire marketplace view for each link.
 const nav=(label,p,status='')=>link(label,'/admin/'+p+(status?'?sellerStatus='+encodeURIComponent(status):''),'seller-mega-link');
 const jump=(label,id)=>`<button type="button" class="seller-mega-link" data-seller-jump="${e(id)}">${e(label)}</button>`;
 return {


 overview:[['Platform',nav('Overview','overview'),jump('Recent transactions','admin-recent-transactions')],['Activity',nav('Orders & payments','orders'),nav('Pending offers','offers','PENDING')],['Administration',nav('Users','users'),nav('Settings','settings')]],


 users:[['User management',nav('All users','users')],['Administration',nav('Account management','users'),nav('Settings','settings')]],


 listings:[['Listing moderation',nav('All listings','listings'),nav('Active listings','listings','ACTIVE')],['Listing status',nav('Sold out','listings','SOLD'),nav('Disabled listings','listings','Disabled')]],


 categories:[['Catalogue',nav('All categories','categories')],['Manage',nav('Manage categories','categories')]],


 orders:[['Orders & payments',nav('All orders','orders'),nav('Paid orders','orders','PAID')],['Order status',nav('Pending','orders','PENDING'),nav('Completed','orders','COMPLETED')],['Offers',nav('All offers','offers'),nav('Pending offers','offers','PENDING')]],


 delivery:[['Delivery',nav('All deliveries','delivery'),nav('Ready to ship','delivery','PENDING')],['Delivery status',nav('In transit','delivery','IN_TRANSIT'),nav('Delivered','delivery','DELIVERED')]],


 cases:[['Reports & disputes',nav('All cases','cases'),nav('Open cases','cases','OPEN')],['Case status',nav('Resolved cases','cases','RESOLVED')]],


 settings:[['Platform settings',nav('Shared settings','settings')],['Administration',nav('Users','users'),nav('Categories','categories')]]};
}
function openAdminMega(panel,page){
 const header=panel.parentElement;
 if(panel.dataset.page===page&&!panel.hidden&&!panel.inert)return;
 let cache=adminMenus.get(panel);
 if(!cache){
  cache={groups:buildAdminGroups(),nodes:new Map()};
  adminMenus.set(panel,cache);
 }
 const group=cache.groups[page];
 if(!group)return;
 closePersonalPanels();
 if(!cache.nodes.has(page)){
  const node=document.createElement('div');
  node.className='store-mega-inner seller-mega-inner';
  node.innerHTML=group.map(([heading,...items])=>`<div><small>${e(heading)}</small>${items.join('')}</div>`).join('');
  cache.nodes.set(page,node);
 }
 if(panel.dataset.page!==page){
  panel.replaceChildren(cache.nodes.get(page));
  panel.dataset.page=page;
 }
 animateAdminPanel(panel,true);
 for(const b of header.querySelectorAll('[data-seller-mega]')){
  const expanded=String(b.dataset.sellerMega===page);
  if(b.getAttribute('aria-expanded')!==expanded)b.setAttribute('aria-expanded',expanded);
 }
}
function openSellerMega(page){


 const panel=document.querySelector('.seller-store-header #store-mega');if(!panel)return;


 clearTimeout(megaCloseTimer);
 if(panel.parentElement.classList.contains('admin-store-header'))return openAdminMega(panel,page);
 closePersonalPanels();


 const nav=(label,p,status='')=>link(label,path(p)+(status?'?sellerStatus='+encodeURIComponent(status):''),'seller-mega-link');


 const jump=(label,id)=>`<button type="button" class="seller-mega-link" data-seller-jump="${e(id)}">${e(label)}</button>`;


 const create=button('Create listing','listing-form',{},'seller-mega-link');


 const groups={


 overview:[['Your business',nav('Overview','overview'),nav('Sales summary','earnings')],['Quick links',jump('Recent transactions','seller-recent-transactions'),nav('Seller rating','seller-reviews', '') .replace('href="'+path('seller-reviews')+'"','href="'+path('seller-reviews',view().id)+'"')],['Manage',create,nav('Manage listings','listings')]],


 listings:[['Manage listings',nav('All listings','listings'),create],['Product status',nav('Active listings','listings','ACTIVE'),nav('Sold out','listings','SOLD')],['Inventory',nav('Edit / restock listings','listings')]],


 offers:[['Offers',nav('All offers','offers'),nav('Pending offers','offers','PENDING')],['Offer status',nav('Accepted','offers','ACCEPTED'),nav('Rejected','offers','REJECTED')]],


 orders:[['Manage orders',nav('All orders','orders'),nav('Paid orders','orders','PAID')],['Order status',nav('Pending','orders','PENDING'),nav('Completed','orders','COMPLETED')],['Quick links',jump('Recent transactions','seller-recent-transactions')]],


 delivery:[['Manage delivery',nav('Ready to ship','delivery','PENDING'),nav('All deliveries','delivery')],['Delivery status',nav('In transit','delivery','IN_TRANSIT'),nav('Delivered','delivery','DELIVERED')]],


 earnings:[['Your business',nav('Sales summary','earnings'),jump('Transaction history','seller-sales-history')],['Quick links',nav('View orders','orders')]],


 cases:[['Manage cases',nav('All cases','cases'),nav('Open cases','cases','OPEN')],['Case status',nav('Resolved cases','cases','RESOLVED')],['Support',button('Create case','case-form',{},'seller-mega-link')]]};


 const activeGroups=groups;
 if(!activeGroups[page])return;


 panel.innerHTML=`<div class="store-mega-inner seller-mega-inner">${activeGroups[page].map(([heading,...items])=>`<div><small>${e(heading)}</small>${items.join('')}</div>`).join('')}</div>`;


 animateStorePanel(panel,true);document.querySelectorAll('[data-seller-mega]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.sellerMega===page)));


}


document.addEventListener('focusin',ev=>{const b=ev.target.closest('[data-seller-mega]');if(b)openSellerMega(b.dataset.sellerMega);});


document.addEventListener('click',ev=>{const b=ev.target.closest('[data-seller-mega]');if(b){openSellerMega(b.dataset.sellerMega);return;}const j=ev.target.closest('[data-seller-jump]');if(j){const id=j.dataset.sellerJump;closeStoreMega();go(path(id==='seller-sales-history'?'earnings':'overview'));document.getElementById(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}if(ev.target.closest('.seller-mega-inner button[data-action]'))closeStoreMega();});





// SecondLife account loading screen v1


function accountLoadingScreen(failed=false){


 return `<main id="main" class="sl-account-loading" tabindex="-1"><div class="sl-loading-center" role="${failed?'alert':'status'}" aria-live="polite"><div class="sl-loading-logo">${storeLogo()}</div><h1>SecondLife</h1>${failed?`<p>Connection unavailable</p><small>${e(error)}</small>${button('Retry','refresh',{},'sl-loading-retry')}`:`<p>Loading your account…</p><div class="sl-loading-dots" aria-hidden="true"><i></i><i></i><i></i></div>`}</div><p class="sl-loading-footer">Great tech. A second life.</p></main>`;


}








// SecondLife login motion v1


// Release focus on outside clicks without cancelling the target's normal action.


document.addEventListener('pointerdown', ev => {


    const active = document.activeElement;


    if (!(active instanceof HTMLInputElement) || !active.matches('.sl-login-page .sl-float input')) return;


    const field = active.closest('.sl-password-wrap') || active.closest('.sl-float');


    if (field && !field.contains(ev.target)) active.blur();


}, true);








// SecondLife login motion v2


(() => {


  const selector = '.sl-login-page .sl-float input';


  function releaseOutside(ev) {


    const active = document.activeElement;


    if (!active?.matches(selector) || (active.closest('.sl-password-wrap')||active.closest('.sl-float')).contains(ev.target)) return;


    active.blur();


  }


  // Check both before and after the browser's native click/focus handling.


  document.addEventListener('pointerdown', releaseOutside, true);


  document.addEventListener('click', releaseOutside, true);


  document.addEventListener('click', releaseOutside);


})();





// Admin workplace design v1


function adminOverview(v){


  const orders=v.orders,paid=orders.filter(o=>['PAID','COMPLETED'].includes(o.status));


  const metrics=[['Sales / transaction volume',money(salesTotals(paid).net),'orders','View orders & payments'],['Pending offers',v.offers.filter(o=>offerStatus(o)==='PENDING').length,'offers','View pending offers'],['Ready to ship',orders.filter(o=>o.status==='PAID'&&o.tracking==='PENDING').length,'delivery','Manage delivery'],['Open cases',v.cases.filter(c=>c.status==='OPEN').length,'cases','View cases']];


  return `<div class="seller-overview"><section class="seller-hero"><div><small>SECOND LIFE / ADMIN WORKPLACE</small><h1>Overview.</h1><p>Welcome back, ${e(v.account.name)}.</p></div><div class="seller-hero-logo">${storeLogo()}</div><div class="seller-hero-actions"><h2>Great tech.<br>Trusted marketplace.</h2>${link('Manage users →',path('users'),'seller-text-link')}${link('Platform settings →',path('settings'),'seller-text-link')}</div></section><section aria-label="Platform performance"><h2 class="seller-section-title">Your platform. <span>At a glance.</span></h2><div class="seller-metrics">${metrics.map(([label,value,target,action])=>`<a data-nav href="${path(target)+(target==='offers'?'?sellerStatus=PENDING':target==='delivery'?'?sellerStatus=PENDING':target==='cases'?'?sellerStatus=OPEN':'')}" class="seller-metric"><small>${e(label)}</small><strong>${e(value)}</strong><span>${e(action)} →</span></a>`).join('')}</div></section><section id="admin-recent-transactions" class="catalog-section seller-order-shelf"><div class="row between seller-section-heading"><h2 class="seller-section-title">Recent transactions. <span>Stay up to date.</span></h2><div class="seller-order-tools">${link('View all orders →',path('orders'),'seller-text-link')}<div class="shelf-controls"><button type="button" data-shelf-prev aria-label="Previous orders">‹</button><button type="button" data-shelf-next aria-label="Next orders">›</button></div></div></div>${orders.length?`<div class="catalog-series-grid seller-order-track" tabindex="0" aria-label="Recent orders, scroll horizontally">${[...orders].sort((a,b)=>b.createdAt-a.createdAt).map(o=>`<button type="button" class="catalog-series-card seller-order-card" data-action="order-view" data-args="${e(JSON.stringify({id:o.id}))}" aria-label="View order ${e(o.id)}"><span class="seller-order-top"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="4" y="7" width="16" height="15" rx="3"/><path d="M8 8V5a4 4 0 0 1 8 0v3"/></svg>${chip(o.status)}</span><small>Order number</small><strong class="seller-order-id">${e(o.id)}</strong><small>Total amount</small><strong class="seller-order-amount">${money(o.total)}</strong><span class="seller-order-link">View order →</span></button>`).join('')}</div>`:empty('No recent transactions')}</section></div>`;


}








// Admin cards v2


function adminStatus(p){return !p.enabled?'Disabled':p.stock===0?'SOLD':'ACTIVE';}


// SL_INDEPENDENT_ACCOUNT_LISTINGS_V1
function adminListingStatus(p){
 if(!p.enabled)return 'Disabled';
 if(account(p.sellerId)?.status!=='ACTIVE')return 'Seller restricted';
 if(p.stock===0)return 'SOLD';
 return p.stock<=p.reserved?'Reserved':'ACTIVE';
}


function adminListingCards(){


 const selected=slAdminCategorySelection(), all=selected?data.products.filter(p=>(p.category||'Other')===selected):data.products, status=sellerMenuFilter();


 const groups=selected?[selected]:[...new Set([...catalogData.categories,...all.map(p=>p.category||'Other')])];


 const nav=`<nav class="admin-category-nav" aria-label="Listing categories">${groups.map((c,i)=>`<a href="#admin-category-${i}" data-admin-category="${i}">${catalogData.categories.includes(c)?categoryCover(c):'<span class="admin-category-placeholder">◇</span>'}<span>${e(c)}</span></a>`).join('')}</nav>`;


 const sections=groups.map((c,i)=>{const rows=all.filter(p=>(p.category||'Other')===c&&(!status||adminListingStatus(p)===status));return `<section class="admin-category-section" id="admin-category-${i}"><h2>${e(c)}.</h2><div class="admin-card-grid">${rows.map(p=>`<article class="admin-record" data-admin-record data-admin-status="${e(adminListingStatus(p))}" data-admin-search="${e([p.title,account(p.sellerId)?.name,p.sellerId,p.id,c].join(' ').toLowerCase())}"><div class="admin-record-top"><small>Product listing</small>${chip(adminListingStatus(p))}</div><div class="admin-product-art">${photo(p)}</div><h3>${e(p.title)}</h3><p class="muted">Sold by ${e(account(p.sellerId)?.name||p.sellerId)}</p><strong class="admin-amount">${money(p.price)}</strong><div class="admin-record-meta"><span>Stock: ${e(p.stock)}</span><span>Reserved: ${e(p.reserved??0)}</span></div><div class="admin-record-actions">${!p.enabled&&account(p.sellerId)?.status!=='ACTIVE'?'<button class="btn secondary" disabled>Restore seller first</button>':button(p.enabled?'Disable':'Restore' ,'confirm-command',{name:'listing.moderate',data:{id:p.id,enabled:!p.enabled},message:'Change listing availability?'},p.enabled?'danger':'secondary')}</div></article>`).join('')}</div><p class="admin-empty" ${rows.length?'hidden':''}>No matching listings.</p></section>`;}).join('');


 return (selected?link('‹ Back to categories',path('categories'),'ghost'):'')+title(selected||'Listings.',selected?'Manage listings in this category.':'Manage products across your marketplace.')+`<div class="admin-card-page">${nav}<div class="admin-toolbar"><input type="search" aria-label="Search listings" placeholder="Search products or sellers" data-admin-search-input><select aria-label="Listing status" data-admin-status-filter><option value="">All statuses</option>${['ACTIVE','SOLD','Disabled','Seller restricted','Reserved'].map(s=>`<option value="${s}">${s[0]+s.slice(1).toLowerCase()}</option>`).join('')}</select>${status?link('Show all listings',path('listings'),'seller-text-link'):''}</div>${sections}</div>`;


}


function slAdminOriginalRows(headers,rows,kind){


 if(!rows.length)return empty('No records found');


 const cards=rows.map(r=>`<article class="admin-record" data-admin-record data-admin-search="${e(r.join(' ').replace(/<[^>]*>/g,' ').toLowerCase())}">${r.map((c,i)=>`<div class="admin-cell ${i===0?'admin-cell-main':''} ${i===r.length-1?'admin-cell-actions':''}"><small>${e(headers[i])}</small><div>${c}</div></div>`).join('')}</article>`).join('');


 return `<div class="admin-card-page admin-${kind}"><div class="admin-toolbar"><input type="search" placeholder="Filter displayed records" aria-label="Filter displayed records" data-admin-search-input>${kind==='orders'?'<div class="admin-view-switch"><button type="button" data-admin-layout="grid" aria-pressed="true">Grid</button><button type="button" data-admin-layout="list" aria-pressed="false">List</button></div>':''}</div><div class="admin-card-grid">${cards}</div><p class="admin-empty" hidden>No matching records.</p></div>`;


}


/* SL_SETTINGS_DELIVERY_RANGE_V1 */
function slSettingsDuration(seconds){if(seconds%86400===0)return [seconds/86400,'86400','days'];if(seconds%3600===0)return [seconds/3600,'3600','hours'];if(seconds%60===0)return [seconds/60,'60','minutes'];return [seconds,'1','seconds'];}
function slSettingsTime(seconds){if(!Number.isFinite(seconds)||seconds<0)return '—';let n=Math.round(seconds);const d=Math.floor(n/86400);n%=86400;const h=Math.floor(n/3600);n%=3600;const m=Math.floor(n/60);const sec=n%60;return [[d,'d'],[h,'hr'],[m,'min'],[sec,'sec']].filter(([v])=>v).map(([v,u])=>v+' '+u).join(' ')||'0 sec';}
function slSettingsRow(label,description,key,value,unit,min,max,step='1'){
 return `<details class="sl-setting-row"><summary><span><strong>${e(label)}</strong><small>${e(description)}</small></span><span class="sl-setting-value"><span data-sl-setting-read="${e(key)}">${e(value)} ${e(unit)}</span><span class="sl-setting-chevron" aria-hidden="true">›</span></span></summary><div class="sl-setting-edit"><label><span class="sl-setting-sr">${e(label)}</span><input name="${e(key)}" type="number" min="${min}" max="${max}" step="${step}" value="${e(value)}" required data-sl-setting-unit="${e(unit)}"></label><span>${e(unit)}</span></div></details>`;
}
/* SL_DELIVERY_TWO_RANGES_V2 */
/* SL_DELIVERY_DAYS_FIX_V3 */
function slDeliveryStageRow(label,description,key,low,max){
 const [amount,unit]=slSettingsDuration(max);
 return `<section class="sl-stage-range" data-sl-stage="${key}"><details class="sl-setting-row"><summary><span><strong>${e(label)}</strong><small>${e(description)}</small></span><span class="sl-setting-value"><span data-stage-max-read>${e(slSettingsTime(max))}</span><span class="sl-setting-chevron" aria-hidden="true">›</span></span></summary><div class="sl-setting-edit"><label><span class="sl-setting-sr">${e(label)} maximum</span><input type="number" min="1" max="${Math.floor(604800/Number(unit))}" step="1" required data-stage-amount value="${e(amount)}"></label><label><span class="sl-setting-sr">Time unit</span><select data-stage-unit>${[['1','Seconds'],['60','Minutes'],['3600','Hours'],['86400','Days']].map(([k,v])=>`<option value="${k}" ${unit===k?'selected':''}>${v}</option>`).join('')}</select></label></div></details><div class="sl-settings-estimate sl-stage-estimate"><small>Estimated time range</small><strong data-stage-range>${e(slSettingsTime(low)+' – '+slSettingsTime(max))}</strong><input type="range" data-stage-min min="1" max="${max}" step="1" value="${low}" aria-label="${e(label)} minimum time in seconds" style="--stage-min:${max>1?(low-1)/(max-1)*100:100}%" ${max===1?'disabled':''}><div class="sl-stage-labels"><span>Minimum <b data-stage-low>${e(slSettingsTime(low))}</b></span><span>Maximum <b data-stage-high>${e(slSettingsTime(max))}</b></span></div><input type="hidden" name="${key}Min" data-stage-min-value value="${low}"><input type="hidden" name="${key}Max" data-stage-max-value value="${max}"></div></section>`;
}
function adminSettings(){
 const s=data.settings,rep=data.sellerReputationSettings||{},r=data.deliveryStageSettings;
 const cap=Math.max(3,Number(s.cooldownSeconds)||30),first=Math.max(1,Math.floor(cap/4)),second=cap-first;
 const ranges=r||{shipMin:Math.max(1,Math.ceil(first*.4)),shipMax:first,transitMin:Math.max(1,Math.ceil(second*.4)),transitMax:second};
 const stages=slDeliveryStageRow('Shipped to In Transit','Time before the parcel starts moving.','ship',ranges.shipMin,ranges.shipMax)+slDeliveryStageRow('In Transit to Delivered','Simulated transportation time.','transit',ranges.transitMin,ranges.transitMax);
 const range=`<div class="sl-stage-total"><small>Estimated delivery range</small><strong data-sl-stage-total>${e(slSettingsTime(ranges.shipMin+ranges.transitMin)+' – '+slSettingsTime(ranges.shipMax+ranges.transitMax))}</strong><div class="sl-stage-timeline" aria-hidden="true"><i></i><i></i><i></i></div><div class="sl-settings-stages"><span>Shipped</span><span>In Transit</span><span>Delivered</span></div><p>Each stage receives its own randomly generated duration.</p></div><input type="hidden" name="cooldownSeconds" data-sl-stage-cap value="${ranges.shipMax+ranges.transitMax}">`;
 const reputation=Number.isFinite(Number(rep.minimumReviews))&&Number.isFinite(Number(rep.minimumRating))?`<section class="sl-settings-group"><h2>Seller reputation.</h2>${slSettingsRow('Minimum reviews','Reviews required for trusted seller status.','trustedMinReviews',rep.minimumReviews,'reviews',1,10000)}${slSettingsRow('Minimum rating','Required average seller rating.','trustedMinRating',rep.minimumRating,'/ 5',1,5,'0.01')}</section>`:'';
 return `<div class="sl-settings-page">${title('Settings.','Manage your marketplace preferences.')}${form('settings',`<section class="sl-settings-group"><h2>Payments and offers.</h2>${slSettingsRow('Payment timeout','Time allowed to complete payment.','paymentMinutes',s.paymentMinutes,'min',1,1440)}${slSettingsRow('Offer expiry','How long new offers remain valid.','offerHours',s.offerHours,'hr',1,168)}</section><section class="sl-settings-group"><h2>Delivery.</h2>${stages}${range}</section>${reputation}<p class="sl-settings-footnote">Changes apply to new orders, offers and shipments. Existing deadlines and shipment estimates remain unchanged. Buyers still confirm receipt.</p><div class="sl-settings-actions">${link('Cancel',path('settings'),'ghost')}${submit('Save changes')}</div>`)}</div>`;
}
function slSettingsUpdate(f){
 const stages=Array.from(f.querySelectorAll('[data-sl-stage]'));if(stages.length!==2)return;
 const values=stages.map(stage=>{
  const amount=stage.querySelector('[data-stage-amount]'),unit=stage.querySelector('[data-stage-unit]'),slider=stage.querySelector('[data-stage-min]');
  const n=Number(amount.value),max=n*Number(unit.value),valid=amount.value!==''&&Number.isInteger(n)&&n>=1&&Number.isSafeInteger(max)&&max>=1&&max<=604800;
  amount.max=String(Math.floor(604800/Number(unit.value)));
  amount.setCustomValidity(valid?'':'Choose a whole duration from 1 second to 7 days.');
  if(!valid){
   stage.querySelector('[data-stage-range]').textContent='Choose a valid duration';
   stage.querySelector('[data-stage-max-read]').textContent='Invalid duration';
   stage.querySelector('[data-stage-low]').textContent='—';stage.querySelector('[data-stage-high]').textContent='—';
   stage.querySelector('[data-stage-min-value]').value='';stage.querySelector('[data-stage-max-value]').value='';
   slider.disabled=true;return null;
  }
  const low=Math.max(1,Math.min(max,Number(slider.value)||1));slider.max=String(max);slider.value=String(low);slider.disabled=max===1;
  slider.style.setProperty('--stage-min',(max>1?(low-1)/(max-1)*100:100)+'%');
  stage.querySelector('[data-stage-min-value]').value=String(low);stage.querySelector('[data-stage-max-value]').value=String(max);
  stage.querySelector('[data-stage-range]').textContent=slSettingsTime(low)+' – '+slSettingsTime(max);
  stage.querySelector('[data-stage-low]').textContent=slSettingsTime(low);stage.querySelector('[data-stage-high]').textContent=slSettingsTime(max);stage.querySelector('[data-stage-max-read]').textContent=slSettingsTime(max);
  return {low,max,amount};
 });
 const sum=values.every(Boolean)?values[0].max+values[1].max:0,ok=sum>=3&&sum<=1209600;
 if(values.every(Boolean)&&!ok)values[1].amount.setCustomValidity('Combined maximum must be 3 seconds to 14 days.');
 f.querySelector('[data-sl-stage-cap]').value=ok?String(sum):'';
 f.querySelector('[data-sl-stage-total]').textContent=ok?slSettingsTime(values[0].low+values[1].low)+' – '+slSettingsTime(sum):'Choose valid stage durations (total 3 seconds to 14 days)';
}
function slSettingsInput(ev){const f=ev.target.closest('.sl-settings-page form[data-form="settings"]');if(!f)return;
 if(ev.target.matches('[data-stage-amount],[data-stage-unit],[data-stage-min]'))slSettingsUpdate(f);
 if(ev.target.matches('[data-sl-setting-unit]')){const input=ev.target;const read=Array.from(f.querySelectorAll('[data-sl-setting-read]')).find(el=>el.dataset.slSettingRead===input.name);if(read)read.textContent=input.value+' '+input.dataset.slSettingUnit;}}
document.addEventListener('input',slSettingsInput);
document.addEventListener('change',slSettingsInput);
document.addEventListener('invalid',ev=>{if(ev.target.closest('.sl-settings-page')){const details=ev.target.closest('details');if(details)details.open=true;}},true);
document.addEventListener('click',ev=>{const b=ev.target.closest('.sl-settings-page button[type="submit"]');if(b)slSettingsUpdate(b.form);});



function adminFilterCards(page){const q=(page.querySelector('[data-admin-search-input]')?.value||'').toLowerCase().trim(),s=page.querySelector('[data-admin-status-filter]')?.value||'';page.querySelectorAll('[data-admin-record]').forEach(r=>{r.hidden=!(r.dataset.adminSearch.includes(q)&&(!s||r.dataset.adminStatus===s));});const sections=page.querySelectorAll('.admin-category-section');if(sections.length)sections.forEach(sec=>{sec.querySelector('.admin-empty').hidden=!!sec.querySelector('[data-admin-record]:not([hidden])');});else{const empty=page.querySelector('.admin-empty');if(empty)empty.hidden=!!page.querySelector('[data-admin-record]:not([hidden])');}}


document.addEventListener('input',ev=>{if(ev.target.matches('[data-admin-search-input],[data-admin-status-filter]'))adminFilterCards(ev.target.closest('.admin-card-page'));});


document.addEventListener('change',ev=>{if(ev.target.matches('[data-admin-status-filter]'))adminFilterCards(ev.target.closest('.admin-card-page'));});


document.addEventListener('click',ev=>{const b=ev.target.closest('[data-admin-layout]');if(b){const page=b.closest('.admin-card-page');page.classList.toggle('admin-list-mode',b.dataset.adminLayout==='list');page.querySelectorAll('[data-admin-layout]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}const a=ev.target.closest('[data-admin-category]');if(a){ev.preventDefault();document.getElementById('admin-category-'+a.dataset.adminCategory)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}});



function openListing(id){if(view().seller&&!view().admin)return slSellerListing(id);return slSellerLegacyListing(id);}

// Seller cards final v1
function slSellerCards(){
 const v=view(), all=data.products.filter(p=>p.sellerId===v.id&&(!sellerMenuFilter()||adminStatus(p)===sellerMenuFilter()));
 const groups=[...new Set([...catalogData.categories,...all.map(p=>p.category||'Other')])];
 return `<div class="sl-listings-heading"><div>${title('My listings.','Manage your products and inventory.')}</div>${button('Create listing +','listing-form')}</div>`+`<div class="admin-card-page sl-seller-cards"><nav class="admin-category-nav">${groups.map((c,i)=>`<a href="#sl-seller-cat-${i}" data-sl-seller-cat="${i}">${catalogData.categories.includes(c)?categoryCover(c):''}<span>${e(c)}</span></a>`).join('')}</nav><div class="admin-toolbar"><input type="search" aria-label="Search my listings" placeholder="Search products" data-admin-search-input><select aria-label="Status" data-admin-status-filter><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="SOLD">Sold</option><option value="Disabled">Disabled</option></select></div>${groups.map((c,i)=>`<section class="admin-category-section" id="sl-seller-cat-${i}"><h2>${e(c)}.</h2><div class="admin-card-grid">${all.filter(p=>(p.category||'Other')===c).map(p=>`<article class="admin-record" data-admin-record data-admin-status="${e(adminStatus(p))}" data-admin-search="${e([p.title,p.id,c,p.condition].join(' ').toLowerCase())}"><div class="admin-record-top"><small>${e(p.catalog?.brand||c)}</small>${chip(adminStatus(p))}</div><div class="admin-product-art">${photo(p)}</div><h3>${e(p.title)}</h3><p class="muted">${e(p.condition||'')}</p><strong class="admin-amount">${money(p.price)}</strong><div class="admin-record-meta"><span>Stock: ${e(p.stock)}</span><span>Reserved: ${e(p.reserved??0)}</span></div><div class="admin-record-actions">${button('Edit listing','listing-form',{id:p.id},'secondary')}${button('Restock','listing-form',{id:p.id,restock:true},'secondary')}</div></article>`).join('')}</div><p class="admin-empty" ${all.some(p=>(p.category||'Other')===c)?'hidden':''}>No listings in this category.</p></section>`).join('')}</div>`;
}
function slSellerRows(h,r,kind){return `<div class="sl-seller-cards">${adminRows(h,r,kind)}</div>`;}
function slSellerCatalog(p,brand){
 const spec=p.catalog||{},category=spec.category||'',series=spec.series||'',m=catalogData.models.find(v=>v.id===spec.model),rows=catalogData.models.filter(v=>v.category===category),brands=[...new Set(rows.map(v=>v.brand||'Apple'))],chosen=brands.includes(brand)?brand:(m?.brand||brands[0]||''),pool=rows.filter(v=>(v.brand||'Apple')===chosen),colors=m?.allowed&&spec.storage?(m.allowed[spec.storage]||[]):m?.colors||[];
 return `<div data-listing-catalog>${select('Category','catalogCategory',[['','Choose category'],...catalogData.categories],category,'required')}${category?select('Brand','slBrand',brands,chosen,'required'):''}${category?select('Series','catalogSeries',[['','Choose series'],...new Set(pool.map(v=>v.series))],series,'required'):''}${series?select('Model','catalogModel',[['','Choose model'],...pool.filter(v=>v.series===series).map(v=>[v.id,v.name])],spec.model||'','required'):''}${m?.screen?`<p class="muted">Display / case size: ${e(m.screen)}</p>`:''}${m?.storage?.length?select('Storage','catalogStorage',[['','Choose storage'],...m.storage],spec.storage||'','required'):'<input type="hidden" name="catalogStorage" value="">'}${colors.length?select('Colour','catalogColor',[['','Choose colour'],...colors],spec.color||'','required'):'<input type="hidden" name="catalogColor" value="">'}${category==='Smartphones'?field('Battery health (%) · optional','battery',p.batteryHealth??'','type="number" min="0" max="100" step="1"'):'<input type="hidden" name="battery" value="">'}</div>`;
}
function slSellerUpdate(f,name){const x=Object.fromEntries(new FormData(f)),reset=['catalogCategory','slBrand','catalogSeries'].includes(name),model=reset?'':x.catalogModel,series=['catalogCategory','slBrand'].includes(name)?'':x.catalogSeries,m=catalogData.models.find(v=>v.id===model),storage=reset||name==='catalogModel'?'':x.catalogStorage;let color=reset||name==='catalogModel'?'':x.catalogColor;if(m?.allowed&&storage&&!m.allowed[storage]?.includes(color))color='';const t=document.createElement('div');t.innerHTML=slSellerCatalog({catalog:{category:x.catalogCategory,series,model,storage,color},batteryHealth:x.battery},name==='catalogCategory'?'':x.slBrand);f.querySelector('[data-listing-catalog]').replaceWith(t.firstElementChild);slSellerPreview(f);}
function slSellerPreview(f){const m=f.elements.catalogModel?.value;f.querySelector('#listing-preview').innerHTML=m?systemPhoto(m,f.elements.catalogColor?.value||''):'<p class="muted">Choose a product to see its catalogue image.</p>';}
function slSellerStep(f,i){f.dataset.slStep=String(i);f.querySelectorAll('[data-sl-stage]').forEach(el=>el.hidden=Number(el.dataset.slStage)!==i);f.querySelectorAll('[data-sl-step-label]').forEach((el,k)=>el.classList.toggle('active',k<=i));f.querySelector('[data-sl-back]').textContent=i?'Back':'Cancel';f.querySelector('[data-sl-next]').hidden=i===2;f.querySelector('button[type=submit]').hidden=i!==2; if(i===2){const x=Object.fromEntries(new FormData(f)),m=catalogData.models.find(v=>v.id===x.catalogModel);f.querySelector('[data-sl-review]').innerHTML=`<div class="sl-review-art">${systemPhoto(x.catalogModel,x.catalogColor||'')}</div><h3>${e(m?.name||'')}</h3><p>${e([x.catalogStorage,x.catalogColor,x.condition].filter(Boolean).join(' · '))}</p>${slPublicPrice(slListingPrices(x))}<p>Stock: ${e(x.stock)}${x.battery?` · Battery health: ${e(x.battery)}%`:''}</p>`;}dialog.scrollTop=0;}
function slSellerValidate(f,i){const stage=f.querySelector(`[data-sl-stage="${i}"]`);for(const el of stage.querySelectorAll('input,select,textarea')){if(el.matches('[data-money-min]'))validateMoneyField(el);if(!el.checkValidity()){el.reportValidity();return false;}}if(i===1){try{slListingPrices(Object.fromEntries(new FormData(f)));}catch(err){f.querySelector('[data-sl-error]').textContent=err.message;return false;}}if(i===0&&!f.elements.catalogModel?.value){f.querySelector('[data-sl-error]').textContent='Choose a model to continue.';return false;}f.querySelector('[data-sl-error]').textContent='';return true;}
function slSellerListing(id){const p=product(id)||{};if(id&&!p.catalog)return slSellerLegacyListing(id);const brand=catalogData.models.find(m=>m.id===p.catalog?.model)?.brand;modal(id?'Edit listing.':'Create a listing.',form('listing',`<div class="sl-listing-wizard" data-sl-wizard><div class="sl-listing-steps">${['Product','Details','Review'].map((s,i)=>`<span data-sl-step-label><b>${i+1}</b>${s}</span>`).join('')}</div><input type="hidden" name="imageUrl" value=""><input type="hidden" name="uploadToken" value=""><section data-sl-stage="0"><h3>What are you selling?</h3><div id="listing-preview" class="sl-review-art"></div><p class="muted">Catalogue image included automatically.</p>${slSellerCatalog(p,brand)}</section><section data-sl-stage="1" hidden><h3>Make it yours.</h3>${slDiscountFields(p)}${field('Quantity','stock',p.stock??1,`type="number" min="${id?(p.reserved||0):1}" step="1" required`)}${select('Condition','condition',catalogConditions,normalizedCondition(p.condition)||'Good')}${area('Description','desc',p.desc)}${id&&!p.enabled?'<p class="muted">Disabled listing: only Admin can restore availability.</p>':check('Listing enabled','enabled',p.enabled??true)}</section><section data-sl-stage="2" hidden><h3>Ready to sell.</h3><div data-sl-review></div></section><p data-sl-error role="alert" class="muted"></p><div class="alert error" data-form-error hidden></div><div class="sl-listing-footer"><button type="button" data-sl-back>Cancel</button><button type="button" data-sl-next>Continue →</button><button type="submit" hidden>${id?'Save listing':'Publish listing'}</button></div></div>`,{id}));const f=dialog.querySelector('form');slSellerPreview(f);slSellerStep(f,0);}
document.addEventListener('change',ev=>{const el=ev.target,f=el.closest('form');if(!f?.querySelector('[data-sl-wizard]'))return;if(['catalogCategory','slBrand','catalogSeries','catalogModel','catalogStorage','catalogColor'].includes(el.name)){ev.stopImmediatePropagation();slSellerUpdate(f,el.name);}},true);
document.addEventListener('click',ev=>{const a=ev.target.closest('[data-sl-seller-cat]');if(a){ev.preventDefault();document.getElementById('sl-seller-cat-'+a.dataset.slSellerCat)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}const b=ev.target.closest('[data-sl-next],[data-sl-back]');if(!b)return;const f=b.closest('form'),i=Number(f.dataset.slStep);if(b.hasAttribute('data-sl-next')){if(slSellerValidate(f,i))slSellerStep(f,Math.min(2,i+1));}else if(i)slSellerStep(f,i-1);else dialog.close();});
document.addEventListener('keydown',ev=>{const f=ev.target.closest('form');if(ev.key==='Enter'&&f?.querySelector('[data-sl-wizard]')&&Number(f.dataset.slStep)<2&&ev.target.tagName!=='TEXTAREA'&&ev.target.tagName!=='BUTTON'){ev.preventDefault();f.querySelector('[data-sl-next]').click();}});

/* SL_ADMIN_GRID_POLISH_V1 */
function slAdminCategorySelection(){return new URLSearchParams(location.search).get('slCategory')||'';}
function categories(){
 if(!view().admin)return slAdminOriginalCategories();
 const names=[...new Set(data.categories)], standard=catalogData.categories;
 const missing=standard.filter(c=>!names.includes(c));
 const counts=new Map();for(const p of data.products)counts.set(p.category,(counts.get(p.category)||0)+1);
 const cards=names.map(c=>{
   const fixed=standard.includes(c),count=counts.get(c)||0;
   const icon=`<svg viewBox="0 0 80 72" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${iconPaths[catalogIcons[c]]||iconPaths.accessory}</svg>`;
   const url=path('listings')+'?slCategory='+encodeURIComponent(c);
   return `<article class="sl-admin-category-card" data-admin-record data-admin-search="${e(c.toLowerCase())}"><a class="sl-admin-category-open" data-nav href="${e(url)}" aria-label="${e('View listings in '+c)}"><span class="sl-admin-category-icon">${icon}</span><h3>${e(c)}</h3><span class="sl-admin-category-count">${count} listing${count===1?'':'s'}</span><span class="sl-admin-category-link">View listings <span aria-hidden="true">›</span></span></a>${fixed?'<span class="sl-admin-category-type">Standard category</span>':`<div class="sl-admin-category-controls">${button('Rename','category-form',{old:c},'secondary')}${button('Delete','confirm-command',{name:'category.delete',data:{name:c},message:'Delete category?'},'danger')}</div>`}</article>`;
 }).join('');
 return `<div class="sl-admin-categories">${title('Categories.','Manage the categories in your marketplace.')}<div class="sl-admin-category-tools"><details><summary>Add category</summary>${form('category',field('Category name','name','','required maxlength="100"')+submit('Add category'))}</details>${missing.length?button('Initialize standard categories','command',{name:'catalog.setup',data:{}},'secondary'):''}</div><div class="admin-card-page sl-admin-category-page"><div class="admin-toolbar"><input type="search" placeholder="Search categories" aria-label="Search categories" data-admin-search-input></div><div class="sl-admin-category-grid">${cards}</div><p class="admin-empty" ${names.length?'hidden':''}>No matching categories.</p></div></div>`;
}
function adminRows(headers,rows,kind){
 if(!view().admin||kind!=='orders'||!rows.length)return slAdminOriginalRows(headers,rows,kind);
 // Reuse original row contents, buttons, filters and Grid/List handlers.
 return `<div class="sl-admin-order-grid">${slAdminOriginalRows(headers,rows,kind)}</div>`;
}
function orderBody(o){const html=slAdminOriginalOrderBody(o);return view().admin?`<div class="sl-admin-order-detail">${html}</div>`:html;}

