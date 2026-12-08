import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type * as E from "./domain";
import type { Address, Case, CartLine, Offer } from "./data";
import { api, ApiError, sessionToken, saveToken } from "./api";
export { fmt, fmtDate, countdown } from "./format";
export type DemoMode = "normal" | "loading" | "error";
export type User = { name: string; email: string; phone: string; region?: string | null };
type Toast = { id: number; msg: string; kind: "success" | "error" | "info" };
type RemoteState = E.State & { actor: string };
const empty = (): E.State => ({ version: 1, accounts: [], products: [], cart: [], offers: [], orders: [], cases: [], reviews: [], addresses: [], wishlist: [], notices: [], events: [], categories: [], models: [], settings: { paymentMinutes: 0, offerHours: 0, cooldownSeconds: 0 } });

function useImpl() {
  const [data, setData] = useState<E.State>(empty);
  const [actor, setActor] = useState("");
  const [now, setNow] = useState(Date.now());
  const [selected, setSelected] = useState<string[]>([]);
  const [demoMode, setDemoMode] = useState<DemoMode>(sessionToken() ? "loading" : "normal");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const refreshing = useRef(false);
  const epoch = useRef(0);
  const [offerSelection, setOfferSelection] = useState<Record<string,string>>({});
  const toast = (msg: string, kind: Toast["kind"] = "success") => {
    const id = Math.random(); setToasts(t => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 5000);
  };
  const accept = (next: RemoteState) => { setData(next); setActor(next.actor); setDemoMode("normal"); };
  const logout = () => { epoch.current++; saveToken(""); setActor(""); setData(empty()); setSelected([]); setOfferSelection({}); setDemoMode("normal"); go("/login", true); };
  const error = (e: unknown) => {
    if (e instanceof ApiError && e.status === 401) logout();
    toast((e as Error).message, "error");
  };
  const refresh = async () => {
    if (!sessionToken() || lock.current || refreshing.current) return;
    refreshing.current = true;
    const current = epoch.current;
    try { const next = await api<RemoteState>("/api/state"); if(current===epoch.current)accept(next); }
    catch (e) { if(current===epoch.current){setDemoMode("error"); if(e instanceof ApiError && e.status===403)logout(); error(e);} }
    finally { refreshing.current = false; }
  };
  useEffect(() => {
    void refresh();
    const clock = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(() => { if (!document.hidden) void refresh(); }, 5000);
    return () => { clearInterval(clock); clearInterval(poll); };
  }, []);
  async function send<T = {ok:boolean}>(name: string, payload: unknown): Promise<T> {
    if (lock.current) throw new Error("Another request is running. Please try again shortly.");
    lock.current = true; setBusy(true);
    // A user action supersedes an older background read. That read must not
    // overwrite the command result or block the user's submission.
    const current=++epoch.current;
    try {
      const reply = await api<{result:T;state:RemoteState}>("/api/commands/" + name, { data:payload });
      if(current===epoch.current)accept(reply.state); return reply.result;
    } finally { lock.current = false; setBusy(false); }
  }
  async function act(name: string, payload: unknown, message?: string) {
    try { await send(name,payload); if (message) toast(message); return true; }
    catch (e) { error(e); return false; }
  }
  async function auth(path: string, payload: unknown) {
    if(lock.current)return 'Another request is running. Please wait.';
    lock.current=true;setBusy(true);const current=++epoch.current;
    try {
      const reply = await api<{token:string;actor:string;role:string}>(path,payload);
      if(current!==epoch.current)return 'Sign-in cancelled.';
      saveToken(reply.token); const next=await api<RemoteState>("/api/state");
      if(current!==epoch.current)return 'Sign-in cancelled.';
      accept(next);
      go("/" + reply.role.toLowerCase(), true);
      return null;
    } catch (e) { return (e as Error).message; }
    finally{lock.current=false;setBusy(false);}
  }
  async function changeWorkspace(path: string, payload: unknown) {
    if (lock.current) { toast('Another request is running. Please wait.', 'info'); return false; }
    lock.current = true; setBusy(true);
    const current = ++epoch.current;
    const previousToken = sessionToken();
    try {
      const reply = await api<{token:string;actor:string;role:string}>(path, payload);
      if (current !== epoch.current) return false;
      saveToken(reply.token);
      const next = await api<RemoteState>('/api/state');
      if (current !== epoch.current) return false;
      accept(next); setSelected([]); setOfferSelection({});
      go('/' + reply.role.toLowerCase(), true);
      return true;
    } catch (e) {
      if (current === epoch.current) { saveToken(previousToken); error(e); }
      return false;
    } finally { lock.current = false; setBusy(false); }
  }
  const account = data.accounts.find(a => a.id === actor);
  const product = (id:string) => { const p=data.products.find(p=>p.id===id); return p ? {...p,stock:p.enabled ? p.stock-p.reserved : 0} : undefined!; };
  const offerStatus = (o:Offer) => ["PENDING","ACCEPTED"].includes(o.status) && now>=o.expiresAt ? "EXPIRED" : o.status;
  const cart = data.cart.filter(c=>c.buyerId===actor).map(c=> {
    const selectedOffer = data.offers.find(o=>o.id===offerSelection[c.productId] && o.buyerId===actor && o.productId===c.productId && o.status==="ACCEPTED" && !o.usedBy && o.expiresAt>now);
    return {...c,offerId:selectedOffer?.id,unitPrice:selectedOffer?.proposed ?? c.unitPrice};
  });
  const linePrice = (l:CartLine) => { const o=data.offers.find(o=>o.id===l.offerId); return o && offerStatus(o)==="ACCEPTED" && !o.usedBy ? o.proposed : product(l.productId)?.price ?? 0; };
  const orders = data.orders.filter(o => account?.role === 'ADMIN' ||
    (account?.role === 'SELLER' ? o.sellerId === actor : o.buyerId === actor));
  const offers = data.offers.filter(o => account?.role === 'ADMIN' ||
    (account?.role === 'SELLER' ? data.products.some(p => p.id === o.productId && p.sellerId === actor) : o.buyerId === actor));
  const cases = data.cases.filter(c => account?.role === 'ADMIN' || !c.orderId || orders.some(o => o.id === c.orderId));
  const linePayload=(id:string,values:object={})=>({id,revision:data.cart.find(c=>c.id===id)?.revision,...values});
  return {
    data,account,actor,now,selected,setSelected,demoMode,busy,toasts,toast,
    setDemoMode: (_mode:DemoMode)=>{void refresh();}, refresh,logout,
    user:account ? {name:account.name,email:account.email,phone:"",region:account.region??""} : null,
    deactivated:account?.status==="DEACTIVATED",
    products:data.products.map(p=>({...p,stock:p.enabled?p.stock-p.reserved:0})).filter(p=>p.enabled && (account?.role!=="BUYER" || p.sellerId!==actor) && data.accounts.find(a=>a.id===p.sellerId)?.status==="ACTIVE"),
    product,
    seller:(id:string)=>{
      const a=data.accounts.find(a=>a.id===id) as (E.Account & {rating?:number;reviewCount?:number;sales?:number;since?:number;trusted?:boolean})|undefined;
      return {id,name:a?.name??"Seller",region:a?.region??"",rating:a?.rating??0,reviews:a?.reviewCount??0,sales:a?.sales??0,activeListings:data.products.filter(p=>p.sellerId===id && p.enabled && p.stock-p.reserved>0 && a?.status==="ACTIVE").length,since:a?.since??2026,trusted:a?.trusted??false};
    },
    addresses:data.addresses,notices:data.notices,wishlist:data.wishlist,cart,offers,orders,
    reviews:data.reviews.filter(r=>r.reviewerId===actor&&!r.removed),cases,
    offerStatus,linePrice,orderStatus:(o:E.Purchase)=>o.cancelReason==="PAYMENT_TIMEOUT"?"EXPIRED":o.status,
    isActiveOrder:(o:E.Purchase)=>["AWAITING_PAYMENT","PAID"].includes(o.status),
    dismissToast:(id:number)=>setToasts(t=>t.filter(x=>x.id!==id)),
    switchActor:(_id:string)=>{if(account)go('/'+account.role.toLowerCase()+(account.role==='BUYER'?'/products':'/overview'));},
    reset:()=>{void refresh();},
    login:(email:string,password:string)=>auth('/api/auth/login',{email,password}),
    register:(name:string,email:string,password:string)=>auth('/api/auth/register',{name,email,password}),
    startSelling:(region:string)=>changeWorkspace('/api/auth/start-selling',{region}),
    switchWorkspace:(mode:'BUYER'|'SELLER')=>changeWorkspace('/api/auth/switch-workspace',{mode}),
    reactivate:()=>toast('Ask an administrator to restore your account.','info'),
    deactivate:()=>act('deactivate',{},'Account deactivated'),
    updateProfile:(p:User)=>act('profile',{name:p.name,email:p.email,region:p.region},'Profile updated'),
    saveAddress:(a:Address)=>act('address.save',a,'Address saved'),
    setDefaultAddress:(id:string)=>act('address.default',{id}),
    removeAddress:(id:string)=>act('address.delete',{id},'Address removed'),
    markNotice:(id:string)=>act('notice.read',{id}),markAllNotices:()=>act('notice.all',{}),
    toggleWish:(id:string)=>act('wishlist.toggle',{id},'Wishlist updated'),
    setNote:(id:string,note:string)=>act('wishlist.note',{id,note}),
    addToCart:async(id:string,qty=1,offerId?:string)=>{
      const existing=cart.find(c=>c.productId===id);
      const ok=offerId&&existing ? await act('cart.move',linePayload(existing.id,{status:'ACTIVE'}),'Offer selected for checkout') : await act('cart.add',{id,qty},'Cart updated');
      if(ok&&offerId)setOfferSelection(x=>({...x,[id]:offerId}));return ok;
    },
    setQty:(id:string,qty:number)=>act('cart.quantity',linePayload(id,{qty})),
    refreshPrice:(id:string)=>act('cart.refresh',linePayload(id)),
    removeLine:(id:string)=>act('cart.delete',linePayload(id)),
    moveLine:(id:string,status:CartLine['status'])=>act('cart.move',linePayload(id,{status})),
    createOffer:(id:string,price:number,_note:string)=>act('offer.create',{id,price},'Offer sent'),
    withdrawOffer:(id:string)=>act('offer.withdraw',{id},'Offer withdrawn'),
    demoRespondOffer:(id:string,accept:boolean)=>act('offer.decide',{id,accept},'Offer updated'),
    demoStale:(_kind:string,_ids:string[])=>toast('Listing changes are validated by the backend during checkout.','info'),
    placeOrders:async(ids:string[],address:string)=>{
      try{return await send<{ok:true;orders:string[]}>('checkout',{address,lines:ids.map(id=>{const l=cart.find(c=>c.id===id)!;return {id,revision:l.revision,price:linePrice(l),offerId:l.offerId};})});}
      catch(e){return {ok:false as const,issues:[{lineId:'',title:'Checkout',reason:(e as Error).message}]};}
    },
    payOrder:async(id:string,success:boolean)=>{try{return await send<{ok:boolean;removed:number;kept:number;reason?:string}>('payment',{id,success});}catch(e){return {ok:false,removed:0,kept:0,reason:(e as Error).message};}},
    cancelOrder:(id:string)=>act('order.cancel',{id},'Order cancelled'),
    demoShip:(id:string)=>act('delivery.ship',{id,courier:'Demo Courier',tracking:'DEMO-'+id},'Shipment recorded'),
    ship:(id:string,courier:string,tracking:string)=>act('delivery.ship',{id,courier,tracking},'Shipment recorded'),
    confirmDelivery:(id:string)=>act('delivery.delivered',{id},'Delivery confirmed'),
    confirmReceipt:(id:string)=>act('delivery.receipt',{id},'Receipt confirmed; order completed'),
    saveReview:(id:string,_productId:string,rating:number,text:string)=>act('review.save',{id,rating,text},'Review saved'),
    removeReview:(id:string,_productId:string)=>act('review.remove',{id},'Review removed'),
    createCase:(c:Omit<Case,'id'|'status'|'createdAt'>)=>act('case.create',c,'Case submitted'),
    withdrawCase:(id:string)=>act('case.withdraw',{id},'Case withdrawn'),
    moderate:(id:string,enabled:boolean)=>act('listing.moderate',{id,enabled},'Listing updated'),
    setAccountStatus:(id:string,status:E.Account['status'])=>act('account.status',{id,status},'Account updated'),
    resolve:(id:string,note:string,refund:number)=>act('case.resolve',{id,note,refund},'Resolution saved'),
    executeRefund:(id:string)=>act('refund',{id},'Simulated refund processed'),
    saveSettings:(settings:E.State['settings'])=>act('settings.save',settings,'Settings saved'),
    saveListing:(input:{id?:string;modelId:string;price:number;stock:number;minOfferPct:number;condition:string;desc:string;enabled:boolean})=>act('listing.save',input,'Listing saved'),
    saveCategory:(name:string,old?:string)=>act('category.save',{name,old},'Category saved'),
    deleteCategory:(name:string)=>act('category.delete',{name},'Category removed'),
  };
}
type Store=ReturnType<typeof useImpl>;
const Ctx=createContext<Store>(null!);
export function StoreProvider({children}:{children:ReactNode}) {return <Ctx.Provider value={useImpl()}>{children}</Ctx.Provider>;}
export const useStore=()=>useContext(Ctx);
export function useRoute() {
  const get=()=>location.pathname;
  const [r,setR]=useState(get);
  useEffect(()=>{const f=()=>{setR(get());window.scrollTo(0,0);};window.addEventListener('popstate',f);return()=>window.removeEventListener('popstate',f);},[]);
  return r;
}
export function go(path:string, replace=false) {const target=/^\/(buyer|seller|admin|login)(\/|$)/.test(path)?path:'/buyer'+path;history[replace ? 'replaceState' : 'pushState']({},'',target);window.dispatchEvent(new PopStateEvent('popstate'));}
export type Issue={lineId:string;title:string;reason:string};
