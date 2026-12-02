import { useState } from 'react'
import { Banner, Button, Card, Chip, Dialog, EmptyState, Help, Icon, LinkButton, PageHeader, ProductImage, SelectField, AreaField, StarInput, Stars, caseChip, rm } from '../components/ui'
import { SELLERS, sellerOf } from '../lib/data'
import { fmtDate, useApp } from '../lib/store'

export function ReviewDialog({ orderId, productId, onClose }: { orderId: string; productId: string; onClose: () => void }) {
  const { s, a, toast } = useApp()
  const p = s.products.find((x) => x.id === productId)!
  const ex = s.reviews.find((r) => r.orderId === orderId && r.productId === productId)
  const [rating, setRating] = useState(ex?.rating ?? 0), [text, setText] = useState(ex?.comment ?? ''), [err, setErr] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
  if (confirmRemove) return (
    <Dialog open title="Remove your rating?" onClose={() => setConfirmRemove(false)} actions={<><Button v="secondary" onClick={() => setConfirmRemove(false)}>Keep rating</Button><Button v="danger" onClick={() => { a.removeReview(orderId, productId); toast('Rating removed', 'info'); onClose() }}>Remove</Button></>}><p>The seller's reputation will no longer include your rating of this item.</p></Dialog>)
  return (
    <Dialog open title={ex ? 'Edit your rating' : 'Rate this item'} onClose={onClose} actions={<>
      {ex && <Button v="ghost" className="!text-red-700 @md:mr-auto" onClick={() => setConfirmRemove(true)}>Remove</Button>}
      <Button v="secondary" onClick={onClose}>Cancel</Button>
      <Button onClick={() => { if (!rating) { setErr('Choose a rating from 1 to 5 stars.'); return } a.saveReview(orderId, productId, rating, text.trim()); toast(ex ? 'Rating updated' : 'Thanks for your rating'); onClose() }}>{ex ? 'Save changes' : 'Submit rating'}</Button></>}>
      <p className="font-medium text-slate-900">{p.title}</p>
      <StarInput value={rating} onChange={(n) => { setRating(n); setErr('') }} />
      {err && <p role="alert" className="text-sm font-medium text-red-700">{err}</p>}
      <AreaField label="Comment (optional)" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} hint={`${text.length}/300`} />
    </Dialog>
  )
}

export function Reviews() {
  const { s } = useApp()
  const [edit, setEdit] = useState<{ o: string; p: string } | null>(null)
  const done = s.orders.filter((o) => o.status === 'COMPLETED').flatMap((o) => o.lines.map((l) => ({ o, l })))
  const todo = done.filter(({ o, l }) => !s.reviews.some((r) => r.orderId === o.id && r.productId === l.productId))
  const mine = done.filter((x) => !todo.includes(x))
  const row = ({ o, l }: (typeof done)[number]) => {
    const p = s.products.find((x) => x.id === l.productId)!
    const r = s.reviews.find((x) => x.orderId === o.id && x.productId === p.id)
    return (
      <li key={o.id + p.id}><Card className="flex gap-3"><div className="w-16 shrink-0"><ProductImage p={p} className="rounded-lg" /></div>
        <div className="min-w-0 flex-1"><p className="font-medium">{p.title}</p><p className="text-sm text-slate-600">{sellerOf(o.sellerId).name} · Order {o.id}</p>{r && <div className="mt-1"><Stars value={r.rating} />{r.comment && <p className="mt-1 text-sm text-slate-700">{r.comment}</p>}</div>}</div>
        <Button v={r ? 'secondary' : 'primary'} className="self-start" onClick={() => setEdit({ o: o.id, p: p.id })}>{r ? 'Edit' : 'Rate'}</Button></Card></li>)
  }
  return (
    <div>
      <PageHeader title="My reviews" back={{ to: 'orders', label: 'My orders' }} sub="You can rate items once an order is completed." />
      <div className="grid gap-6 @3xl:grid-cols-2">
        <section><h2 className="mb-2 font-semibold">Waiting for your rating ({todo.length})</h2>{todo.length ? <ul className="space-y-3">{todo.map(row)}</ul> : <EmptyState icon="star" title="All caught up" body="Completed orders you have not rated will show up here." />}</section>
        <section><h2 className="mb-2 font-semibold">Your ratings ({mine.length})</h2>{mine.length ? <ul className="space-y-3">{mine.map(row)}</ul> : <EmptyState icon="star" title="No ratings yet" body="Rate your first completed order to help other buyers." />}</section>
      </div>
      <div className="mt-6"><Help><p>Ratings are 1 to 5 stars. You can edit or remove a rating at any time. Only completed orders can be rated. An order completes after you confirm receipt.</p></Help></div>
      {edit && <ReviewDialog orderId={edit.o} productId={edit.p} onClose={() => setEdit(null)} />}
    </div>
  )
}

const REASONS = ['Item not received', 'Item not as described', 'Item damaged', 'Seller not responding', 'Refund request']

export function Cases() {
  const { s, a, toast } = useApp()
  const [show, setShow] = useState(false)
  const [f, setF] = useState({ sellerId: '', orderId: '', productId: '', reason: '', detail: '' })
  const [err, setErr] = useState<Record<string, string>>({})
  const [wd, setWd] = useState<string | null>(null), [cancel, setCancel] = useState(false)
  const sellers = SELLERS.filter((x) => s.orders.some((o) => o.sellerId === x.id && (o.status === 'PAID' || o.status === 'COMPLETED')))
  const orders = s.orders.filter((o) => o.sellerId === f.sellerId && (o.status === 'PAID' || o.status === 'COMPLETED'))
  const lines = s.orders.find((o) => o.id === f.orderId)?.lines ?? []
  const reset = () => { setShow(false); setF({ sellerId: '', orderId: '', productId: '', reason: '', detail: '' }); setErr({}) }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (!f.sellerId) er.sellerId = 'Choose the seller.'
    if (!f.orderId) er.orderId = 'Choose the order.'
    if (!f.productId) er.productId = 'Choose the item.'
    if (!f.reason) er.reason = 'Choose a reason.'
    if (f.detail.trim().length < 10) er.detail = 'Tell us a little more (at least 10 characters).'
    setErr(er)
    if (Object.keys(er).length) return
    a.openCase({ ...f, detail: f.detail.trim() }); toast('Case opened. We will update you within 2 working days.'); reset()
  }
  const dirty = Object.values(f).some(Boolean)
  return (
    <div>
      <PageHeader title="Help cases" sub="Tell us when an order does not go as expected." back={{ to: 'orders', label: 'My orders' }} actions={!show && <Button onClick={() => setShow(true)}><Icon n="plus" className="size-4" />Open a case</Button>} />
      {show && (
        <Card className="mb-6"><form noValidate onSubmit={submit} className="grid gap-4 @3xl:grid-cols-2">
          <h2 className="font-semibold @3xl:col-span-2">New case</h2>
          <SelectField label="Seller" value={f.sellerId} error={err.sellerId} onChange={(e) => setF({ ...f, sellerId: e.target.value, orderId: '', productId: '' })}><option value="">Select a seller</option>{sellers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</SelectField>
          <SelectField label="Order" value={f.orderId} error={err.orderId} disabled={!f.sellerId} hint={!f.sellerId ? 'Choose a seller first.' : undefined} onChange={(e) => setF({ ...f, orderId: e.target.value, productId: '' })}><option value="">Select an order</option>{orders.map((o) => <option key={o.id} value={o.id}>{o.id} · {fmtDate(o.createdAt)}</option>)}</SelectField>
          <SelectField label="Item" value={f.productId} error={err.productId} disabled={!f.orderId} onChange={(e) => setF({ ...f, productId: e.target.value })}><option value="">Select an item</option>{lines.map((l) => <option key={l.productId} value={l.productId}>{s.products.find((p) => p.id === l.productId)!.title}</option>)}</SelectField>
          <SelectField label="What went wrong?" value={f.reason} error={err.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}><option value="">Select a reason</option>{REASONS.map((r) => <option key={r}>{r}</option>)}</SelectField>
          <div className="@3xl:col-span-2"><AreaField label="Details" maxLength={500} value={f.detail} error={err.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} hint="Describe the problem. Mention photos you can share if any." /></div>
          <div className="@3xl:col-span-2"><Help><p>Only paid orders can have a case. The seller is asked to respond first. You can withdraw an open case at any time.</p></Help></div>
          <div className="flex flex-col-reverse gap-2 @md:flex-row @md:justify-end @3xl:col-span-2"><Button v="secondary" onClick={() => (dirty ? setCancel(true) : reset())}>Cancel</Button><Button type="submit">Submit case</Button></div>
        </form></Card>)}
      {s.cases.length === 0 ? <EmptyState icon="flag" title="No cases" body="If an order goes wrong, open a case and we will help sort it out." /> :
        <ul className="space-y-3">{s.cases.map((c) => {
          const p = s.products.find((x) => x.id === c.productId)!
          return (<li key={c.id}><Card className="space-y-2"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{c.reason}</span>{caseChip(c.status)}<span className="ml-auto text-xs text-slate-600">{c.id} · {fmtDate(c.createdAt)}</span></div>
            <p className="text-sm text-slate-700">{c.detail}</p>
            <p className="text-sm text-slate-600">Seller: {sellerOf(c.sellerId).name} · Item: {p.title} · Order <a className="font-medium text-emerald-800 underline" href={'#/order/' + c.orderId}>{c.orderId}</a></p>
            {(c.status === 'OPEN' || c.status === 'IN_REVIEW') ? <Button v="secondary" onClick={() => setWd(c.id)}>Withdraw case</Button> : <p className="text-sm text-slate-600">{c.status === 'WITHDRAWN' ? 'You withdrew this case.' : 'This case is closed.'}</p>}
          </Card></li>)
        })}</ul>}
      <Dialog open={!!wd} title="Withdraw this case?" onClose={() => setWd(null)} actions={<><Button v="secondary" onClick={() => setWd(null)}>Keep case</Button><Button v="danger" onClick={() => { a.withdrawCase(wd!); setWd(null); toast('Case withdrawn', 'info') }}>Withdraw</Button></>}><p>We will stop reviewing it and let the seller know. You can open a new case later if needed.</p></Dialog>
      <Dialog open={cancel} title="Discard this case?" onClose={() => setCancel(false)} actions={<><Button v="secondary" onClick={() => setCancel(false)}>Keep editing</Button><Button v="danger" onClick={() => { setCancel(false); reset() }}>Discard</Button></>}><p>What you entered will be lost.</p></Dialog>
    </div>
  )
}
