import { createContext, useContext, useState, type ReactNode } from 'react'
import * as D from './data'

export type Page = 'overview' | 'users' | 'listings' | 'categories' | 'orders' | 'delivery' | 'cases' | 'settings' | 'notifications'
export interface Toast { id: number; msg: string; tone: 'success' | 'error' }

function useStoreImpl() {
  const [users, setUsers] = useState(D.seedUsers)
  const [categories, setCategories] = useState(D.seedCategories)
  const [models] = useState(D.seedModels)
  const [listings, setListings] = useState(D.seedListings)
  const [orders, setOrders] = useState(D.seedOrders)
  const [cases, setCases] = useState(D.seedCases)
  const [settings, setSettings] = useState(D.seedSettings)
  const [notices, setNotices] = useState(D.seedNotices)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [page, setPage] = useState<Page>('overview')
  const [focusId, setFocusId] = useState<string | null>(null)

  const toast = (msg: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg, tone }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500)
  }
  const notify = (title: string, body: string, kind: D.Notice['kind']) =>
    setNotices(n => [{ id: 'N' + Date.now(), title, body, kind, at: new Date().toISOString(), read: false }, ...n])
  const patchOrder = (id: string, f: (o: D.Order) => D.Order) => setOrders(os => os.map(o => (o.id === id ? f(o) : o)))
  const now = () => new Date().toISOString()

  return {
    users, categories, models, listings, orders, cases, settings, notices, toasts, page, focusId,
    toast, setFocusId,
    go: (p: Page, id?: string) => { setPage(p); setFocusId(id ?? null); window.scrollTo(0, 0) },
    dismissToast: (id: number) => setToasts(t => t.filter(x => x.id !== id)),

    setUserStatus(id: string, status: D.User['status']) {
      const usr = users.find(x => x.id === id)!
      setUsers(us => us.map(x => (x.id === id ? { ...x, status } : x)))
      toast(`${usr.name} was ${status === 'SUSPENDED' ? 'suspended' : 'restored'}.`)
    },
    setListingStatus(id: string, status: D.Listing['status'], reason?: string) {
      setListings(ls => ls.map(x => (x.id === id ? { ...x, status, disabledReason: status === 'DISABLED' ? reason : undefined } : x)))
      toast(status === 'DISABLED' ? `Listing ${id} disabled. Purchase history is preserved.` : `Listing ${id} re-enabled.`)
    },
    saveCategory(name: string, id?: string): string | null {
      const n = name.trim()
      if (!n) return 'Category name is required.'
      if (n.length > 40) return 'Category name must be 40 characters or fewer.'
      if (categories.some(c => c.id !== id && c.name.toLowerCase() === n.toLowerCase())) return `A category named “${n}” already exists.`
      if (id) setCategories(cs => cs.map(c => (c.id === id ? { ...c, name: n } : c)))
      else setCategories(cs => [...cs, { id: 'CAT-' + (Date.now() % 100000), name: n }])
      toast(id ? `Category renamed to “${n}”.` : `Category “${n}” created.`)
      return null
    },
    deleteCategory(id: string): string | null {
      const refs = models.filter(m => m.categoryId === id)
      if (refs.length) return `Referenced by ${refs.length} model${refs.length > 1 ? 's' : ''}: ${refs.map(m => m.name).join(', ')}.`
      const c = categories.find(x => x.id === id)!
      setCategories(cs => cs.filter(x => x.id !== id))
      toast(`Category “${c.name}” deleted.`)
      return null
    },
    refundBlock(o: D.Order): string | null {
      if (o.refund) return o.refund.executedAt ? 'A refund has already been executed for this order. Duplicate refunds are blocked.' : 'A refund is already authorised for this order and awaiting payment processing.'
      if (o.payment.status !== 'PAID') return `Order has no captured payment (status ${o.status}), so it is not eligible for refund.`
      return null
    },
    authoriseRefund(c: D.Case, amount: number, reason: string): string | null {
      const o = orders.find(x => x.id === c.orderId)
      if (c.type !== 'ORDER_DISPUTE' || !o) return 'Only order disputes linked to an order can authorise refunds.'
      const block = this.refundBlock(o)
      if (block) return block
      const total = o.items.reduce((s, i) => s + i.price * i.qty, 0)
      if (!(amount > 0)) return 'Enter a refund amount greater than RM 0.00.'
      if (amount > total) return `Amount cannot exceed the order total of ${D.rm(total)}.`
      if (reason.trim().length < 5) return 'Provide a reason of at least 5 characters.'
      patchOrder(o.id, x => ({ ...x, refund: { amount, reason: reason.trim(), caseId: c.id, authorisedBy: D.ADMIN_NAME, authorisedAt: now() } }))
      notify('Refund awaiting processing', `Refund of ${D.rm(amount)} for ${o.id} is authorised and awaiting payment processing.`, 'order')
      toast(`Refund of ${D.rm(amount)} authorised. Payment processing has not run yet.`)
      return null
    },
    executeRefund(orderId: string) {
      const o = orders.find(x => x.id === orderId)
      if (!o?.refund || o.refund.executedAt || o.payment.status !== 'PAID') { toast('Refund cannot be processed: nothing authorised or already executed.', 'error'); return }
      patchOrder(orderId, x => ({ ...x, payment: { ...x.payment, status: 'REFUNDED' }, refund: { ...x.refund!, executedAt: now(), ref: 'SIM-RFD-' + (7100 + Math.floor(Math.random() * 800)) } }))
      toast(`Simulated payment processing recorded the refund for ${orderId}.`)
    },
    startReview(id: string) { setCases(cs => cs.map(c => (c.id === id ? { ...c, status: 'IN_REVIEW' } : c))); toast(`Case ${id} moved to IN_REVIEW.`) },
    resolveCase(id: string, decision: string, note: string) {
      setCases(cs => cs.map(c => (c.id === id ? { ...c, status: 'RESOLVED', resolver: D.ADMIN_NAME, decision, note: note.trim(), resolvedAt: now() } : c)))
      toast(`Case ${id} resolved: ${decision}.`)
    },
    markShipped(id: string) {
      patchOrder(id, o => ({ ...o, delivery: { shippedAt: now(), cooldownMin: settings.cooldownMin, transitDueAt: new Date(Date.now() + settings.cooldownMin * 60e3).toISOString() } }))
      toast(`Shipment recorded. In-transit deadline uses the current ${settings.cooldownMin}-minute cooldown.`)
    },
    advance(id: string, step: 'transit' | 'delivered' | 'received' | 'complete') {
      patchOrder(id, o => {
        const d = { ...o.delivery }
        if (step === 'transit') d.transitAt = now()
        if (step === 'delivered') d.deliveredAt = now()
        if (step === 'received') d.receivedAt = now()
        return { ...o, delivery: d, status: step === 'complete' ? 'COMPLETED' : o.status }
      })
      toast({ transit: 'Shipment moved to IN_TRANSIT.', delivered: 'Buyer marked parcel as delivered.', received: 'Buyer confirmed receipt.', complete: 'Order completed.' }[step])
    },
    saveSettings(s: Omit<D.Settings, 'updatedBy' | 'updatedAt'>) {
      setSettings({ ...s, updatedBy: D.ADMIN_NAME, updatedAt: now() })
      toast('Settings saved. Only future deadlines use the new values.')
    },
    markRead: (id: string) => setNotices(n => n.map(x => (x.id === id ? { ...x, read: true } : x))),
    markAllRead() { setNotices(n => n.map(x => ({ ...x, read: true }))); toast('All notifications marked as read.') },
  }
}
export type Store = ReturnType<typeof useStoreImpl>
const Ctx = createContext<Store>(null!)
export const StoreProvider = ({ children }: { children: ReactNode }) => <Ctx.Provider value={useStoreImpl()}>{children}</Ctx.Provider>
export const useStore = () => useContext(Ctx)
export const orderTotal = (o: D.Order) => o.items.reduce((s, i) => s + i.price * i.qty, 0)
export type Stage = 'NOT_SHIPPED' | 'SHIPPED' | 'IN_TRANSIT' | 'DELIVERED' | 'RECEIVED'
export const stageOf = (o: D.Order): Stage => (o.delivery.receivedAt ? 'RECEIVED' : o.delivery.deliveredAt ? 'DELIVERED' : o.delivery.transitAt ? 'IN_TRANSIT' : o.delivery.shippedAt ? 'SHIPPED' : 'NOT_SHIPPED')
