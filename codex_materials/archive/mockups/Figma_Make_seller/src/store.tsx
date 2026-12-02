import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as D from './data'
import type { Address, Case, CartLine, Notice, Offer, Order, Product, Review } from './data'

export type Toast = { id: number; msg: string; kind: 'success' | 'error' | 'info' }
export type DemoMode = 'normal' | 'loading' | 'error'
export type User = { name: string; email: string; phone: string }
export type Issue = { lineId: string; title: string; reason: string }
export type PlaceResult = { ok: true; orders: Order[] } | { ok: false; issues: Issue[] }

export const fmt = (n: number) => 'RM ' + n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function countdown(ms: number) {
  if (ms <= 0) return '0s'
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s % 60}s`
  return `${s % 60}s`
}
export const fmtDate = (t: number) => new Date(t).toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

function useStoreImpl() {
  const init = useMemo(() => D.seed(), [])
  const [now, setNow] = useState(Date.now())
  const [user, setUser] = useState<User | null>(null)
  const [deactivated, setDeactivated] = useState(false)
  const [products, setProducts] = useState<Product[]>(D.PRODUCTS)
  const [addresses, setAddresses] = useState<Address[]>(init.addresses)
  const [notices, setNotices] = useState<Notice[]>(init.notices)
  const [wishlist, setWishlist] = useState<{ productId: string; note: string }[]>([{ productId: 'p1', note: 'Wait for price drop under RM1,150' }, { productId: 'p2', note: '' }])
  const [cart, setCart] = useState<CartLine[]>(init.cart)
  const [selected, setSelected] = useState<string[]>(['c1', 'c2', 'c3'])
  const [offers, setOffers] = useState<Offer[]>(init.offers)
  const [orders, setOrders] = useState<Order[]>(init.orders)
  const [reviews, setReviews] = useState<Review[]>(init.reviews)
  const [cases, setCases] = useState<Case[]>(init.cases)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [demoMode, setDemoMode] = useState<DemoMode>('normal')

  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])
  // Internal demo tracking: only the move to "in transit" is automatic, after the cooldown.
  useEffect(() => {
    setOrders((os) => os.some((o) => o.tracking === 'SHIPPED' && now - (o.shippedAt ?? now) >= D.SHIP_COOLDOWN_SEC * 1000)
      ? os.map((o) => (o.tracking === 'SHIPPED' && now - (o.shippedAt ?? now) >= D.SHIP_COOLDOWN_SEC * 1000 ? { ...o, tracking: 'IN_TRANSIT' as const } : o)) : os)
  }, [now])

  const toast = (msg: string, kind: Toast['kind'] = 'success') => {
    const id = Math.random()
    setToasts((t) => [...t, { id, msg, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500)
  }
  const uid = (p: string) => p + Math.random().toString(36).slice(2, 8)
  const product = (id: string) => products.find((p) => p.id === id)!
  const seller = (id: string) => D.SELLERS.find((s) => s.id === id)!
  const offerStatus = (o: Offer) => (o.status === 'PENDING' || o.status === 'ACCEPTED') && now > o.expiresAt ? 'EXPIRED' : o.status
  const orderStatus = (o: Order) => (o.status === 'AWAITING_PAYMENT' && now > o.payDeadline ? 'EXPIRED' : o.status)
  const isActiveOrder = (o: Order) => ['AWAITING_PAYMENT', 'PAID'].includes(orderStatus(o))
  // Current price a cart line would be charged at.
  const linePrice = (l: CartLine) => {
    const o = l.offerId ? offers.find((x) => x.id === l.offerId) : undefined
    if (o && offerStatus(o) === 'ACCEPTED' && o.accepted) return o.accepted
    return product(l.productId).price
  }

  const api = {
    now, user, deactivated, products, addresses, notices, wishlist, cart, selected, offers, orders, reviews, cases, toasts, demoMode,
    setDemoMode, setSelected, toast, product, seller, offerStatus, orderStatus, isActiveOrder, linePrice,
    dismissToast: (id: number) => setToasts((t) => t.filter((x) => x.id !== id)),
    login(email: string, pw: string) {
      if (email.toLowerCase() !== 'aisyah.rahman@example.my') return 'We could not find an account with that email.'
      if (pw !== 'secondlife1') return 'That password is incorrect. Please try again.'
      setUser({ name: 'Aisyah binti Rahman', email, phone: '+60 12-345 6789' }); setDeactivated(false); return null
    },
    register(name: string, email: string, phone: string) { setUser({ name, email, phone }); setDeactivated(false) },
    logout() { setUser(null) },
    reactivate() { setDeactivated(false) },
    deactivate() { setDeactivated(true); setUser(null) },
    updateProfile(p: User) { setUser(p) },
    saveAddress(a: Address) {
      setAddresses((as) => {
        let next = as.some((x) => x.id === a.id) ? as.map((x) => (x.id === a.id ? a : x)) : [...as, a]
        if (a.isDefault || !next.some((x) => x.isDefault)) { const id = a.isDefault ? a.id : next[0].id; next = next.map((x) => ({ ...x, isDefault: x.id === id })) }
        return next
      })
    },
    setDefaultAddress: (id: string) => setAddresses((as) => as.map((a) => ({ ...a, isDefault: a.id === id }))),
    removeAddress: (id: string) => setAddresses((as) => as.filter((a) => a.id !== id)),
    markNotice: (id: string) => setNotices((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x))),
    markAllNotices: () => setNotices((n) => n.map((x) => ({ ...x, read: true }))),
    toggleWish(pid: string) {
      const has = wishlist.some((w) => w.productId === pid)
      setWishlist((w) => (has ? w.filter((x) => x.productId !== pid) : [...w, { productId: pid, note: '' }]))
      toast(has ? 'Removed from wishlist' : 'Saved to wishlist')
    },
    setNote: (pid: string, note: string) => setWishlist((w) => w.map((x) => (x.productId === pid ? { ...x, note } : x))),
    addToCart(pid: string, qty = 1, offerId?: string) {
      const p = product(pid)
      if (p.stock <= 0) { toast('This item is out of stock', 'error'); return false }
      setCart((c) => {
        const ex = c.find((l) => l.productId === pid && l.offerId === offerId)
        if (ex) return c.map((l) => (l === ex ? { ...l, qty: offerId ? 1 : Math.min(p.stock, l.qty + qty), status: 'ACTIVE' } : l))
        const o = offerId ? offers.find((x) => x.id === offerId) : undefined
        const l: CartLine = { id: uid('c'), productId: pid, qty, unitPrice: o?.accepted ?? p.price, status: 'ACTIVE', offerId }
        return [...c, l]
      })
      toast(`${p.title} added to cart`)
      return true
    },
    setQty: (id: string, qty: number) => setCart((c) => c.map((l) => (l.id === id ? { ...l, qty: Math.max(1, qty) } : l))),
    refreshPrice: (id: string) => setCart((c) => c.map((l) => (l.id === id ? { ...l, unitPrice: linePrice(l) } : l))),
    removeLine(id: string) { setCart((c) => c.filter((l) => l.id !== id)); setSelected((s) => s.filter((x) => x !== id)) },
    moveLine(id: string, status: CartLine['status']) {
      setCart((c) => c.map((l) => (l.id === id ? { ...l, status } : l)))
      if (status === 'SAVED_FOR_LATER') setSelected((s) => s.filter((x) => x !== id))
      toast(status === 'SAVED_FOR_LATER' ? 'Saved for later' : 'Moved back to your cart')
    },
    createOffer(pid: string, price: number, note: string) {
      const o: Offer = { id: uid('o'), productId: pid, proposed: price, status: 'PENDING', expiresAt: Date.now() + 24 * 3600_000, createdAt: Date.now(), note }
      setOffers((os) => [o, ...os]); toast('Offer sent. The seller has 24 hours to respond.')
    },
    withdrawOffer(id: string) { setOffers((os) => os.map((o) => (o.id === id ? { ...o, status: 'WITHDRAWN' } : o))); toast('Offer withdrawn', 'info') },
    demoRespondOffer(id: string, accept: boolean) {
      setOffers((os) => os.map((o) => (o.id === id ? { ...o, status: accept ? 'ACCEPTED' : 'REJECTED', accepted: accept ? o.proposed : undefined, expiresAt: Date.now() + 24 * 3600_000 } : o)))
    },
    // Demo helpers that make the cart go stale so rollback can be shown.
    demoStale(kind: 'stock' | 'price' | 'cart', lineIds: string[]) {
      const l = cart.find((x) => x.id === lineIds[0]); if (!l) return
      if (kind === 'stock') setProducts((ps) => ps.map((p) => (p.id === l.productId ? { ...p, stock: Math.max(0, l.qty - 1) } : p)))
      if (kind === 'price') setProducts((ps) => ps.map((p) => (p.id === l.productId ? { ...p, price: p.price + 10 } : p)))
      if (kind === 'cart') setCart((c) => c.map((x) => (x.id === l.id ? { ...x, status: 'SAVED_FOR_LATER' } : x)))
    },
    // All-or-nothing: validate every selected line first, then create one order per seller.
    placeOrders(lineIds: string[], addressId: string): PlaceResult {
      const issues: Issue[] = []
      for (const id of lineIds) {
        const l = cart.find((x) => x.id === id)
        if (!l) { issues.push({ lineId: id, title: 'An item', reason: 'was removed from your cart on another device.' }); continue }
        const p = product(l.productId)
        if (l.status !== 'ACTIVE') issues.push({ lineId: id, title: p.title, reason: 'is no longer in your active cart.' })
        else if (p.stock <= 0) issues.push({ lineId: id, title: p.title, reason: 'is now out of stock.' })
        else if (l.qty > p.stock) issues.push({ lineId: id, title: p.title, reason: `only has ${p.stock} left, but you selected ${l.qty}.` })
        else if (linePrice(l) !== l.unitPrice) issues.push({ lineId: id, title: p.title, reason: `changed price from ${fmt(l.unitPrice)} to ${fmt(linePrice(l))}.` })
      }
      if (issues.length) return { ok: false, issues }
      const a = addresses.find((x) => x.id === addressId)!
      const addr = `${a.line1}, ${a.line2}, ${a.postcode} ${a.city}`
      const bySeller = new Map<string, CartLine[]>()
      lineIds.forEach((id) => { const l = cart.find((x) => x.id === id)!; const s = product(l.productId).sellerId; bySeller.set(s, [...(bySeller.get(s) ?? []), l]) })
      const created: Order[] = []
      let n = orders.length
      bySeller.forEach((ls, sid) => {
        const lines = ls.map((l) => ({ productId: l.productId, title: product(l.productId).title, qty: l.qty, unitPrice: l.unitPrice, cartLineId: l.id, cartLineQty: l.qty }))
        const subtotal = lines.reduce((s, l) => s + l.qty * l.unitPrice, 0)
        n += 1
        created.push({ id: `SL-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${String(n).padStart(4, '0')}`, sellerId: sid, lines, subtotal, shipping: D.SHIPPING_FEE, total: subtotal + D.SHIPPING_FEE, address: addr, createdAt: Date.now(), payDeadline: Date.now() + D.PAY_WINDOW_MIN * 60_000, status: 'AWAITING_PAYMENT', tracking: 'PENDING', failedAttempts: 0 })
      })
      setOrders((os) => [...created, ...os]) // cart is intentionally left untouched
      return { ok: true, orders: created }
    },
    payOrder(id: string, success: boolean): { ok: boolean; removed: number; kept: number; reason?: string } {
      const o = orders.find((x) => x.id === id)!
      if (orderStatus(o) !== 'AWAITING_PAYMENT') return { ok: false, removed: 0, kept: 0, reason: 'This order can no longer be paid.' }
      if (!success) { setOrders((os) => os.map((x) => (x.id === id ? { ...x, failedAttempts: x.failedAttempts + 1 } : x))); return { ok: false, removed: 0, kept: 0, reason: 'Payment was declined by the bank. You have not been charged.' } }
      const unchanged = (ol: Order['lines'][number]) => { const l = cart.find((x) => x.id === ol.cartLineId); return !!l && l.status === 'ACTIVE' && l.qty === ol.cartLineQty && l.unitPrice === ol.unitPrice }
      const rm = o.lines.filter(unchanged).map((l) => l.cartLineId)
      setCart((c) => c.filter((l) => !rm.includes(l.id)))
      setSelected((s) => s.filter((x) => !rm.includes(x)))
      setProducts((ps) => ps.map((p) => { const ol = o.lines.find((l) => l.productId === p.id); return ol ? { ...p, stock: Math.max(0, p.stock - ol.qty) } : p }))
      setOrders((os) => os.map((x) => (x.id === id ? { ...x, status: 'PAID' } : x)))
      return { ok: true, removed: rm.length, kept: o.lines.length - rm.length }
    },
    cancelOrder(id: string) { setOrders((os) => os.map((o) => (o.id === id ? { ...o, status: 'CANCELLED' } : o))); toast('Order cancelled. You were not charged.', 'info') },
    demoShip(id: string) { setOrders((os) => os.map((o) => (o.id === id && o.tracking === 'PENDING' && o.status === 'PAID' ? { ...o, tracking: 'SHIPPED', shippedAt: Date.now() } : o))) },
    confirmDelivery(id: string) { setOrders((os) => os.map((o) => (o.id === id && o.tracking === 'IN_TRANSIT' ? { ...o, tracking: 'DELIVERED', deliveredAt: Date.now() } : o))); toast('Delivery confirmed') },
    confirmReceipt(id: string) { setOrders((os) => os.map((o) => (o.id === id && o.tracking === 'DELIVERED' ? { ...o, status: 'COMPLETED' } : o))); toast('Receipt confirmed. Your order is complete.') },
    saveReview(orderId: string, productId: string, rating: number, text: string) {
      setReviews((rs) => (rs.some((r) => r.orderId === orderId && r.productId === productId) ? rs.map((r) => (r.orderId === orderId && r.productId === productId ? { ...r, rating, text } : r)) : [...rs, { id: uid('r'), orderId, productId, rating, text }]))
      toast('Rating saved')
    },
    removeReview(orderId: string, productId: string) { setReviews((rs) => rs.filter((r) => !(r.orderId === orderId && r.productId === productId))); toast('Rating removed', 'info') },
    createCase(c: Omit<Case, 'id' | 'status' | 'createdAt'>) { setCases((cs) => [{ ...c, id: uid('cs'), status: 'OPEN', createdAt: Date.now() }, ...cs]); toast('Case submitted. We will update you here.') },
    withdrawCase(id: string) { setCases((cs) => cs.map((c) => (c.id === id ? { ...c, status: 'WITHDRAWN' } : c))); toast('Case withdrawn', 'info') },
  }
  return api
}

export type Store = ReturnType<typeof useStoreImpl>
const Ctx = createContext<Store>(null as never)
export function StoreProvider({ children }: { children: ReactNode }) { const s = useStoreImpl(); return <Ctx.Provider value={s}>{children}</Ctx.Provider> }
export const useStore = () => useContext(Ctx)

// Hash-based navigation (works inside a WebView without server rewrites).
export function useRoute() {
  const get = () => location.hash.replace(/^#/, '') || '/products'
  const [r, setR] = useState(get)
  useEffect(() => { const f = () => { setR(get()); window.scrollTo(0, 0); document.getElementById('shell-scroll')?.scrollTo(0, 0) }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  return r
}
export const go = (p: string) => { location.hash = p }
