import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { seed, fmtAddr, type S, type Offer, type OfferStatus, type Order, type Address, type CartLine, type User } from './data'

export const SHIPPING_FEE = 8
export const PAY_WINDOW_MS = 24 * 3600_000
export const OFFER_WINDOW_MS = 24 * 3600_000

export interface Toast { id: number; msg: string; tone: 'success' | 'error' | 'info' }
export interface Settings { networkError: boolean; cooldown: number }
export interface Issue { lineId?: string; text: string }

export const offerStatus = (o: Offer, now: number): OfferStatus =>
  (o.status === 'PENDING' || o.status === 'ACCEPTED') && o.expiresAt < now ? 'EXPIRED' : o.status

export function fmtDur(ms: number) {
  if (ms <= 0) return '0s'
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s % 60}s`
  return `${s}s`
}
export const fmtDate = (t: number) => new Date(t).toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const orderTotal = (o: Order) => o.lines.reduce((a, l) => a + l.qty * l.price, 0) + o.shipping

function validate(s: S, now: number): Issue[] {
  const lines = s.cart.filter((l) => l.status === 'ACTIVE' && s.selected.includes(l.id))
  if (!lines.length) return [{ text: 'Select at least one item in your cart.' }]
  const issues: Issue[] = []
  for (const l of lines) {
    const p = s.products.find((x) => x.id === l.productId)!
    if (p.stock <= 0) { issues.push({ lineId: l.id, text: `${p.title} is out of stock.` }); continue }
    if (l.qty > p.stock) issues.push({ lineId: l.id, text: `Only ${p.stock} left of ${p.title}, but you have ${l.qty} in your cart.` })
    if (l.offerId) {
      const o = s.offers.find((x) => x.id === l.offerId)
      if (!o || offerStatus(o, now) !== 'ACCEPTED') issues.push({ lineId: l.id, text: `Your offer on ${p.title} has expired. The listed price now applies.` })
    } else if (p.price !== l.price) {
      issues.push({ lineId: l.id, text: `The price of ${p.title} changed from RM ${l.price.toFixed(2)} to RM ${p.price.toFixed(2)}.` })
    }
  }
  return issues
}

function useStoreImpl() {
  const [s, setS] = useState<S>(() => {
    const d = seed()
    return d
  })
  const ref = useRef(s)
  ref.current = s
  const set = useCallback((fn: (s: S) => S) => setS(fn), [])
  const [now, setNow] = useState(Date.now())
  const [settings, setSettings] = useState<Settings>({ networkError: false, cooldown: 30 })
  const [toasts, setToasts] = useState<Toast[]>([])
  const [hash, setHash] = useState(() => window.location.hash.replace(/^#\/?/, ''))
  const cd = useRef(settings.cooldown)
  cd.current = settings.cooldown

  useEffect(() => {
    const h = () => {
      setHash(window.location.hash.replace(/^#\/?/, ''))
      document.querySelectorAll('[data-scroller]').forEach((e) => e.scrollTo(0, 0))
    }
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])

  useEffect(() => {
    const t = setInterval(() => {
      const n = Date.now()
      setNow(n)
      set((st) => {
        let ch = false
        const orders = st.orders.map((o) => {
          if (o.status === 'AWAITING_PAYMENT' && o.payBy < n) { ch = true; return { ...o, status: 'EXPIRED' as const } }
          if (o.status === 'PAID' && o.tracking === 'SHIPPED' && o.shippedAt! + cd.current * 1000 <= n) { ch = true; return { ...o, tracking: 'IN_TRANSIT' as const } }
          return o
        })
        return ch ? { ...st, orders } : st
      })
    }, 1000)
    return () => clearInterval(t)
  }, [set])

  const toast = useCallback((msg: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, msg, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])
  const nav = useCallback((to: string) => { window.location.hash = '/' + to }, [])

  const a = useMemo(() => {
    const notice = (title: string, body: string) =>
      (st: S): S => ({ ...st, notices: [{ id: 'n' + Math.random(), title, body, at: Date.now(), read: false }, ...st.notices] })
    const upOrder = (id: string, f: (o: Order) => Order) => set((st) => ({ ...st, orders: st.orders.map((o) => (o.id === id ? f(o) : o)) }))
    return {
      login: (user?: User) => set((st) => ({ ...st, user: user ?? st.profile, profile: user ?? st.profile })),
      logout: () => { set((st) => ({ ...st, user: null })); nav('products') },
      saveProfile: (u: User) => set((st) => ({ ...st, profile: u, user: u })),
      saveAddress: (ad: Address) => set((st) => {
        let list = st.addresses.some((x) => x.id === ad.id) ? st.addresses.map((x) => (x.id === ad.id ? ad : x)) : [...st.addresses, ad]
        if (ad.isDefault) list = list.map((x) => ({ ...x, isDefault: x.id === ad.id }))
        else if (!list.some((x) => x.isDefault)) list = list.map((x, k) => ({ ...x, isDefault: k === 0 }))
        return { ...st, addresses: list }
      }),
      deleteAddress: (id: string) => set((st) => {
        const list = st.addresses.filter((x) => x.id !== id)
        if (list.length && !list.some((x) => x.isDefault)) list[0] = { ...list[0], isDefault: true }
        return { ...st, addresses: list }
      }),
      setDefaultAddress: (id: string) => set((st) => ({ ...st, addresses: st.addresses.map((x) => ({ ...x, isDefault: x.id === id })) })),
      readNotice: (id: string) => set((st) => ({ ...st, notices: st.notices.map((x) => (x.id === id ? { ...x, read: true } : x)) })),
      readAllNotices: () => set((st) => ({ ...st, notices: st.notices.map((x) => ({ ...x, read: true })) })),
      deactivate: () => set((st) => ({ ...st, deactivated: true })),
      reactivate: () => set((st) => ({ ...st, deactivated: false })),

      toggleWish: (pid: string) => set((st) => ({ ...st, wishlist: st.wishlist.some((w) => w.productId === pid) ? st.wishlist.filter((w) => w.productId !== pid) : [...st.wishlist, { productId: pid, note: '' }] })),
      setNote: (pid: string, note: string) => set((st) => ({ ...st, wishlist: st.wishlist.map((w) => (w.productId === pid ? { ...w, note } : w)) })),

      addToCart: (pid: string, qty = 1, offer?: Offer) => set((st) => {
        const p = st.products.find((x) => x.id === pid)!
        const ex = st.cart.find((l) => l.productId === pid)
        const price = offer ? offer.accepted ?? offer.proposed : p.price
        if (ex) {
          const q = offer ? 1 : ex.qty + qty
          return { ...st, cart: st.cart.map((l) => (l.id === ex.id ? { ...l, qty: q, price: offer ? price : l.price, offerId: offer ? offer.id : l.offerId, status: 'ACTIVE' as const } : l)), selected: st.selected.includes(ex.id) ? st.selected : [...st.selected, ex.id] }
        }
        const id = 'c' + Math.random().toString(36).slice(2, 7)
        return { ...st, cart: [...st.cart, { id, productId: pid, qty, price, offerId: offer?.id, status: 'ACTIVE' }], selected: p.stock > 0 ? [...st.selected, id] : st.selected }
      }),
      setQty: (id: string, qty: number) => set((st) => ({ ...st, cart: st.cart.map((l) => (l.id === id ? { ...l, qty: Math.max(1, qty) } : l)) })),
      removeLine: (id: string) => set((st) => ({ ...st, cart: st.cart.filter((l) => l.id !== id), selected: st.selected.filter((x) => x !== id) })),
      setLineStatus: (id: string, status: CartLine['status']) => set((st) => ({ ...st, cart: st.cart.map((l) => (l.id === id ? { ...l, status } : l)), selected: status === 'SAVED_FOR_LATER' ? st.selected.filter((x) => x !== id) : st.selected })),
      toggleSelect: (id: string) => set((st) => ({ ...st, selected: st.selected.includes(id) ? st.selected.filter((x) => x !== id) : [...st.selected, id] })),
      useListedPrice: (id: string) => set((st) => ({ ...st, cart: st.cart.map((l) => (l.id === id ? { ...l, offerId: undefined, price: st.products.find((p) => p.id === l.productId)!.price } : l)) })),
      simulateStale: (kind: 'stock' | 'price') => {
        const st = ref.current
        const l = st.cart.find((x) => x.status === 'ACTIVE' && st.selected.includes(x.id) && !x.offerId && st.products.find((p) => p.id === x.productId)!.stock > 0)
        if (!l) { toast('Select an in-stock item without an offer price first.', 'info'); return }
        set((s2) => ({ ...s2, products: s2.products.map((p) => (p.id === l.productId ? (kind === 'stock' ? { ...p, stock: 0 } : { ...p, price: p.price + 20 }) : p)) }))
        toast(kind === 'stock' ? 'Prototype: the seller sold the last unit of a selected item.' : 'Prototype: the seller raised the price of a selected item by RM 20.', 'info')
      },

      makeOffer: (pid: string, amount: number, message: string) => set((st) => ({ ...st, offers: [{ id: 'of' + Math.random().toString(36).slice(2, 6), productId: pid, proposed: amount, status: 'PENDING', createdAt: Date.now(), expiresAt: Date.now() + OFFER_WINDOW_MS, message }, ...st.offers] })),
      withdrawOffer: (id: string) => set((st) => ({ ...st, offers: st.offers.map((o) => (o.id === id ? { ...o, status: 'WITHDRAWN' as const } : o)) })),
      respondOffer: (id: string, how: 'accept' | 'counter' | 'decline') => set((st) => ({
        ...st,
        offers: st.offers.map((o) => {
          if (o.id !== id) return o
          if (how === 'decline') return { ...o, status: 'DECLINED' as const }
          const p = st.products.find((x) => x.id === o.productId)!
          return { ...o, status: 'ACCEPTED' as const, accepted: how === 'accept' ? o.proposed : Math.round((o.proposed + p.price) / 2), expiresAt: Date.now() + OFFER_WINDOW_MS }
        }),
      })),

      // All-or-nothing: either every seller order is created or none is.
      placeOrders: (addressId: string): { ok: true; count: number } | { ok: false; issues: Issue[] } => {
        const st = ref.current
        const issues = validate(st, Date.now())
        const addr = st.addresses.find((x) => x.id === addressId)
        if (!addr) issues.unshift({ text: 'Choose a delivery address.' })
        if (issues.length) return { ok: false, issues }
        const lines = st.cart.filter((l) => l.status === 'ACTIVE' && st.selected.includes(l.id))
        const bySeller = new Map<string, CartLine[]>()
        lines.forEach((l) => { const sid = st.products.find((p) => p.id === l.productId)!.sellerId; bySeller.set(sid, [...(bySeller.get(sid) ?? []), l]) })
        const created: Order[] = [...bySeller].map(([sellerId, ls], i) => ({
          id: `SL-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${String(60 + st.orders.length + i).padStart(4, '0')}`,
          sellerId, shipping: SHIPPING_FEE, status: 'AWAITING_PAYMENT', tracking: 'PENDING', createdAt: Date.now(), payBy: Date.now() + PAY_WINDOW_MS, address: fmtAddr(addr!),
          lines: ls.map((l) => ({ cartLineId: l.id, productId: l.productId, qty: l.qty, price: l.price })),
        }))
        set((s2) => ({ ...s2, orders: [...created, ...s2.orders] }))
        return { ok: true, count: created.length }
      },
      pay: (id: string, outcome: 'success' | 'decline'): { ok: boolean; msg?: string } => {
        const st = ref.current
        const o = st.orders.find((x) => x.id === id)!
        if (o.status !== 'AWAITING_PAYMENT' || o.payBy < Date.now()) return { ok: false, msg: 'The payment window has ended for this order.' }
        const short = o.lines.find((l) => st.products.find((p) => p.id === l.productId)!.stock < l.qty)
        const fail = outcome === 'decline' ? 'Your bank did not approve the payment. Please try again or choose another method.' : short ? 'One of the items is no longer available in this quantity. Your card was not charged.' : ''
        if (fail) { upOrder(id, (x) => ({ ...x, paymentFailure: fail })); return { ok: false, msg: fail } }
        set((s2) => {
          const cart = s2.cart.filter((l) => {
            const ol = o.lines.find((x) => x.cartLineId === l.id)
            return !(ol && ol.qty === l.qty && ol.price === l.price) // keep lines edited since checkout
          })
          return {
            ...notice('Payment received', `Order ${o.id} is paid. The seller will ship it soon.`)(s2),
            cart, selected: s2.selected.filter((x) => cart.some((l) => l.id === x)),
            products: s2.products.map((p) => { const l = o.lines.find((x) => x.productId === p.id); return l ? { ...p, stock: p.stock - l.qty } : p }),
            orders: s2.orders.map((x) => (x.id === id ? { ...x, status: 'PAID' as const, paymentFailure: undefined } : x)),
          }
        })
        return { ok: true }
      },
      cancelOrder: (id: string) => upOrder(id, (o) => (o.status === 'AWAITING_PAYMENT' ? { ...o, status: 'CANCELLED' } : o)),
      sellerShip: (id: string) => upOrder(id, (o) => ({ ...o, tracking: 'SHIPPED', shippedAt: Date.now() })),
      skipCooldown: (id: string) => upOrder(id, (o) => ({ ...o, tracking: 'IN_TRANSIT' })),
      confirmDelivery: (id: string) => upOrder(id, (o) => (o.tracking === 'IN_TRANSIT' ? { ...o, tracking: 'DELIVERED' } : o)),
      confirmReceipt: (id: string) => upOrder(id, (o) => (o.tracking === 'DELIVERED' ? { ...o, status: 'COMPLETED' } : o)),

      saveReview: (orderId: string, productId: string, rating: number, comment: string) => set((st) => {
        const ex = st.reviews.find((r) => r.orderId === orderId && r.productId === productId)
        return { ...st, reviews: ex ? st.reviews.map((r) => (r === ex ? { ...r, rating, comment } : r)) : [...st.reviews, { id: 'r' + Math.random(), orderId, productId, rating, comment }] }
      }),
      removeReview: (orderId: string, productId: string) => set((st) => ({ ...st, reviews: st.reviews.filter((r) => !(r.orderId === orderId && r.productId === productId)) })),
      openCase: (c: { sellerId: string; orderId: string; productId: string; reason: string; detail: string }) => set((st) => ({ ...st, cases: [{ ...c, id: 'CS-' + (1009 + st.cases.length), status: 'OPEN', createdAt: Date.now() }, ...st.cases] })),
      withdrawCase: (id: string) => set((st) => ({ ...st, cases: st.cases.map((c) => (c.id === id ? { ...c, status: 'WITHDRAWN' as const } : c)) })),
      reset: () => set((st) => ({ ...seed(), user: st.user })),
    }
  }, [set, nav, toast])

  return { s, now, a, toast, toasts, nav, route: hash.split('?')[0].split('/').filter(Boolean), settings, setSettings }
}

type Store = ReturnType<typeof useStoreImpl>
const Ctx = createContext<Store>(null as never)
export function StoreProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useStoreImpl()}>{children}</Ctx.Provider>
}
export const useApp = () => useContext(Ctx)
