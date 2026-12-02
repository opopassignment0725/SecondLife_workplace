import { useState } from 'react'
import { Banner, Button, Card, Chip, Dialog, EmptyState, Icon, LinkButton, PageHeader, Tabs, TextField, cx } from '../components/ui'
import { fmtAddr, type Address } from '../lib/data'
import { fmtDate, useApp } from '../lib/store'

const blank = (name: string, phone: string): Address => ({ id: '', label: '', name, phone, line1: '', city: '', state: 'Selangor', postcode: '', isDefault: false })
const STATES = ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'Wilayah Persekutuan']

export function Account() {
  const { s, a, toast } = useApp()
  const [tab, setTab] = useState('profile')
  const unread = s.notices.filter((n) => !n.read).length
  return (
    <div>
      <PageHeader title="Account" sub={s.profile.email} actions={<Button v="secondary" className="@5xl:hidden" onClick={a.logout}><Icon n="logout" className="size-4" />Log out</Button>} />
      <div className="mb-4 flex flex-wrap gap-2"><LinkButton to="offers" v="secondary"><Icon n="tag" className="size-4" />My offers</LinkButton><LinkButton to="reviews" v="secondary"><Icon n="star" className="size-4" />My reviews</LinkButton><LinkButton to="cases" v="secondary"><Icon n="flag" className="size-4" />Help cases</LinkButton></div>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'profile', label: 'Profile' }, { id: 'addresses', label: 'Addresses', count: s.addresses.length }, { id: 'notices', label: 'Notices', count: unread || undefined }, { id: 'deactivate', label: 'Deactivate' }]} />
      {tab === 'profile' && <Profile />}
      {tab === 'addresses' && <Addresses />}
      {tab === 'notices' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between"><p className="text-sm text-slate-600">{unread} unread</p><Button v="ghost" disabled={!unread} onClick={() => { a.readAllNotices(); toast('All notices marked as read', 'info') }}>Mark all as read</Button></div>
          {s.notices.length === 0 ? <EmptyState icon="bell" title="No notices" body="Order, offer and payment updates will appear here." /> :
            <ul className="space-y-2">{s.notices.map((n) => (
              <li key={n.id}><Card className={cx('flex items-start gap-3 !p-4', !n.read && 'ring-emerald-400')}><span className={cx('mt-1.5 size-2.5 shrink-0 rounded-full', n.read ? 'bg-slate-300' : 'bg-emerald-600')} /><div className="min-w-0 flex-1"><p className="font-semibold">{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</p><p className="text-sm text-slate-700">{n.body}</p><p className="mt-1 text-xs text-slate-500">{fmtDate(n.at)}</p></div>{!n.read && <Button v="ghost" onClick={() => a.readNotice(n.id)}>Mark read</Button>}</Card></li>))}</ul>}
        </div>)}
      {tab === 'deactivate' && <Deactivate />}
    </div>
  )
}

function Profile() {
  const { s, a, toast } = useApp()
  const [f, setF] = useState(s.profile), [err, setErr] = useState<Record<string, string>>({})
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (f.name.trim().length < 2) er.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) er.email = 'Enter a valid email address.'
    if (!/^(\+?60|0)1\d[- ]?\d{3,4}[- ]?\d{4}$/.test(f.phone.trim())) er.phone = 'Enter a Malaysian mobile number, for example +60 12-345 6789.'
    setErr(er)
    if (!Object.keys(er).length) { a.saveProfile(f); toast('Profile saved') }
  }
  return (
    <Card className="max-w-xl"><form onSubmit={save} noValidate className="space-y-4">
      <div className="flex items-center gap-3"><div className="grid size-14 place-items-center rounded-full bg-emerald-100 text-xl font-bold text-emerald-800">{f.name[0]}</div><div><p className="font-semibold">{s.profile.name}</p><Chip tone="green">Verified buyer</Chip></div></div>
      <TextField label="Full name" value={f.name} error={err.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <TextField label="Email" type="email" value={f.email} error={err.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <TextField label="Mobile number" type="tel" value={f.phone} error={err.phone} hint="We share this only with the seller of your order." onChange={(e) => setF({ ...f, phone: e.target.value })} />
      <div className="flex gap-2"><Button type="submit">Save changes</Button><Button v="secondary" onClick={() => { setF(s.profile); setErr({}) }}>Reset</Button></div>
    </form></Card>
  )
}

function Addresses() {
  const { s, a, toast } = useApp()
  const [edit, setEdit] = useState<Address | null>(null), [del, setDel] = useState<string | null>(null), [err, setErr] = useState<Record<string, string>>({})
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const x = edit!, er: Record<string, string> = {}
    if (!x.label.trim()) er.label = 'Give this address a name, like Home.'
    if (x.name.trim().length < 2) er.name = 'Enter the recipient name.'
    if (!/^(\+?60|0)1\d[- ]?\d{3,4}[- ]?\d{4}$/.test(x.phone.trim())) er.phone = 'Enter a Malaysian mobile number.'
    if (x.line1.trim().length < 5) er.line1 = 'Enter the street address.'
    if (!x.city.trim()) er.city = 'Enter the city.'
    if (!/^\d{5}$/.test(x.postcode)) er.postcode = 'Postcode must be 5 digits.'
    setErr(er)
    if (Object.keys(er).length) return
    a.saveAddress({ ...x, id: x.id || 'a' + Math.random().toString(36).slice(2, 6) }); setEdit(null); toast('Address saved')
  }
  if (edit) {
    const up = (k: keyof Address, v: string | boolean) => setEdit({ ...edit, [k]: v })
    return (
      <Card className="max-w-2xl"><form onSubmit={save} noValidate className="grid gap-4 @md:grid-cols-2">
        <h2 className="font-semibold @md:col-span-2">{edit.id ? 'Edit address' : 'New address'}</h2>
        <TextField label="Address name" placeholder="Home" value={edit.label} error={err.label} onChange={(e) => up('label', e.target.value)} />
        <TextField label="Recipient" value={edit.name} error={err.name} onChange={(e) => up('name', e.target.value)} />
        <TextField label="Mobile number" value={edit.phone} error={err.phone} onChange={(e) => up('phone', e.target.value)} />
        <TextField label="Postcode" inputMode="numeric" maxLength={5} value={edit.postcode} error={err.postcode} onChange={(e) => up('postcode', e.target.value)} />
        <div className="@md:col-span-2"><TextField label="Street address" value={edit.line1} error={err.line1} onChange={(e) => up('line1', e.target.value)} placeholder="No. 5, Jalan Bukit Bintang" /></div>
        <TextField label="City" value={edit.city} error={err.city} onChange={(e) => up('city', e.target.value)} />
        <div><label htmlFor="st" className="mb-1.5 block text-sm font-medium">State</label><select id="st" value={edit.state} onChange={(e) => up('state', e.target.value)} className="min-h-11 w-full rounded-lg border-0 bg-white px-3 text-base ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-emerald-700 @md:text-sm">{STATES.map((x) => <option key={x}>{x}</option>)}</select></div>
        <label className="flex min-h-11 items-center gap-3 text-sm @md:col-span-2"><input type="checkbox" className="size-5 rounded text-emerald-700" checked={edit.isDefault} onChange={(e) => up('isDefault', e.target.checked)} />Use as my default address</label>
        <div className="flex flex-col-reverse gap-2 @md:col-span-2 @md:flex-row @md:justify-end"><Button v="secondary" onClick={() => { setEdit(null); setErr({}) }}>Cancel</Button><Button type="submit">Save address</Button></div>
      </form></Card>)
  }
  return (
    <div className="space-y-3">
      <div className="flex justify-end"><Button onClick={() => { setErr({}); setEdit(blank(s.profile.name, s.profile.phone)) }}><Icon n="plus" className="size-4" />Add address</Button></div>
      {s.addresses.length === 0 ? <EmptyState icon="pin" title="No addresses yet" body="Add a delivery address to check out." /> :
        <ul className="grid gap-3 @3xl:grid-cols-2">{s.addresses.map((x) => (
          <li key={x.id}><Card className={cx('h-full space-y-2', x.isDefault && 'ring-emerald-500')}>
            <div className="flex items-center gap-2"><Icon n="pin" className="size-5 text-emerald-700" /><h2 className="font-semibold">{x.label}</h2>{x.isDefault && <Chip tone="green">Default</Chip>}</div>
            <p className="text-sm text-slate-700">{x.name} · {x.phone}<br />{fmtAddr(x)}</p>
            <div className="flex flex-wrap gap-2"><Button v="secondary" onClick={() => { setErr({}); setEdit(x) }}>Edit</Button>{!x.isDefault && <Button v="secondary" onClick={() => { a.setDefaultAddress(x.id); toast(`${x.label} is now your default address`) }}>Set as default</Button>}<Button v="ghost" className="!text-red-700 hover:!bg-red-50" onClick={() => setDel(x.id)}>Delete</Button></div>
          </Card></li>))}</ul>}
      <Dialog open={!!del} title="Delete this address?" onClose={() => setDel(null)} actions={<><Button v="secondary" onClick={() => setDel(null)}>Keep</Button><Button v="danger" onClick={() => { a.deleteAddress(del!); setDel(null); toast('Address deleted', 'info') }}>Delete</Button></>}><p>Existing orders keep their delivery address. {s.addresses.find((x) => x.id === del)?.isDefault && 'Another address will become your default.'}</p></Dialog>
    </div>
  )
}

function Deactivate() {
  const { s, a } = useApp()
  const [open, setOpen] = useState(false), [ok, setOk] = useState(false)
  const activeOrders = s.orders.filter((o) => o.status === 'AWAITING_PAYMENT' || o.status === 'PAID')
  return (
    <Card className="max-w-xl space-y-4">
      <h2 className="font-semibold">Deactivate account</h2>
      <p className="text-sm text-slate-700">Your profile and listings will be hidden and you will be logged out. You can reactivate anytime by logging in.</p>
      {activeOrders.length > 0 ? (
        <Banner tone="warn" title="You can not deactivate yet">You have {activeOrders.length} active order{activeOrders.length > 1 ? 's' : ''}. Finish, pay or cancel them first.
          <ul className="mt-2 space-y-1">{activeOrders.map((o) => <li key={o.id}><a className="font-semibold underline" href={'#/order/' + o.id}>{o.id}</a> · {o.status === 'PAID' ? 'Paid, not yet completed' : 'Awaiting payment'}</li>)}</ul></Banner>) :
        <Banner tone="success" title="No active orders">You are free to deactivate your account.</Banner>}
      <Button v="danger" disabled={activeOrders.length > 0} onClick={() => { setOk(false); setOpen(true) }}>Deactivate my account</Button>
      <Dialog open={open} title="Deactivate your account?" onClose={() => setOpen(false)} actions={<><Button v="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button v="danger" disabled={!ok} onClick={() => { setOpen(false); a.deactivate() }}>Deactivate</Button></>}>
        <p>You will not be able to shop or make offers until you reactivate.</p>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 rounded text-red-700" checked={ok} onChange={(e) => setOk(e.target.checked)} />I understand</label>
      </Dialog>
    </Card>
  )
}
