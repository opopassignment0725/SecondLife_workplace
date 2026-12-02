import { useEffect, useState } from 'react'
import { fmt, rm, type Case, type Order } from './data'
import { Link } from './pages1'
import { orderTotal, stageOf, useStore, type Stage } from './store'
import { Btn, Card, Chip, DataTable, DL, Drawer, Field, inputCls, Notice, PageHeader, Section, Select, Toolbar, useFakeLoad, cx, type Col } from './ui'

function useFocus(set: (id: string) => void) {
  const { focusId, setFocusId } = useStore()
  useEffect(() => { if (focusId) { set(focusId); setFocusId(null) } }, [focusId])
}

/* ---------------- Orders ---------------- */
export function Orders() {
  const s = useStore()
  const [q, setQ] = useState(''); const [status, setStatus] = useState('ALL'); const [pay, setPay] = useState('ALL')
  const [sel, setSel] = useState<string | null>(null)
  useFocus(setSel)
  const loading = useFakeLoad(q + status + pay, 350)
  const name = (id: string) => s.users.find(u => u.id === id)?.name ?? id
  const rows = s.orders.filter(o => (status === 'ALL' || o.status === status) && (pay === 'ALL' || o.payment.status === pay) && (o.id + name(o.buyerId) + name(o.sellerId)).toLowerCase().includes(q.toLowerCase()))
  const cols: Col<Order>[] = [
    { header: 'Order', render: o => <div><p className="font-medium text-gray-900">{o.id}</p><p className="text-xs text-gray-600">{fmt(o.createdAt)}</p></div> },
    { header: 'Buyer', render: o => name(o.buyerId) }, { header: 'Seller', render: o => name(o.sellerId) },
    { header: 'Total', render: o => rm(orderTotal(o)) }, { header: 'Order', render: o => <Chip v={o.status} /> },
    { header: 'Payment', render: o => <Chip v={o.payment.status} /> },
    { header: 'Refund', render: o => o.refund ? <Chip v={o.refund.executedAt ? 'EXECUTED' : 'AUTHORISED'} /> : <span className="text-gray-500">—</span> },
  ]
  const o = s.orders.find(x => x.id === sel)
  const linked = o ? s.cases.filter(c => c.orderId === o.id) : []
  return (
    <>
      <PageHeader title="Orders & payments" desc="Oversee orders, simulated payments and refunds." />
      <Card>
        <Toolbar search={q} onSearch={setQ} placeholder="Search order, buyer or seller">
          <Select label="Order" value={status} onChange={setStatus} options={['ALL', 'PENDING', 'PAID', 'COMPLETED', 'CANCELLED']} />
          <Select label="Payment" value={pay} onChange={setPay} options={['ALL', 'UNPAID', 'PAID', 'REFUNDED']} />
        </Toolbar>
        <DataTable rows={rows} cols={cols} loading={loading} onOpen={x => setSel(x.id)} resetKey={q + status + pay} emptyTitle="No orders found" emptyHint="Change your search or filters." />
      </Card>
      <Drawer open={!!o} onClose={() => setSel(null)} title={o ? `Order ${o.id}` : ''} subtitle={o && <span className="flex gap-2"><Chip v={o.status} /><Chip v={o.payment.status} /></span>}>
        {o && <>
          <Section title="Parties"><DL items={[['Buyer', <Link onClick={() => s.go('users', o.buyerId)}>{name(o.buyerId)}</Link>], ['Seller', <Link onClick={() => s.go('users', o.sellerId)}>{name(o.sellerId)}</Link>], ['Placed', fmt(o.createdAt)]]} /></Section>
          <Section title="Purchased items">
            <ul className="divide-y divide-gray-100 rounded-lg ring-1 ring-gray-200">
              {o.items.map(i => <li key={i.listingId} className="flex justify-between gap-4 px-3 py-2.5 text-sm"><span><Link onClick={() => s.go('listings', i.listingId)}>{i.listingId}</Link> {i.title}<br /><span className="text-gray-600">{i.qty} × {rm(i.price)}</span></span><span className="font-medium">{rm(i.price * i.qty)}</span></li>)}
              <li className="flex justify-between bg-gray-50 px-3 py-2.5 text-sm font-semibold"><span>Total</span><span>{rm(orderTotal(o))}</span></li>
            </ul>
          </Section>
          <Section title="Shipping snapshot">
            <DL items={[['Recipient', o.shipping.name], ['Phone', o.shipping.phone], ['Address', o.shipping.address]]} />
            <p className="mt-2 text-xs text-gray-600">Captured when the order was placed; later profile changes do not alter it.</p>
          </Section>
          <Section title="Payment (simulated)">
            <DL items={[['Status', <Chip v={o.payment.status} />], ['Method', o.payment.method], ['Reference', o.payment.ref ?? '—'], ['Paid at', fmt(o.payment.paidAt)], ...(o.payment.deadline ? [['Payment deadline', fmt(o.payment.deadline)] as [string, string]] : [])]} />
          </Section>
          <Section title="Refund">
            {!o.refund ? <p className="text-sm text-gray-600">No refund authorised. Refunds are authorised from an eligible order dispute case.</p> : (
              <div className="space-y-3">
                <DL items={[['Amount', rm(o.refund.amount)], ['Reason', o.refund.reason], ['Authorised', `${o.refund.authorisedBy}, ${fmt(o.refund.authorisedAt)}`], ['Case', <Link onClick={() => s.go('cases', o.refund!.caseId)}>{o.refund.caseId}</Link>], ['Execution', o.refund.executedAt ? <span><Chip v="EXECUTED" /> {fmt(o.refund.executedAt)} · {o.refund.ref}</span> : <Chip v="AUTHORISED" />]]} />
                {!o.refund.executedAt && <>
                  <Notice tone="yellow" title="Authorised, not yet executed">An admin authorisation does not move money. Payment processing must record the refund.</Notice>
                  <Btn variant="primary" onClick={() => s.executeRefund(o.id)}>Simulate payment processing: execute refund</Btn>
                </>}
              </div>)}
          </Section>
          <Section title="Delivery"><p className="mb-2 text-sm"><Chip v={stageOf(o)} /></p><Btn onClick={() => s.go('delivery', o.id)}>Open delivery timeline</Btn></Section>
          <Section title="Linked cases">{linked.length ? <ul className="space-y-1 text-sm">{linked.map(c => <li key={c.id}><Link onClick={() => s.go('cases', c.id)}>{c.id}</Link> <Chip v={c.status} /></li>)}</ul> : <p className="text-sm text-gray-600">None.</p>}</Section>
        </>}
      </Drawer>
    </>
  )
}

/* ---------------- Delivery ---------------- */
const steps: { k: Stage; label: string; who: string }[] = [
  { k: 'SHIPPED', label: 'Shipped', who: 'Seller hands parcel to courier' },
  { k: 'IN_TRANSIT', label: 'In transit', who: 'Automatic after shipment-to-transit cooldown' },
  { k: 'DELIVERED', label: 'Delivered', who: 'Buyer reports parcel delivered' },
  { k: 'RECEIVED', label: 'Receipt confirmed', who: 'Buyer confirms receipt' },
]
const rank: Record<Stage, number> = { NOT_SHIPPED: 0, SHIPPED: 1, IN_TRANSIT: 2, DELIVERED: 3, RECEIVED: 4 }

export function Delivery() {
  const s = useStore()
  const [q, setQ] = useState(''); const [stage, setStage] = useState('ALL'); const [sel, setSel] = useState<string | null>(null)
  useFocus(setSel)
  const loading = useFakeLoad(q + stage, 350)
  const rows = s.orders.filter(o => o.status !== 'CANCELLED' && o.status !== 'PENDING' && (stage === 'ALL' || stageOf(o) === stage) && o.id.toLowerCase().includes(q.toLowerCase()))
  const cols: Col<Order>[] = [
    { header: 'Order', render: o => <span className="font-medium text-gray-900">{o.id}</span> },
    { header: 'Delivery stage', render: o => <Chip v={stageOf(o)} /> },
    { header: 'Shipped', render: o => fmt(o.delivery.shippedAt) },
    { header: 'Transit due', render: o => o.delivery.transitDueAt ? fmt(o.delivery.transitDueAt) : '—' },
    { header: 'Order status', render: o => <Chip v={o.status} /> },
  ]
  const o = s.orders.find(x => x.id === sel)
  const st = o ? stageOf(o) : 'NOT_SHIPPED'
  const at = (k: Stage) => o && ({ SHIPPED: o.delivery.shippedAt, IN_TRANSIT: o.delivery.transitAt, DELIVERED: o.delivery.deliveredAt, RECEIVED: o.delivery.receivedAt, NOT_SHIPPED: undefined }[k])
  return (
    <>
      <PageHeader title="Delivery timelines" desc="SHIPPED becomes IN_TRANSIT after the cooldown; buyer delivery and receipt are separate steps; order completion is separate again." />
      <Card>
        <Toolbar search={q} onSearch={setQ} placeholder="Search order ID">
          <Select label="Stage" value={stage} onChange={setStage} options={['ALL', 'NOT_SHIPPED', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'RECEIVED']} />
        </Toolbar>
        <DataTable rows={rows} cols={cols} loading={loading} onOpen={x => setSel(x.id)} resetKey={q + stage} emptyTitle="No shipments match" emptyHint="Only paid or completed orders have delivery timelines." />
      </Card>
      <Drawer open={!!o} onClose={() => setSel(null)} title={o ? `Delivery · ${o.id}` : ''} subtitle={o && <span className="flex gap-2"><Chip v={st} /><Chip v={o.status} /></span>}>
        {o && <>
          <Section title="Timeline">
            <ol className="space-y-0">
              {steps.map((p, i) => {
                const done = rank[st] >= rank[p.k]
                return (
                  <li key={p.k} className="relative flex gap-3 pb-5 last:pb-0">
                    {i < steps.length - 1 && <span className={cx('absolute left-[11px] top-6 h-full w-0.5', rank[st] > rank[p.k] ? 'bg-emerald-600' : 'bg-gray-200')} aria-hidden />}
                    <span className={cx('z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold', done ? 'bg-emerald-700 text-white' : 'bg-gray-200 text-gray-700')}>{done ? '✓' : i + 1}</span>
                    <div className="text-sm"><p className="font-semibold text-gray-900">{p.label}</p><p className="text-gray-600">{p.who}</p><p className="mt-0.5 text-gray-800">{done ? fmt(at(p.k)) : 'Pending'}</p></div>
                  </li>)
              })}
            </ol>
          </Section>
          {o.delivery.shippedAt && <Section title="Deadline for this shipment">
            <DL items={[['Cooldown applied', `${o.delivery.cooldownMin} minutes`], ['In-transit due', fmt(o.delivery.transitDueAt)]]} />
            <p className="mt-2 text-xs text-gray-600">Fixed when shipped. Settings changes do not alter it (current setting: {s.settings.cooldownMin} min).</p>
          </Section>}
          <Section title="Simulated actions">
            <div className="space-y-2.5">
              {st === 'NOT_SHIPPED' && <Btn variant="primary" onClick={() => s.markShipped(o.id)}>Mark as shipped (now)</Btn>}
              {st === 'SHIPPED' && <>
                <Btn variant="primary" onClick={() => s.advance(o.id, 'transit')}>Simulate cooldown elapsed → IN_TRANSIT</Btn>
                <p className="text-xs text-gray-600">Normally automatic at {fmt(o.delivery.transitDueAt)}.</p></>}
              {st === 'IN_TRANSIT' && <Btn variant="primary" onClick={() => s.advance(o.id, 'delivered')}>Simulate buyer: mark delivered</Btn>}
              {st === 'DELIVERED' && <Btn variant="primary" onClick={() => s.advance(o.id, 'received')}>Simulate buyer: confirm receipt</Btn>}
              {st === 'RECEIVED' && <p className="text-sm text-gray-700">All delivery steps recorded.</p>}
            </div>
          </Section>
          <Section title="Order completion (separate)">
            <DL items={[['Order status', <Chip v={o.status} />]]} />
            {o.status === 'PAID' && (st === 'RECEIVED'
              ? <Btn className="mt-3" variant="primary" onClick={() => s.advance(o.id, 'complete')}>Simulate order completion</Btn>
              : <div className="mt-3"><Notice tone="yellow" title="Restricted">The order cannot complete until the buyer confirms receipt.</Notice></div>)}
            {o.status === 'COMPLETED' && <p className="mt-2 text-xs text-gray-600">Completion is an order outcome, not a delivery stage.</p>}
          </Section>
        </>}
      </Drawer>
    </>
  )
}

/* ---------------- Cases ---------------- */
const decisions = ['Upheld, action taken', 'Dismissed', 'Refund authorised', 'No action required']
export function Cases() {
  const s = useStore()
  const [q, setQ] = useState(''); const [type, setType] = useState('ALL'); const [status, setStatus] = useState('ALL'); const [sel, setSel] = useState<string | null>(null)
  const [amount, setAmount] = useState(''); const [reason, setReason] = useState(''); const [rErr, setRErr] = useState('')
  const [decision, setDecision] = useState(decisions[0]); const [note, setNote] = useState(''); const [dErr, setDErr] = useState('')
  useFocus(setSel)
  useEffect(() => { setAmount(''); setReason(''); setRErr(''); setNote(''); setDErr(''); setDecision(decisions[0]) }, [sel])
  const loading = useFakeLoad(q + type + status, 350)
  const name = (id?: string) => s.users.find(u => u.id === id)?.name ?? '—'
  const subject = (c: Case) => c.type === 'ORDER_DISPUTE' ? c.orderId : c.type === 'PRODUCT_REPORT' ? c.listingId : name(c.userId)
  const rows = s.cases.filter(c => (type === 'ALL' || c.type === type) && (status === 'ALL' || c.status === status) && (c.id + c.summary + name(c.reporterId)).toLowerCase().includes(q.toLowerCase()))
  const cols: Col<Case>[] = [
    { header: 'Case', render: c => <div><p className="font-medium text-gray-900">{c.id}</p><p className="max-w-[260px] truncate text-xs text-gray-600">{c.summary}</p></div> },
    { header: 'Type', render: c => <Chip v={c.type} /> }, { header: 'Reporter', render: c => name(c.reporterId) },
    { header: 'Subject', render: subject }, { header: 'Status', render: c => <Chip v={c.status} /> },
  ]
  const c = s.cases.find(x => x.id === sel)
  const order = c?.orderId ? s.orders.find(o => o.id === c.orderId) : undefined
  const block = order ? s.refundBlock(order) : null
  const resolve = () => {
    if (note.trim().length < 10) return setDErr('Resolution note must be at least 10 characters.')
    if (decision === 'Refund authorised' && !(order?.refund)) return setDErr('Authorise a refund below before choosing “Refund authorised”.')
    s.resolveCase(c!.id, decision, note)
  }
  return (
    <>
      <PageHeader title="Reports & disputes" desc="Review cases, record decisions and authorise refunds for eligible order disputes." />
      <Card>
        <Toolbar search={q} onSearch={setQ} placeholder="Search case, summary or reporter">
          <Select label="Type" value={type} onChange={setType} options={['ALL', 'USER_REPORT', 'PRODUCT_REPORT', 'ORDER_DISPUTE']} />
          <Select label="Status" value={status} onChange={setStatus} options={['ALL', 'OPEN', 'IN_REVIEW', 'RESOLVED']} />
        </Toolbar>
        <DataTable rows={rows} cols={cols} loading={loading} onOpen={x => setSel(x.id)} resetKey={q + type + status} emptyTitle="No cases found" emptyHint="Change your filters." />
      </Card>
      <Drawer open={!!c} onClose={() => setSel(null)} title={c ? `Case ${c.id}` : ''} subtitle={c && <span className="flex gap-2"><Chip v={c.type} /><Chip v={c.status} /></span>}>
        {c && <>
          <Section title="Report"><p className="text-sm text-gray-800">{c.summary}</p><div className="mt-3"><DL items={[['Reporter', <Link onClick={() => s.go('users', c.reporterId)}>{name(c.reporterId)}</Link>], ['Opened', fmt(c.createdAt)]]} /></div></Section>
          <Section title="Subject and linked records">
            <DL items={[
              ...(c.userId ? [[c.type === 'USER_REPORT' ? 'Reported user' : 'Counterparty', <Link onClick={() => s.go('users', c.userId!)}>{name(c.userId)}</Link>] as [string, React.ReactNode]] : []),
              ...(c.listingId ? [['Listing', <Link onClick={() => s.go('listings', c.listingId!)}>{c.listingId}</Link>] as [string, React.ReactNode]] : []),
              ...(c.orderId ? [['Order', <Link onClick={() => s.go('orders', c.orderId!)}>{c.orderId}</Link>] as [string, React.ReactNode]] : []),
            ]} />
          </Section>
          {c.type === 'ORDER_DISPUTE' && order && (
            <Section title="Refund authorisation">
              {order.refund ? (
                <div className="space-y-2">
                  <DL items={[['Amount', rm(order.refund.amount)], ['Reason', order.refund.reason], ['Authorised by', order.refund.authorisedBy], ['Execution', order.refund.executedAt ? <Chip v="EXECUTED" /> : <Chip v="AUTHORISED" />]]} />
                  <Notice tone={order.refund.executedAt ? 'green' : 'yellow'}>{order.refund.executedAt ? `Payment processing recorded the refund (${order.refund.ref}).` : 'Authorised only. Payment processing records the refund afterwards, from the order screen.'}</Notice>
                  {!order.refund.executedAt && <Btn onClick={() => s.go('orders', order.id)}>Go to order to process</Btn>}
                </div>
              ) : block ? <Notice tone="red" title="Refund not available">{block}</Notice> : (
                <div className="space-y-3">
                  <Notice>Order total {rm(orderTotal(order))}. Authorising records approval; it does not execute the refund.</Notice>
                  <Field id="amt" label="Refund amount (RM)" error={rErr.includes('amount') || rErr.includes('Amount') ? rErr : ''}>
                    <input id="amt" inputMode="decimal" value={amount} onChange={e => { setAmount(e.target.value); setRErr('') }} placeholder="0.00" className={inputCls} />
                  </Field>
                  <Field id="rsn" label="Reason" error={rErr.includes('reason') ? rErr : ''}>
                    <input id="rsn" value={reason} onChange={e => { setReason(e.target.value); setRErr('') }} className={inputCls} />
                  </Field>
                  {rErr && !/amount|reason/i.test(rErr) && <Notice tone="red">{rErr}</Notice>}
                  <Btn variant="primary" onClick={() => { const e = s.authoriseRefund(c, parseFloat(amount), reason); if (e) setRErr(e); else { setAmount(''); setReason('') } }}>Authorise refund</Btn>
                </div>)}
            </Section>)}
          {c.type === 'ORDER_DISPUTE' && !order && <Notice tone="yellow">Linked order not found; refunds unavailable.</Notice>}
          <Section title="Resolution">
            {c.status === 'RESOLVED' ? (
              <div className="space-y-2"><DL items={[['Resolver', c.resolver], ['Decision', c.decision], ['Note', c.note], ['Resolved', fmt(c.resolvedAt)]]} /><p className="text-xs text-gray-600">Resolved cases are read-only.</p></div>
            ) : (
              <div className="space-y-3">
                {c.status === 'OPEN' && <Btn onClick={() => s.startReview(c.id)}>Start review</Btn>}
                <p className="text-sm text-gray-700">Resolver: <span className="font-medium">Aisyah Rahman</span> (you)</p>
                <Field id="dec" label="Decision">
                  <select id="dec" value={decision} onChange={e => { setDecision(e.target.value); setDErr('') }} className={inputCls}>{decisions.map(d => <option key={d}>{d}</option>)}</select>
                </Field>
                <Field id="note" label="Resolution note" error={dErr}>
                  <textarea id="note" rows={3} value={note} onChange={e => { setNote(e.target.value); setDErr('') }} aria-invalid={!!dErr} className={inputCls} />
                </Field>
                <Btn variant="primary" onClick={resolve}>Resolve case</Btn>
              </div>)}
          </Section>
        </>}
      </Drawer>
    </>
  )
}

/* ---------------- Settings ---------------- */
const defs = [
  { key: 'paymentTimeoutMin', label: 'Payment timeout', unit: 'minutes', min: 5, max: 1440, help: 'How long a buyer has to pay after placing an order before it is cancelled.' },
  { key: 'offerExpiryHours', label: 'Offer expiration', unit: 'hours', min: 1, max: 168, help: 'How long a seller or buyer offer stays valid before it expires.' },
  { key: 'cooldownMin', label: 'Shipment-to-transit cooldown', unit: 'minutes', min: 1, max: 720, help: 'Delay between SHIPPED and the automatic move to IN_TRANSIT.' },
] as const
export function Settings() {
  const s = useStore()
  const init = () => ({ paymentTimeoutMin: String(s.settings.paymentTimeoutMin), offerExpiryHours: String(s.settings.offerExpiryHours), cooldownMin: String(s.settings.cooldownMin) })
  const [v, setV] = useState(init); const [errs, setErrs] = useState<Record<string, string>>({})
  const loading = useFakeLoad('settings', 400)
  const dirty = defs.some(d => v[d.key] !== String(s.settings[d.key]))
  const save = () => {
    const e: Record<string, string> = {}
    defs.forEach(d => {
      const raw = v[d.key].trim()
      if (raw === '') e[d.key] = 'A value is required.'
      else if (!/^\d+$/.test(raw)) e[d.key] = 'Enter a whole number with no decimals or letters.'
      else if (+raw < d.min || +raw > d.max) e[d.key] = `Must be between ${d.min} and ${d.max} ${d.unit}.`
    })
    setErrs(e)
    if (Object.keys(e).length) { s.toast('Settings were not saved. Fix the highlighted fields.', 'error'); return }
    s.saveSettings({ paymentTimeoutMin: +v.paymentTimeoutMin, offerExpiryHours: +v.offerExpiryHours, cooldownMin: +v.cooldownMin })
  }
  return (
    <>
      <PageHeader title="Platform settings" desc="Timing rules that govern payments, offers and shipments." />
      <div className="mb-5"><Notice tone="blue" title="Changes apply to future deadlines only">Deadlines already created, such as payment deadlines on pending orders and in-transit due times on shipped parcels, keep the values they were created with.</Notice></div>
      <Card title="Timing rules" action={<span className="text-xs text-gray-600">Last updated by <b className="text-gray-900">{s.settings.updatedBy}</b> on {fmt(s.settings.updatedAt)}</span>}>
        {loading ? <div className="space-y-5 p-6">{[0, 1, 2].map(i => <div key={i} className="h-12 animate-pulse rounded bg-gray-200" />)}</div> : (
          <form className="divide-y divide-gray-100" onSubmit={e => { e.preventDefault(); save() }} noValidate>
            {defs.map(d => (
              <div key={d.key} className="grid grid-cols-3 gap-8 px-6 py-5">
                <div><p className="text-sm font-semibold text-gray-900">{d.label}</p><p className="mt-1 text-sm text-gray-600">{d.help}</p></div>
                <div className="col-span-2 max-w-xs">
                  <Field id={d.key} label={`Value (${d.unit})`} error={errs[d.key]} help={`Whole number, ${d.min}–${d.max} ${d.unit}. Current: ${s.settings[d.key]} ${d.unit}.`}>
                    <div className="flex items-center gap-2">
                      <input id={d.key} inputMode="numeric" value={v[d.key]} onChange={e => { setV({ ...v, [d.key]: e.target.value }); setErrs({ ...errs, [d.key]: '' }) }} aria-invalid={!!errs[d.key]} aria-describedby={errs[d.key] ? d.key + '-err' : d.key + '-help'} className={cx(inputCls, 'w-32', errs[d.key] && 'ring-red-600')} />
                      <span className="text-sm text-gray-700">{d.unit}</span>
                    </div>
                  </Field>
                </div>
              </div>))}
            <div className="flex justify-end gap-3 bg-gray-50 px-6 py-4">
              <Btn disabled={!dirty && !Object.values(errs).some(Boolean)} onClick={() => { setV(init()); setErrs({}) }}>Cancel</Btn>
              <button type="submit" disabled={!dirty} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-emerald-700/40">Save changes</button>
            </div>
          </form>)}
      </Card>
    </>
  )
}

/* ---------------- Notifications ---------------- */
export function Notifications() {
  const s = useStore()
  const [f, setF] = useState('ALL')
  const loading = useFakeLoad(f, 350)
  const list = s.notices.filter(n => f === 'ALL' || !n.read)
  const unread = s.notices.filter(n => !n.read).length
  return (
    <>
      <PageHeader title="Notifications" desc="Operational alerts for admins." actions={<Btn disabled={!unread} onClick={s.markAllRead}>Mark all as read</Btn>} />
      <Card>
        <div className="flex gap-3 border-b border-gray-200 p-4"><Select label="Show" value={f} onChange={setF} options={['ALL', 'UNREAD']} /><span className="self-center text-sm text-gray-600">{unread} unread</span></div>
        {loading ? <div className="space-y-3 p-5">{[0, 1, 2, 3].map(i => <div key={i} className="h-12 animate-pulse rounded bg-gray-200" />)}</div> :
          list.length === 0 ? <div className="px-6 py-14 text-center"><p className="text-sm font-semibold text-gray-900">You are all caught up</p><p className="mt-1 text-sm text-gray-600">No unread notifications.</p></div> :
            <ul className="divide-y divide-gray-100">{list.map(n => (
              <li key={n.id} className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="flex gap-3"><span className={cx('mt-1.5 size-2.5 shrink-0 rounded-full', n.read ? 'bg-gray-300' : 'bg-emerald-600')} aria-label={n.read ? 'Read' : 'Unread'} />
                  <div><p className="text-sm font-semibold text-gray-900">{n.title}</p><p className="text-sm text-gray-700">{n.body}</p><p className="mt-0.5 text-xs text-gray-600">{fmt(n.at)} · {n.kind}</p></div></div>
                {!n.read && <Btn variant="ghost" onClick={() => s.markRead(n.id)}>Mark read</Btn>}
              </li>))}</ul>}
      </Card>
    </>
  )
}
