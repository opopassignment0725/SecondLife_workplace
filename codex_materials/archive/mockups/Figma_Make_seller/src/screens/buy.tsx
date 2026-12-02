import { useState } from 'react'
import { Banner, Button, Card, Chip, Dialog, EmptyState, Help, Icon, LinkButton, PageHeader, ProductImage, Spinner, Tabs, cx, rm } from '../components/ui'
import { sellerOf, type CartLine } from '../lib/data'
import { SHIPPING_FEE, offerStatus, useApp, type Issue } from '../lib/store'

export function Cart() {
  const { s, a, now, nav, toast } = useApp()
  const [tab, setTab] = useState('ACTIVE')
  const [rem, setRem] = useState<string | null>(null)
  const [qtyErr, setQtyErr] = useState<Record<string, string>>({})
  const lines = s.cart.filter((l) => l.status === tab)
  const active = s.cart.filter((l) => l.status === 'ACTIVE'), saved = s.cart.filter((l) => l.status === 'SAVED_FOR_LATER')
  const prod = (l: CartLine) => s.products.find((p) => p.id === l.productId)!
  const groups = [...new Set(lines.map((l) => prod(l).sellerId))]
  const picked = active.filter((l) => s.selected.includes(l.id))
  const sub = picked.reduce((t, l) => t + l.qty * l.price, 0)
  const sellersPicked = new Set(picked.map((l) => prod(l).sellerId)).size

  const stepQty = (l: CartLine, d: number) => {
    const p = prod(l), q = l.qty + d
    if (q < 1) return
    if (q > p.stock) { setQtyErr({ ...qtyErr, [l.id]: p.stock === 0 ? 'This item is out of stock.' : `Only ${p.stock} available.` }); return }
    setQtyErr({ ...qtyErr, [l.id]: '' }); a.setQty(l.id, q)
  }

  return (
    <div>
      <PageHeader title="Your cart" sub="Items are grouped by seller. Each seller ships and is paid separately." />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'ACTIVE', label: 'Active', count: active.length }, { id: 'SAVED_FOR_LATER', label: 'Saved for later', count: saved.length }]} />
      <div className="grid gap-6 @5xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {lines.length === 0 ? (
            <EmptyState icon="cart" title={tab === 'ACTIVE' ? 'Your cart is empty' : 'Nothing saved for later'} body={tab === 'ACTIVE' ? 'Add items you love and check out when you are ready.' : 'Use Save for later in your cart to park items here without losing them.'} action={<LinkButton to="products">Browse items</LinkButton>} />
          ) : groups.map((sid) => {
            const sel = sellerOf(sid), ls = lines.filter((l) => prod(l).sellerId === sid)
            return (
              <Card key={sid} className="!p-0">
                <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3"><Icon n="box" className="size-5 text-emerald-700" /><h2 className="font-semibold">{sel.name}</h2><span className="ml-auto flex items-center gap-1 text-xs text-slate-600"><Icon n="star" fill className="size-3.5 text-amber-500" />{sel.rating}</span></div>
                <ul className="divide-y divide-slate-100">
                  {ls.map((l) => {
                    const p = prod(l), o = l.offerId ? s.offers.find((x) => x.id === l.offerId) : undefined
                    const oStat = o ? offerStatus(o, now) : null
                    const offerBad = l.offerId && oStat !== 'ACCEPTED'
                    const priceChanged = !l.offerId && p.price !== l.price
                    return (
                      <li key={l.id} className="flex gap-3 p-4">
                        {tab === 'ACTIVE' && (
                          <label className="grid size-11 shrink-0 cursor-pointer place-items-center"><span className="sr-only">Select {p.title} for checkout</span>
                            <input type="checkbox" className="size-5 rounded border-slate-400 text-emerald-700 focus:ring-emerald-700" checked={s.selected.includes(l.id)} onChange={() => a.toggleSelect(l.id)} /></label>)}
                        <div className="w-20 shrink-0 @md:w-24"><ProductImage p={p} className={cx('rounded-lg', p.stock === 0 && 'opacity-50 grayscale')} /></div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <a href={'#/product/' + p.id} className="line-clamp-2 text-sm font-semibold hover:underline">{p.title}</a>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-emerald-800">{rm(l.price)}</span>
                            {o && oStat === 'ACCEPTED' && <><span className="text-xs text-slate-500 line-through">{rm(p.price)}</span><Chip tone="green">Offer price</Chip></>}
                            {p.stock === 0 && <Chip tone="red">Out of stock</Chip>}
                            {offerBad && <Chip tone="red">Offer expired</Chip>}
                            {p.stock > 0 && p.stock < l.qty && <Chip tone="amber">Only {p.stock} left</Chip>}
                          </div>
                          {priceChanged && <p className="text-sm font-medium text-amber-800">Price changed to {rm(p.price)}. Update to continue.</p>}
                          {offerBad && <p className="text-sm font-medium text-red-700">This offer is no longer valid.</p>}
                          {(priceChanged || offerBad) && <Button v="secondary" onClick={() => { a.useListedPrice(l.id); toast('Price updated to ' + rm(p.price), 'info') }}>Use current price {rm(p.price)}</Button>}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <div className="inline-flex items-center rounded-lg ring-1 ring-inset ring-slate-300" role="group" aria-label={`Quantity for ${p.title}`}>
                              <button aria-label="Decrease quantity" disabled={l.qty <= 1} onClick={() => stepQty(l, -1)} className="grid size-11 place-items-center rounded-l-lg hover:bg-slate-50 disabled:opacity-40"><Icon n="minus" className="size-4" /></button>
                              <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{l.qty}</span>
                              <button aria-label="Increase quantity" onClick={() => stepQty(l, 1)} className="grid size-11 place-items-center rounded-r-lg hover:bg-slate-50"><Icon n="plus" className="size-4" /></button>
                            </div>
                            {tab === 'ACTIVE' ? <Button v="ghost" onClick={() => { a.setLineStatus(l.id, 'SAVED_FOR_LATER'); toast('Saved for later', 'info') }}>Save for later</Button> : <Button v="secondary" disabled={p.stock === 0} onClick={() => { a.setLineStatus(l.id, 'ACTIVE'); a.toggleSelect(l.id); toast('Moved to your active cart') }}>{p.stock === 0 ? 'Out of stock' : 'Move to cart'}</Button>}
                            <Button v="ghost" className="!text-red-700 hover:!bg-red-50" onClick={() => setRem(l.id)}>Remove</Button>
                          </div>
                          {qtyErr[l.id] && <p role="alert" className="text-sm font-medium text-red-700">{qtyErr[l.id]}</p>}
                        </div>
                        <p className="hidden text-right font-bold @3xl:block">{rm(l.qty * l.price)}</p>
                      </li>)
                  })}
                </ul>
              </Card>)
          })}
          {tab === 'ACTIVE' && active.length > 0 && (
            <Card className="!bg-slate-50">
              <p className="text-sm font-semibold text-slate-800">Prototype tools</p>
              <p className="mb-2 text-sm text-slate-600">Simulate a seller changing a selected item after you added it, then try checking out.</p>
              <div className="flex flex-wrap gap-2"><Button v="secondary" onClick={() => a.simulateStale('stock')}>Sell out a selected item</Button><Button v="secondary" onClick={() => a.simulateStale('price')}>Raise a selected price</Button></div>
            </Card>)}
        </div>
        {tab === 'ACTIVE' && active.length > 0 && (
          <aside><Card className="space-y-3 @5xl:sticky @5xl:top-20">
            <h2 className="text-lg font-bold">Order summary</h2>
            <dl className="space-y-1.5 text-sm"><div className="flex justify-between"><dt>Selected items</dt><dd>{picked.reduce((t, l) => t + l.qty, 0)}</dd></div><div className="flex justify-between"><dt>Items subtotal</dt><dd>{rm(sub)}</dd></div><div className="flex justify-between"><dt>Delivery ({sellersPicked} seller{sellersPicked === 1 ? '' : 's'})</dt><dd>{rm(sellersPicked * SHIPPING_FEE)}</dd></div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold"><dt>Total</dt><dd>{rm(sub + sellersPicked * SHIPPING_FEE)}</dd></div></dl>
            <Button block disabled={!picked.length} onClick={() => nav('checkout')}>Checkout selected ({picked.length})</Button>
            {!picked.length && <p className="text-sm text-slate-600">Tick at least one item to check out.</p>}
            <Help><p>You get one order per seller and pay each separately. Your cart keeps its items until a payment goes through.</p></Help>
          </Card></aside>)}
      </div>
      <Dialog open={!!rem} title="Remove this item?" onClose={() => setRem(null)} actions={<><Button v="secondary" onClick={() => setRem(null)}>Cancel</Button><Button v="danger" onClick={() => { a.removeLine(rem!); setRem(null); toast('Removed from cart', 'info') }}>Remove</Button></>}><p>It will be taken out of your cart. You can add it again from the listing.</p></Dialog>
    </div>
  )
}

export function Checkout() {
  const { s, a, nav, toast } = useApp()
  const def = s.addresses.find((x) => x.isDefault)?.id ?? s.addresses[0]?.id
  const [addr, setAddr] = useState(def)
  const [phase, setPhase] = useState<'idle' | 'busy' | 'fail'>('idle')
  const [issues, setIssues] = useState<Issue[]>([])
  const [cancel, setCancel] = useState(false)
  const prod = (l: CartLine) => s.products.find((p) => p.id === l.productId)!
  const picked = s.cart.filter((l) => l.status === 'ACTIVE' && s.selected.includes(l.id))
  const sellers = [...new Set(picked.map((l) => prod(l).sellerId))]
  const total = picked.reduce((t, l) => t + l.qty * l.price, 0) + sellers.length * SHIPPING_FEE
  if (!picked.length && phase !== 'fail') return <EmptyState icon="cart" title="Nothing to check out" body="Select items in your active cart first." action={<LinkButton to="cart">Go to cart</LinkButton>} />
  const place = () => {
    setPhase('busy'); setIssues([])
    setTimeout(() => {
      const r = a.placeOrders(addr)
      if (r.ok) { toast(`${r.count} order${r.count > 1 ? 's' : ''} created. Pay each one within 24 hours.`); nav('orders') } else { setIssues(r.issues); setPhase('fail') }
    }, 900)
  }
  return (
    <div>
      <PageHeader title="Checkout" back={{ to: 'cart', label: 'Back to cart' }} />
      <div className="grid gap-6 @5xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {phase === 'fail' && (
            <Banner tone="error" title="We could not place your orders" action={<div className="flex flex-wrap gap-2"><LinkButton to="cart" v="secondary">Review cart</LinkButton><Button v="secondary" onClick={() => setPhase('idle')}>Dismiss</Button></div>}>
              <p className="mb-2">Nothing was created. All of your seller orders were rolled back together, and your cart is unchanged.</p>
              <ul className="list-disc space-y-1 pl-5">{issues.map((i, k) => <li key={k}>{i.text}</li>)}</ul>
            </Banner>)}
          <Card>
            <h2 className="mb-3 font-semibold">Delivery address</h2>
            {s.addresses.length === 0 ? <Banner tone="warn" title="No address saved" action={<LinkButton to="account" v="secondary">Add an address</LinkButton>}>Add a delivery address to continue.</Banner> :
              <div role="radiogroup" aria-label="Delivery address" className="space-y-2">
                {s.addresses.map((x) => (
                  <label key={x.id} className={cx('flex min-h-11 cursor-pointer gap-3 rounded-lg p-3 ring-1 ring-inset', addr === x.id ? 'bg-emerald-50 ring-emerald-600' : 'ring-slate-300')}>
                    <input type="radio" name="addr" className="mt-1 size-5 text-emerald-700 focus:ring-emerald-700" checked={addr === x.id} onChange={() => setAddr(x.id)} />
                    <span className="text-sm"><span className="font-semibold">{x.label}</span>{x.isDefault && <Chip tone="green" className="ml-2">Default</Chip>}<br />{x.name} · {x.phone}<br /><span className="text-slate-600">{x.line1}, {x.postcode} {x.city}, {x.state}</span></span>
                  </label>))}
              </div>}
          </Card>
          {sellers.map((sid) => {
            const ls = picked.filter((l) => prod(l).sellerId === sid)
            const sub = ls.reduce((t, l) => t + l.qty * l.price, 0)
            const bad = phase === 'fail' ? ls.some((l) => issues.some((i) => i.lineId === l.id)) : false
            return (
              <Card key={sid} className={cx(phase === 'fail' && 'opacity-90', bad && 'ring-red-300')}>
                <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="font-semibold">Order from {sellerOf(sid).name}</h2>{phase === 'fail' && <Chip tone="red">Not created</Chip>}</div>
                <ul className="divide-y divide-slate-100">
                  {ls.map((l) => { const p = prod(l); const bl = issues.some((i) => i.lineId === l.id); return (
                    <li key={l.id} className="flex items-center gap-3 py-2"><div className="w-14 shrink-0"><ProductImage p={p} className="rounded-md" /></div><div className="min-w-0 flex-1 text-sm"><p className="truncate font-medium">{p.title}</p><p className="text-slate-600">Qty {l.qty} × {rm(l.price)}</p>{bl && <p className="font-medium text-red-700">Needs your attention</p>}</div><p className="text-sm font-semibold">{rm(l.qty * l.price)}</p></li>) })}
                </ul>
                <dl className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-sm"><div className="flex justify-between"><dt>Delivery</dt><dd>{rm(SHIPPING_FEE)}</dd></div><div className="flex justify-between font-bold"><dt>Order total</dt><dd>{rm(sub + SHIPPING_FEE)}</dd></div></dl>
              </Card>)
          })}
        </div>
        <aside><Card className="space-y-3 @5xl:sticky @5xl:top-20">
          <h2 className="text-lg font-bold">Summary</h2>
          <p className="flex justify-between text-base font-bold"><span>Total</span><span>{rm(total)}</span></p>
          <p className="text-sm text-slate-600">{sellers.length} separate order{sellers.length === 1 ? '' : 's'}. You pay each one on its own within 24 hours.</p>
          <Button block disabled={phase === 'busy' || !addr} onClick={place}>{phase === 'busy' ? <><Spinner />Checking items</> : `Place ${sellers.length} order${sellers.length === 1 ? '' : 's'}`}</Button>
          <Button v="secondary" block onClick={() => setCancel(true)}>Cancel checkout</Button>
          <Help><p>We check price and stock for every selected item first. If any item has changed, no orders are created and nothing is charged. Your cart stays as it is until payment succeeds.</p></Help>
        </Card></aside>
      </div>
      <Dialog open={cancel} title="Leave checkout?" onClose={() => setCancel(false)} actions={<><Button v="secondary" onClick={() => setCancel(false)}>Stay</Button><Button onClick={() => nav('cart')}>Back to cart</Button></>}><p>No orders have been created. Your cart is unchanged.</p></Dialog>
    </div>
  )
}
