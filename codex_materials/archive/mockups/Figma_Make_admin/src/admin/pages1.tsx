import { useEffect, useMemo, useState } from 'react'
import { fmt, rm, type Category, type Listing, type User } from './data'
import { orderTotal, useStore } from './store'
import { Btn, Card, Chip, Confirm, DataTable, DL, Drawer, Field, inputCls, Modal, Notice, PageHeader, Section, Select, Toolbar, useFakeLoad, type Col } from './ui'

function useFocus(set: (id: string) => void) {
  const { focusId, setFocusId } = useStore()
  useEffect(() => { if (focusId) { set(focusId); setFocusId(null) } }, [focusId])
}
const Link = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
  <button onClick={e => { e.stopPropagation(); onClick() }} className="font-medium text-emerald-800 underline-offset-2 hover:underline">{children}</button>
)
export { Link }

/* ---------------- Overview ---------------- */
export function Overview() {
  const s = useStore()
  const loading = useFakeLoad('overview')
  const gmv = s.orders.filter(o => o.payment.status === 'PAID' || o.payment.status === 'REFUNDED').reduce((a, o) => a + orderTotal(o), 0)
  const kpis = [
    { l: 'Gross merchandise value', v: rm(gmv), d: '+12.4% vs last week', go: () => s.go('orders') },
    { l: 'Active users', v: String(s.users.filter(u => u.status === 'ACTIVE').length), d: `${s.users.filter(u => u.status === 'SUSPENDED').length} suspended`, go: () => s.go('users') },
    { l: 'Active listings', v: String(s.listings.filter(l => l.status === 'ACTIVE').length), d: `${s.listings.filter(l => l.status === 'DISABLED').length} disabled`, go: () => s.go('listings') },
    { l: 'Open cases', v: String(s.cases.filter(c => c.status !== 'RESOLVED').length), d: `${s.orders.filter(o => o.refund && !o.refund.executedAt).length} refund(s) awaiting processing`, go: () => s.go('cases') },
  ]
  const weekly = [12400, 15800, 11200, 18900, 21400, 17300, 23100]
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const max = Math.max(...weekly)
  const statuses = ['PENDING', 'PAID', 'COMPLETED', 'CANCELLED'] as const
  const pts = [8, 11, 9, 14, 16, 13, 19].map((v, i) => `${20 + i * 55},${110 - v * 4.5}`).join(' ')
  return (
    <>
      <PageHeader title="Overview" desc="Marketplace health at a glance." actions={<Chip v="SAMPLE DATA" tone="yellow" />} />
      <div className="grid grid-cols-4 gap-5">
        {kpis.map(k => (
          <button key={k.l} onClick={k.go} className="rounded-xl bg-white p-5 text-left shadow-sm ring-1 ring-gray-200 hover:ring-emerald-600">
            <p className="text-sm font-medium text-gray-600">{k.l}</p>
            {loading ? <div className="mt-3 h-8 w-32 animate-pulse rounded bg-gray-200" /> : <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900">{k.v}</p>}
            <p className="mt-1 text-xs text-gray-600">{k.d} <span className="text-gray-500">(sample)</span></p>
          </button>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-3 gap-5">
        <Card title="Daily GMV, last 7 days (RM, sample data)" className="col-span-2">
          <div className="p-5">
            <div className="flex h-48 items-end gap-4" role="img" aria-label="Bar chart of sample daily GMV">
              {weekly.map((v, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-medium text-gray-700">{(v / 1000).toFixed(1)}k</span>
                  <div className="w-full rounded-t-md bg-emerald-600" style={{ height: `${(v / max) * 130}px` }} />
                  <span className="text-xs text-gray-600">{days[i]}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
        <Card title="Orders by status (live from local state)">
          <ul className="space-y-4 p-5">
            {statuses.map(st => {
              const n = s.orders.filter(o => o.status === st).length
              return (
                <li key={st}>
                  <div className="mb-1 flex justify-between text-sm"><Chip v={st} /><span className="font-semibold">{n}</span></div>
                  <div className="h-2 rounded-full bg-gray-100"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${(n / s.orders.length) * 100}%` }} /></div>
                </li>
              )
            })}
          </ul>
        </Card>
        <Card title="New orders per day (sample data)" className="col-span-2">
          <svg viewBox="0 0 400 130" className="h-40 w-full p-4" role="img" aria-label="Line chart of sample orders per day">
            <polyline points={pts} fill="none" stroke="#047857" strokeWidth="3" strokeLinejoin="round" />
            {pts.split(' ').map(p => <circle key={p} cx={p.split(',')[0]} cy={p.split(',')[1]} r="4" fill="#fff" stroke="#047857" strokeWidth="2" />)}
          </svg>
        </Card>
        <Card title="Needs attention" action={<Btn variant="ghost" onClick={() => s.go('cases')}>View cases</Btn>}>
          <ul className="divide-y divide-gray-100">
            {s.cases.filter(c => c.status === 'OPEN').slice(0, 4).map(c => (
              <li key={c.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <button className="text-left hover:underline" onClick={() => s.go('cases', c.id)}><span className="font-medium">{c.id}</span><br /><span className="text-gray-600">{c.summary.slice(0, 40)}…</span></button>
                <Chip v={c.type} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}

/* ---------------- Users ---------------- */
export function Users() {
  const s = useStore()
  const [q, setQ] = useState(''); const [role, setRole] = useState('ALL'); const [status, setStatus] = useState('ALL')
  const [sel, setSel] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<User | null>(null)
  useFocus(setSel)
  const loading = useFakeLoad(q + role + status, 350)
  const rows = s.users.filter(u => (role === 'ALL' || u.role === role) && (status === 'ALL' || u.status === status) && (u.name + u.email + u.id).toLowerCase().includes(q.toLowerCase()))
  const cols: Col<User>[] = [
    { header: 'User', render: u => <div><p className="font-medium text-gray-900">{u.name}</p><p className="text-xs text-gray-600">{u.email}</p></div> },
    { header: 'ID', render: u => u.id }, { header: 'Role', render: u => <Chip v={u.role} /> },
    { header: 'Status', render: u => <Chip v={u.status} /> }, { header: 'City', render: u => u.city },
  ]
  const user = s.users.find(u => u.id === sel)
  const restricted = user?.role === 'ADMIN' ? 'Administrator accounts cannot be suspended from this screen.' : null
  const userOrders = user ? s.orders.filter(o => o.buyerId === user.id || o.sellerId === user.id) : []
  return (
    <>
      <PageHeader title="Users" desc="Inspect accounts and suspend or restore access." />
      <Card>
        <Toolbar search={q} onSearch={setQ} placeholder="Search name, email or ID">
          <Select label="Role" value={role} onChange={setRole} options={['ALL', 'BUYER', 'SELLER', 'ADMIN']} />
          <Select label="Status" value={status} onChange={setStatus} options={['ALL', 'ACTIVE', 'SUSPENDED']} />
        </Toolbar>
        <DataTable rows={rows} cols={cols} loading={loading} onOpen={u => setSel(u.id)} resetKey={q + role + status} emptyTitle="No users match your filters" emptyHint="Try a different search term or clear the filters." />
      </Card>
      <Drawer open={!!user} onClose={() => setSel(null)} title={user?.name ?? ''} subtitle={user && <span className="flex gap-2"><Chip v={user.role} /><Chip v={user.status} /></span>}>
        {user && <>
          <Section title="Profile"><DL items={[['User ID', user.id], ['Email', user.email], ['Phone', user.phone], ['City', user.city], ['Joined', fmt(user.joined)]]} /></Section>
          <Section title={`Orders (${userOrders.length})`}>
            {userOrders.length === 0 ? <p className="text-sm text-gray-600">No orders for this user.</p> :
              <ul className="space-y-1.5 text-sm">{userOrders.slice(0, 5).map(o => <li key={o.id} className="flex justify-between"><Link onClick={() => s.go('orders', o.id)}>{o.id}</Link><span>{rm(orderTotal(o))} <Chip v={o.status} /></span></li>)}</ul>}
          </Section>
          <Section title="Reports involving this user">
            <ul className="space-y-1.5 text-sm">{s.cases.filter(c => c.userId === user.id || c.reporterId === user.id).map(c => <li key={c.id}><Link onClick={() => s.go('cases', c.id)}>{c.id}</Link> <Chip v={c.status} /></li>)}
              {!s.cases.some(c => c.userId === user.id || c.reporterId === user.id) && <li className="text-gray-600">None.</li>}</ul>
          </Section>
          <Section title="Account action">
            {restricted && <Notice tone="yellow" title="Restricted action">{restricted}</Notice>}
            {user.status === 'ACTIVE'
              ? <Btn variant="danger" disabled={!!restricted} onClick={() => setConfirm(user)}>Suspend user</Btn>
              : <Btn variant="primary" onClick={() => setConfirm(user)}>Restore user</Btn>}
          </Section>
        </>}
      </Drawer>
      <Confirm open={!!confirm} danger={confirm?.status === 'ACTIVE'} title={confirm?.status === 'ACTIVE' ? `Suspend ${confirm?.name}?` : `Restore ${confirm?.name}?`}
        confirmLabel={confirm?.status === 'ACTIVE' ? 'Suspend user' : 'Restore user'}
        body={confirm?.status === 'ACTIVE' ? 'The user will be unable to sign in, list items or place orders. Existing orders remain visible to both parties.' : 'The user will regain access to their account immediately.'}
        onCancel={() => setConfirm(null)} onConfirm={() => { s.setUserStatus(confirm!.id, confirm!.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'); setConfirm(null) }} />
    </>
  )
}

/* ---------------- Listings ---------------- */
export function Listings() {
  const s = useStore()
  const [q, setQ] = useState(''); const [status, setStatus] = useState('ALL'); const [cat, setCat] = useState('ALL')
  const [sel, setSel] = useState<string | null>(null)
  const [disabling, setDisabling] = useState(false); const [reason, setReason] = useState(''); const [err, setErr] = useState('')
  useFocus(setSel)
  const loading = useFakeLoad(q + status + cat, 350)
  const model = (l: Listing) => s.models.find(m => m.id === l.modelId)!
  const catName = (l: Listing) => s.categories.find(c => c.id === model(l).categoryId)?.name ?? '—'
  const seller = (l: Listing) => s.users.find(u => u.id === l.sellerId)!
  const rows = s.listings.filter(l => (status === 'ALL' || l.status === status) && (cat === 'ALL' || catName(l) === cat) && (l.title + l.id + seller(l).name).toLowerCase().includes(q.toLowerCase()))
  const cols: Col<Listing>[] = [
    { header: 'Listing', render: l => <div><p className="max-w-xs truncate font-medium text-gray-900">{l.title}</p><p className="text-xs text-gray-600">{l.id}</p></div> },
    { header: 'Seller', render: l => seller(l).name }, { header: 'Model', render: l => model(l).name },
    { header: 'Price', render: l => rm(l.price) },
    { header: 'Stock', render: l => l.stock === 0 ? <span className="font-medium text-amber-800">Out of stock</span> : l.stock },
    { header: 'Status', render: l => <Chip v={l.status} /> },
  ]
  const l = s.listings.find(x => x.id === sel)
  const history = l ? s.orders.filter(o => o.items.some(i => i.listingId === l.id)) : []
  const close = () => { setDisabling(false); setReason(''); setErr('') }
  return (
    <>
      <PageHeader title="Listing moderation" desc="Review listings and disable those that violate policy." />
      <Card>
        <Toolbar search={q} onSearch={setQ} placeholder="Search title, ID or seller">
          <Select label="Status" value={status} onChange={setStatus} options={['ALL', 'ACTIVE', 'DISABLED']} />
          <Select label="Category" value={cat} onChange={setCat} options={['ALL', ...s.categories.map(c => c.name)]} />
        </Toolbar>
        <DataTable rows={rows} cols={cols} loading={loading} onOpen={x => setSel(x.id)} resetKey={q + status + cat} emptyTitle="No listings found" emptyHint="Adjust your filters." />
      </Card>
      <Drawer open={!!l} onClose={() => { setSel(null); close() }} title={l?.title ?? ''} subtitle={l && <span className="flex gap-2"><Chip v={l.status} />{l.stock === 0 && <Chip v="OUT OF STOCK" tone="yellow" />}</span>}>
        {l && <>
          <Section title="Listing"><DL items={[['Listing ID', l.id], ['Price', rm(l.price)], ['Condition', l.condition], ['Stock', `${l.stock} unit(s)`], ['Created', fmt(l.createdAt)]]} /></Section>
          <Section title="Seller"><DL items={[['Name', <Link onClick={() => s.go('users', seller(l).id)}>{seller(l).name}</Link>], ['Account', <Chip v={seller(l).status} />]]} /></Section>
          <Section title="Model"><DL items={[['Model', model(l).name], ['Brand', model(l).brand], ['Category', catName(l)]]} /></Section>
          <Section title={`Purchase history (${history.length})`}>
            {history.length === 0 ? <p className="text-sm text-gray-600">No purchases yet.</p> :
              <ul className="space-y-1.5 text-sm">{history.map(o => <li key={o.id} className="flex justify-between"><Link onClick={() => s.go('orders', o.id)}>{o.id}</Link><Chip v={o.status} /></li>)}</ul>}
          </Section>
          <Section title="Moderation">
            {l.status === 'DISABLED' && <div className="mb-3"><Notice tone="red" title="Listing disabled">{l.disabledReason}</Notice></div>}
            <Notice>Disabling hides the listing from buyers. Existing orders and purchase history are preserved.</Notice>
            <div className="mt-3">{l.status === 'ACTIVE' ? <Btn variant="danger" onClick={() => setDisabling(true)}>Disable listing</Btn> : <Btn variant="primary" onClick={() => s.setListingStatus(l.id, 'ACTIVE')}>Re-enable listing</Btn>}</div>
          </Section>
        </>}
      </Drawer>
      <Modal open={disabling} onClose={close} title={`Disable ${l?.id}?`}
        footer={<><Btn onClick={close}>Cancel</Btn><Btn variant="danger" onClick={() => { if (reason.trim().length < 5) { setErr('Enter a violation reason (at least 5 characters).'); return } s.setListingStatus(l!.id, 'DISABLED', reason.trim()); close() }}>Disable listing</Btn></>}>
        <p>The listing will be removed from search and cannot be purchased. {history.length} existing order(s) stay intact.</p>
        <Field id="reason" label="Violation reason" error={err}>
          <textarea id="reason" data-autofocus rows={3} value={reason} onChange={e => { setReason(e.target.value); setErr('') }} aria-invalid={!!err} aria-describedby={err ? 'reason-err' : undefined} className={inputCls} />
        </Field>
      </Modal>
    </>
  )
}

/* ---------------- Categories ---------------- */
export function Categories() {
  const s = useStore()
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState<Category | 'new' | null>(null); const [name, setName] = useState(''); const [err, setErr] = useState('')
  const [del, setDel] = useState<Category | null>(null); const [delErr, setDelErr] = useState('')
  const loading = useFakeLoad(q, 300)
  const count = (c: Category) => s.models.filter(m => m.categoryId === c.id).length
  const rows = useMemo(() => s.categories.filter(c => c.name.toLowerCase().includes(q.toLowerCase())), [s.categories, q])
  const cols: Col<Category>[] = [
    { header: 'Category', render: c => <span className="font-medium text-gray-900">{c.name}</span> }, { header: 'ID', render: c => c.id },
    { header: 'Models', render: c => count(c) || <span className="text-gray-500">0 (unused)</span> },
    { header: 'Listings', render: c => s.listings.filter(l => s.models.find(m => m.id === l.modelId)?.categoryId === c.id).length },
    { header: '', className: 'text-right', render: c => <span className="flex justify-end gap-2"><Btn onClick={() => { setEdit(c); setName(c.name); setErr('') }}>Edit</Btn><Btn variant="danger" onClick={() => { setDel(c); const r = s.models.filter(m => m.categoryId === c.id); setDelErr(r.length ? `Referenced by ${r.length} model${r.length > 1 ? "s" : ""}: ${r.map(m => m.name).join(", ")}.` : "") }}>Delete</Btn></span> },
  ]
  const closeEdit = () => { setEdit(null); setErr('') }
  const submit = () => { const e = s.saveCategory(name, edit === 'new' ? undefined : (edit as Category).id); if (e) setErr(e); else closeEdit() }
  return (
    <>
      <PageHeader title="Categories" desc="Organise product models. Categories referenced by a model cannot be deleted." actions={<Btn variant="primary" onClick={() => { setEdit('new'); setName(''); setErr('') }}>New category</Btn>} />
      <Card>
        <Toolbar search={q} onSearch={setQ} placeholder="Search categories" />
        <DataTable rows={rows} cols={cols} loading={loading} resetKey={q} emptyTitle="No categories found" emptyHint="Create a category to get started." />
      </Card>
      <Modal open={!!edit} onClose={closeEdit} title={edit === 'new' ? 'New category' : 'Edit category'} footer={<><Btn onClick={closeEdit}>Cancel</Btn><Btn variant="primary" onClick={submit}>{edit === 'new' ? 'Create' : 'Save changes'}</Btn></>}>
        <Field id="cat" label="Category name" error={err} help="Names must be unique (case-insensitive), up to 40 characters.">
          <input id="cat" data-autofocus value={name} onChange={e => { setName(e.target.value); setErr('') }} onKeyDown={e => e.key === 'Enter' && submit()} aria-invalid={!!err} aria-describedby={err ? 'cat-err' : 'cat-help'} className={inputCls} />
        </Field>
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title={delErr ? 'Cannot delete category' : `Delete “${del?.name}”?`}
        footer={delErr ? <Btn variant="primary" data-autofocus onClick={() => setDel(null)}>Close</Btn> : <><Btn onClick={() => setDel(null)}>Cancel</Btn><Btn variant="danger" onClick={() => { const e = s.deleteCategory(del!.id); if (e) setDelErr(e); else setDel(null) }}>Delete category</Btn></>}>
        {delErr ? <Notice tone="red" title="Deletion blocked">{delErr} Reassign or remove those models first.</Notice> : <p>This permanently removes the category. No models reference it.</p>}
      </Modal>
    </>
  )
}
