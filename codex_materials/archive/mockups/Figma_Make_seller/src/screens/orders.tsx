import { useState } from 'react'
import { Banner, Button, Card, Chip, Dialog, EmptyState, Help, Icon, LinkButton, PageHeader, ProductImage, Spinner, Stars, Tabs, TRACK_LABEL, cx, orderChip, rm, trackChip } from '../components/ui'
import { sellerOf, type Order, type Tracking } from '../lib/data'
import { fmtDate, fmtDur, orderTotal, useApp } from '../lib/store'
import { ReviewDialog } from './after'

const STEPS: Tracking[] = ['PENDING', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED']
const STEP_NOTE: Record<Tracking, string> = { PENDING: 'Waiting for the seller to ship', SHIPPED: 'Seller handed over the parcel', IN_TRANSIT: 'On its way to you', DELIVERED: 'You confirmed it arrived' }

export function TrackingCard({ o }: { o: Order }) {
  const { a, now, settings, toast } = useApp()
  const [blocked, setBlocked] = useState('')
  const idx = STEPS.indexOf(o.tracking)
  const paid = o.status === 'PAID' || o.status === 'COMPLETED'
  const left = o.shippedAt ? o.shippedAt + settings.cooldown * 1000 - now : 0
  const canDeliver = o.status === 'PAID' && o.tracking === 'IN_TRANSIT'
  const canReceive = o.status === 'PAID' && o.tracking === 'DELIVERED'
  const tryDeliver = () => {
    if (!canDeliver) { setBlocked(o.tracking === 'SHIPPED' ? `Too early to confirm. Your parcel is still being picked up. Confirm Delivery unlocks once it is in transit (about ${fmtDur(left)}).` : o.tracking === 'PENDING' ? 'Too early to confirm. The seller has not shipped this order yet.' : 'Delivery is already confirmed.'); return }
    setBlocked(''); a.confirmDelivery(o.id); toast('Delivery confirmed. Please check your items, then confirm receipt.')
  }
  const tryReceive = () => {
    if (!canReceive) { setBlocked(o.status === 'COMPLETED' ? 'You already confirmed receipt for this order.' : 'Confirm Delivery first. Receipt can only be confirmed after the parcel is marked Delivered.'); return }
    setBlocked(''); a.confirmReceipt(o.id); toast('Thanks. Your order is complete.')
  }
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">Tracking</h2>{trackChip(o.tracking)}<Chip tone="amber" className="ml-auto">Internal demo tracking</Chip></div>
      {!paid ? <Banner tone="info">Tracking starts after payment is received.</Banner> : (
        <>
          <ol className="space-y-0">
            {STEPS.map((st, i) => {
              const done = i < idx || (i === idx && (st === 'DELIVERED' || false)), now_ = i === idx
              return (
                <li key={st} className="flex gap-3" aria-current={now_ ? 'step' : undefined}>
                  <div className="flex flex-col items-center"><span className={cx('grid size-8 place-items-center rounded-full text-sm font-bold ring-2', i < idx || (now_ && st === 'DELIVERED') ? 'bg-emerald-700 text-white ring-emerald-700' : now_ ? 'bg-white text-emerald-800 ring-emerald-700' : 'bg-white text-slate-500 ring-slate-300')}>{done ? <Icon n="check" className="size-4" /> : i + 1}</span>{i < 3 && <span className={cx('w-0.5 flex-1 min-h-6', i < idx ? 'bg-emerald-700' : 'bg-slate-300')} />}</div>
                  <div className="pb-4"><p className={cx('font-semibold', now_ ? 'text-emerald-800' : i < idx ? 'text-slate-900' : 'text-slate-600')}>{TRACK_LABEL[st]}</p><p className="text-sm text-slate-600">{STEP_NOTE[st]}</p>
                    {st === 'SHIPPED' && now_ && <p className="mt-1 flex items-center gap-1 text-sm font-medium text-sky-800"><Icon n="clock" className="size-4" />Moves to In transit automatically in {fmtDur(left)} (cooldown {settings.cooldown}s)</p>}
                    {st === 'SHIPPED' && o.shippedAt && i <= idx && <p className="text-xs text-slate-500">Shipped {fmtDate(o.shippedAt)}</p>}
                  </div>
                </li>)
            })}
          </ol>
          {o.status === 'COMPLETED' && <Banner tone="success" title="Order completed">You confirmed receipt. Delivery stays marked Delivered in your history.</Banner>}
          <div className="grid gap-2 @md:grid-cols-2">
            <Button aria-disabled={!canDeliver} v={canDeliver ? 'primary' : 'secondary'} onClick={tryDeliver}><Icon n="truck" />Confirm Delivery</Button>
            <Button aria-disabled={!canReceive} v={canReceive ? 'primary' : 'secondary'} onClick={tryReceive}><Icon n="check" />Confirm Receipt</Button>
          </div>
          {blocked && <Banner tone="warn" title="Not available yet">{blocked}</Banner>}
          <Help><p>Confirm Delivery becomes available once your parcel is in transit. After it is marked Delivered, check your items and confirm receipt to complete the order and leave a review.</p></Help>
          {o.status === 'PAID' && o.tracking === 'PENDING' && (
            <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200"><p className="text-sm font-semibold">Prototype: seller actions</p><p className="mb-2 text-sm text-slate-600">In the real app the seller ships. Trigger it here.</p><Button v="secondary" onClick={() => a.sellerShip(o.id)}>Seller marks as shipped</Button></div>)}
          {o.status === 'PAID' && o.tracking === 'SHIPPED' && <Button v="ghost" onClick={() => a.skipCooldown(o.id)}>Prototype: skip the wait</Button>}
        </>)}
    </Card>
  )
}

function OrderRow({ o }: { o: Order }) {
  const { s, now } = useApp()
  const first = s.products.find((p) => p.id === o.lines[0].productId)!
  return (
    <Card className="!p-0">
      <a href={'#/order/' + o.id} className="block rounded-xl p-4 hover:bg-slate-50 @md:p-5">
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold">{sellerOf(o.sellerId).name}</span><span className="text-xs text-slate-600">{o.id}</span><span className="ml-auto flex gap-1.5">{orderChip(o.status)}{o.status === 'PAID' && trackChip(o.tracking)}</span></div>
        <div className="mt-3 flex gap-3">
          <div className="w-16 shrink-0"><ProductImage p={first} className="rounded-lg" /></div>
          <div className="min-w-0 flex-1"><p className="truncate font-medium">{first.title}{o.lines.length > 1 && ` + ${o.lines.length - 1} more`}</p><p className="text-sm text-slate-600">Placed {fmtDate(o.createdAt)}</p>
            {o.status === 'AWAITING_PAYMENT' && <p className="mt-1 flex items-center gap-1 text-sm font-medium text-amber-800"><Icon n="clock" className="size-4" />Pay within {fmtDur(o.payBy - now)}{o.paymentFailure && ' · Last payment failed'}</p>}
          </div>
          <p className="font-bold">{rm(orderTotal(o))}</p><Icon n="right" className="my-auto size-5 text-slate-400" />
        </div>
      </a>
    </Card>
  )
}

export function Orders() {
  const { s } = useApp()
  const [tab, setTab] = useState('all')
  const f: Record<string, (o: Order) => boolean> = { all: () => true, pay: (o) => o.status === 'AWAITING_PAYMENT', going: (o) => o.status === 'PAID', done: (o) => o.status === 'COMPLETED', closed: (o) => o.status === 'CANCELLED' || o.status === 'EXPIRED' }
  const list = s.orders.filter(f[tab])
  return (
    <div>
      <PageHeader title="My orders" sub="Each seller order is paid and tracked separately." actions={<div className="flex gap-2"><LinkButton to="reviews" v="secondary">Reviews</LinkButton><LinkButton to="cases" v="secondary">Help cases</LinkButton></div>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'All' }, { id: 'pay', label: 'To pay', count: s.orders.filter(f.pay).length }, { id: 'going', label: 'In progress', count: s.orders.filter(f.going).length }, { id: 'done', label: 'Completed' }, { id: 'closed', label: 'Closed' }]} />
      {list.length === 0 ? <EmptyState icon="box" title="No orders here" body="Orders in this status will show up here." action={<LinkButton to="products">Start shopping</LinkButton>} /> :
        <ul className="grid gap-3 @5xl:grid-cols-2">{list.map((o) => <li key={o.id}><OrderRow o={o} /></li>)}</ul>}
    </div>
  )
}

export function OrderDetail({ id }: { id: string }) {
  const { s, a, now, toast } = useApp()
  const o = s.orders.find((x) => x.id === id)
  const [cancel, setCancel] = useState(false)
  const [review, setReview] = useState<string | null>(null)
  if (!o) return <EmptyState icon="box" title="Order not found" body="We could not find that order." action={<LinkButton to="orders">My orders</LinkButton>} />
  const sel = sellerOf(o.sellerId)
  const sub = o.lines.reduce((t, l) => t + l.qty * l.price, 0)
  return (
    <div>
      <PageHeader title={`Order ${o.id}`} back={{ to: 'orders', label: 'My orders' }} sub={`Placed ${fmtDate(o.createdAt)} from ${sel.name}`} actions={<div className="flex gap-2">{orderChip(o.status)}{o.status === 'PAID' && trackChip(o.tracking)}</div>} />
      <div className="grid gap-5 @5xl:grid-cols-[1fr_420px]">
        <div className="space-y-4">
          {o.status === 'AWAITING_PAYMENT' && (
            <Banner tone={o.paymentFailure ? 'error' : 'warn'} title={o.paymentFailure ? 'Payment failed' : 'Payment needed'} action={<div className="flex flex-wrap gap-2"><LinkButton to={'pay/' + o.id}>{o.paymentFailure ? 'Try payment again' : 'Pay ' + rm(orderTotal(o))}</LinkButton><Button v="secondary" onClick={() => setCancel(true)}>Cancel order</Button></div>}>
              {o.paymentFailure && <p className="mb-1">{o.paymentFailure}</p>}Pay by {fmtDate(o.payBy)}. Time left: <b>{fmtDur(o.payBy - now)}</b>. This order is not held for you after the deadline.
            </Banner>)}
          {o.status === 'EXPIRED' && <Banner tone="error" title="Order expired">The payment deadline passed on {fmtDate(o.payBy)}. Nothing was charged. Add the items to your cart again if they are still available.</Banner>}
          {o.status === 'CANCELLED' && <Banner tone="info" title="Order cancelled">You cancelled this order before paying. Nothing was charged.</Banner>}
          {o.status === 'PAID' && <p className="text-sm text-slate-600">Paid orders cannot be cancelled here. If something is wrong after delivery, <a className="font-semibold text-emerald-800 underline" href="#/cases">open a help case</a>.</p>}
          <Card>
            <h2 className="mb-2 font-semibold">Items</h2>
            <ul className="divide-y divide-slate-100">
              {o.lines.map((l) => {
                const p = s.products.find((x) => x.id === l.productId)!
                const r = s.reviews.find((x) => x.orderId === o.id && x.productId === p.id)
                return (
                  <li key={p.id} className="py-3"><div className="flex gap-3"><div className="w-16 shrink-0"><ProductImage p={p} className="rounded-lg" /></div><div className="min-w-0 flex-1"><a href={'#/product/' + p.id} className="font-medium hover:underline">{p.title}</a><p className="text-sm text-slate-600">Qty {l.qty} × {rm(l.price)}</p></div><p className="font-semibold">{rm(l.qty * l.price)}</p></div>
                    {o.status === 'COMPLETED' && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50 p-2 pl-3 text-sm">{r ? <><Stars value={r.rating} /><span className="text-slate-700">Your rating</span></> : <span className="text-emerald-900">How was this item?</span>}<Button v="secondary" className="ml-auto" onClick={() => setReview(p.id)}>{r ? 'Edit rating' : 'Rate item'}</Button></div>)}
                  </li>)
              })}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm"><div className="flex justify-between"><dt>Items</dt><dd>{rm(sub)}</dd></div><div className="flex justify-between"><dt>Delivery</dt><dd>{rm(o.shipping)}</dd></div><div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{rm(orderTotal(o))}</dd></div></dl>
          </Card>
          <Card><h2 className="mb-1 font-semibold">Delivery address</h2><p className="text-sm text-slate-700">{o.address}</p></Card>
          <div className="flex flex-wrap gap-2"><LinkButton to="cases" v="secondary"><Icon n="flag" className="size-4" />Report a problem</LinkButton>{(o.status === 'PAID' || o.status === 'COMPLETED') && <LinkButton to={'track/' + o.id} v="secondary"><Icon n="truck" className="size-4" />Open tracking page</LinkButton>}</div>
        </div>
        <div><TrackingCard o={o} /></div>
      </div>
      <Dialog open={cancel} title="Cancel this order?" onClose={() => setCancel(false)} actions={<><Button v="secondary" onClick={() => setCancel(false)}>Keep order</Button><Button v="danger" onClick={() => { a.cancelOrder(o.id); setCancel(false); toast('Order cancelled. You were not charged.', 'info') }}>Cancel order</Button></>}>
        <p>This order has not been paid, so nothing will be charged. The items stay in your cart so you can order them again.</p>
      </Dialog>
      {review && <ReviewDialog orderId={o.id} productId={review} onClose={() => setReview(null)} />}
    </div>
  )
}

export function Track({ id }: { id: string }) {
  const { s } = useApp()
  const o = s.orders.find((x) => x.id === id)
  if (!o) return <EmptyState icon="box" title="Order not found" body="We could not find that order." action={<LinkButton to="orders">My orders</LinkButton>} />
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Track order" sub={`${o.id} · ${sellerOf(o.sellerId).name}`} back={{ to: 'order/' + o.id, label: 'Order details' }} />
      <TrackingCard o={o} />
    </div>
  )
}

export function Pay({ id }: { id: string }) {
  const { s, a, now, nav, toast } = useApp()
  const o = s.orders.find((x) => x.id === id)
  const [method, setMethod] = useState('fpx'), [outcome, setOutcome] = useState<'success' | 'decline'>('success')
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [done, setDone] = useState(false)
  if (!o) return <EmptyState icon="box" title="Order not found" body="We could not find that order." action={<LinkButton to="orders">My orders</LinkButton>} />
  const total = orderTotal(o)
  if (done || o.status === 'PAID' || o.status === 'COMPLETED') return (
    <div className="mx-auto max-w-md"><Card className="text-center"><div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-800"><Icon n="check" className="size-8" /></div><h1 className="mt-4 text-xl font-bold">Payment received</h1><p className="mt-1 text-sm text-slate-600">{rm(total)} paid for order {o.id}. The seller will ship it soon. (Simulated payment.)</p>
      <div className="mt-5 flex flex-col gap-2"><LinkButton to={'order/' + o.id} block>View order and tracking</LinkButton><LinkButton to="orders" v="secondary" block>Pay another seller order</LinkButton></div></Card></div>)
  if (o.status !== 'AWAITING_PAYMENT') return (
    <div className="mx-auto max-w-md"><PageHeader title="Payment unavailable" back={{ to: 'order/' + o.id, label: 'Order details' }} />
      <Banner tone="error" title={o.status === 'EXPIRED' ? 'The payment window has ended' : 'This order was cancelled'}>You can not pay for this order any more. Nothing was charged.</Banner></div>)
  const pay = () => {
    setBusy(true); setErr('')
    setTimeout(() => {
      const r = a.pay(o.id, outcome); setBusy(false)
      if (r.ok) { setDone(true); toast('Payment successful') } else setErr(r.msg ?? 'Payment failed.')
    }, 1200)
  }
  const methods = [['fpx', 'Online banking (FPX)', 'Maybank2u, CIMB Clicks, Public Bank and more'], ['card', 'Credit or debit card', 'Visa, Mastercard'], ['ewallet', 'E-wallet', "Touch 'n Go eWallet, GrabPay, Boost"]]
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Pay for your order" back={{ to: 'order/' + o.id, label: 'Order details' }} sub={`${o.id} · ${sellerOf(o.sellerId).name}`} />
      <div className="grid gap-5 @3xl:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <Banner tone="info" title="Simulated payment">No real money is charged. Choose a result below to test each outcome.</Banner>
          <Banner tone="warn"><span className="flex items-center gap-1"><Icon n="clock" className="size-4" />Pay by {fmtDate(o.payBy)}. Time left: <b>{fmtDur(o.payBy - now)}</b></span></Banner>
          {(err || o.paymentFailure) && <Banner tone="error" title="Payment failed">{err || o.paymentFailure}</Banner>}
          <Card><fieldset><legend className="mb-2 font-semibold">Payment method</legend><div className="space-y-2">
            {methods.map(([k, l, d]) => <label key={k} className={cx('flex min-h-11 cursor-pointer gap-3 rounded-lg p-3 ring-1 ring-inset', method === k ? 'bg-emerald-50 ring-emerald-600' : 'ring-slate-300')}><input type="radio" name="m" className="mt-1 size-5 text-emerald-700 focus:ring-emerald-700" checked={method === k} onChange={() => setMethod(k)} /><span className="text-sm"><b>{l}</b><br /><span className="text-slate-600">{d}</span></span></label>)}</div></fieldset></Card>
          <Card className="!bg-slate-50"><fieldset><legend className="text-sm font-semibold">Prototype: simulated result</legend><div className="mt-1 flex flex-wrap gap-4">{([['success', 'Payment succeeds'], ['decline', 'Bank declines']] as const).map(([k, l]) => <label key={k} className="flex min-h-11 items-center gap-2 text-sm"><input type="radio" name="o" className="size-5 text-emerald-700" checked={outcome === k} onChange={() => setOutcome(k)} />{l}</label>)}</div></fieldset></Card>
        </div>
        <aside><Card className="space-y-3"><h2 className="font-semibold">Amount due</h2><p className="text-3xl font-extrabold text-emerald-800">{rm(total)}</p>
          <p className="text-sm text-slate-600">Only this seller's order is paid. Other orders stay separate.</p>
          <Button block disabled={busy} onClick={pay}>{busy ? <><Spinner />Processing</> : `Pay ${rm(total)}`}</Button>
          <Button v="secondary" block disabled={busy} onClick={() => nav('order/' + o.id)}>Back</Button></Card></aside>
      </div>
    </div>
  )
}
