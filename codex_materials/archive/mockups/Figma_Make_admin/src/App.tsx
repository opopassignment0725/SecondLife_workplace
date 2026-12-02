import { useState } from 'react'
import { StoreProvider, useStore, type Page } from './admin/store'
import { Btn, Field, inputCls, cx } from './admin/ui'
import { Categories, Listings, Overview, Users } from './admin/pages1'
import { Cases, Delivery, Notifications, Orders, Settings } from './admin/pages2'

const Logo = ({ light }: { light?: boolean }) => (
  <div className="flex items-center gap-2.5">
    <span className="grid size-9 place-items-center rounded-xl bg-emerald-600 text-white" aria-hidden>
      <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12a8 8 0 1 1-3-6.2" /><path d="M20 4v5h-5" /></svg>
    </span>
    <span className={cx('text-lg font-bold tracking-tight', light ? 'text-white' : 'text-gray-900')}>SecondLife <span className={cx('font-medium', light ? 'text-emerald-200' : 'text-emerald-700')}>Admin</span></span>
  </div>
)

function Login({ onIn, onDenied }: { onIn: () => void; onDenied: (e: string) => void }) {
  const [email, setEmail] = useState('admin@secondlife.my'); const [pw, setPw] = useState('password'); const [err, setErr] = useState<{ email?: string; pw?: string }>({})
  const [busy, setBusy] = useState(false)
  const submit = () => {
    const e: typeof err = {}
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = 'Enter a valid email address.'
    if (!pw) e.pw = 'Password is required.'
    setErr(e); if (Object.keys(e).length) return
    setBusy(true)
    setTimeout(() => { setBusy(false); email.toLowerCase() === 'admin@secondlife.my' ? onIn() : onDenied(email) }, 700)
  }
  return (
    <div className="grid min-h-screen grid-cols-2">
      <div className="flex flex-col justify-between bg-emerald-800 p-14 text-white">
        <Logo light />
        <div><h1 className="max-w-md text-4xl font-bold leading-tight tracking-tight">Keep Malaysia’s pre-loved marketplace safe and fair.</h1>
          <p className="mt-4 max-w-md text-emerald-100">Moderate listings, oversee orders and resolve disputes for buyers and sellers across Malaysia.</p></div>
        <p className="text-sm text-emerald-200">Prototype · all data is simulated and stored locally.</p>
      </div>
      <div className="grid place-items-center bg-white p-14">
        <form className="w-full max-w-sm space-y-5" noValidate onSubmit={ev => { ev.preventDefault(); submit() }}>
          <div><h2 className="text-2xl font-bold tracking-tight text-gray-900">Sign in to Admin</h2><p className="mt-1 text-sm text-gray-600">Administrator accounts only.</p></div>
          <Field id="email" label="Email address" error={err.email}><input id="email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} aria-invalid={!!err.email} className={inputCls} /></Field>
          <Field id="pw" label="Password" error={err.pw}><input id="pw" type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} aria-invalid={!!err.pw} className={inputCls} /></Field>
          <button type="submit" disabled={busy} className="w-full rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-emerald-700/60">{busy ? 'Signing in…' : 'Sign in'}</button>
          <div className="rounded-lg bg-gray-50 p-3 text-xs text-gray-700 ring-1 ring-gray-200">
            <p className="font-semibold text-gray-900">Prototype shortcuts</p>
            <div className="mt-2 flex gap-2">
              <Btn className="!py-1 !text-xs" onClick={() => { setEmail('admin@secondlife.my'); setErr({}) }}>Use admin account</Btn>
              <Btn className="!py-1 !text-xs" onClick={() => { setEmail('chong.mei.ling@mail.my'); setErr({}) }}>Use buyer account</Btn>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

function Denied({ email, onBack }: { email: string; onBack: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center bg-gray-50 p-8">
      <div className="w-[480px] rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-gray-200">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-red-50 text-red-700" aria-hidden><svg className="size-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a4 4 0 0 0-4 4v2H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1h-1V6a4 4 0 0 0-4-4Zm2 6V6a2 2 0 1 0-4 0v2h4Z" clipRule="evenodd" /></svg></div>
        <h1 className="mt-5 text-xl font-bold text-gray-900">Access denied</h1>
        <p className="mt-2 text-sm text-gray-600"><b>{email}</b> is signed in as a Buyer or Seller and does not have the ADMIN role required for this area.</p>
        <div className="mt-7 flex justify-center gap-3"><Btn onClick={onBack}>Back to sign in</Btn><Btn variant="primary" onClick={onBack}>Use another account</Btn></div>
      </div>
    </div>
  )
}

const nav: { id: Page; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'M3 3h6v8H3V3Zm8 0h6v5h-6V3ZM3 13h6v4H3v-4Zm8-3h6v7h-6v-7Z' },
  { id: 'users', label: 'Users', icon: 'M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 8a6 6 0 0 1 12 0H4Z' },
  { id: 'listings', label: 'Listings', icon: 'M3 4h14v3H3V4Zm0 5h14v7H3V9Zm3 2v2h8v-2H6Z' },
  { id: 'categories', label: 'Categories', icon: 'M3 3h6v6H3V3Zm8 0h6v6h-6V3ZM3 11h6v6H3v-6Zm8 3a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z' },
  { id: 'orders', label: 'Orders & payments', icon: 'M3 3h2l.4 2H17l-1.6 7H6.2L4.2 5H3V3Zm4 12a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z' },
  { id: 'delivery', label: 'Delivery', icon: 'M2 5h10v8H2V5Zm10 3h3l3 3v2h-6V8ZM6 14a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z' },
  { id: 'cases', label: 'Reports & disputes', icon: 'M4 3h2v14H4V3Zm3 1h9l-2 3.5L16 11H7V4Z' },
  { id: 'settings', label: 'Settings', icon: 'M8.5 2h3l.5 2.2 1.8.8 2-1.1 2.1 2.1-1.1 2 .8 1.8 2.2.5v3l-2.2.5-.8 1.8 1.1 2-2.1 2.1-2-1.1-1.8.8-.5 2.2h-3L8 17.8l-1.8-.8-2 1.1L2.1 16l1.1-2L2.4 12 .2 11.5v-3L2.4 8l.8-1.8-1.1-2L4.2 2.1l2 1.1L8 2.4 8.5 2ZM10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z' },
  { id: 'notifications', label: 'Notifications', icon: 'M10 2a5 5 0 0 0-5 5v3l-2 3v1h14v-1l-2-3V7a5 5 0 0 0-5-5Zm-2 14a2 2 0 0 0 4 0H8Z' },
]
const pages: Record<Page, () => React.JSX.Element> = { overview: Overview, users: Users, listings: Listings, categories: Categories, orders: Orders, delivery: Delivery, cases: Cases, settings: Settings, notifications: Notifications }

function Shell({ onOut }: { onOut: () => void }) {
  const s = useStore()
  const P = pages[s.page]
  const unread = s.notices.filter(n => !n.read).length
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1440px] bg-gray-50">
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-gray-200 bg-white">
        <div className="px-5 py-5"><Logo /></div>
        <nav aria-label="Main" className="flex-1 space-y-1 px-3">
          {nav.map(n => (
            <button key={n.id} onClick={() => s.go(n.id)} aria-current={s.page === n.id ? 'page' : undefined}
              className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium', s.page === n.id ? 'bg-emerald-50 text-emerald-900' : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900')}>
              <svg aria-hidden className={cx('size-5', s.page === n.id ? 'text-emerald-700' : 'text-gray-500')} viewBox="0 0 20 20" fill="currentColor"><path d={n.icon} /></svg>
              {n.label}
              {n.id === 'notifications' && unread > 0 && <span className="ml-auto rounded-full bg-emerald-700 px-2 py-0.5 text-xs font-semibold text-white">{unread}</span>}
            </button>
          ))}
        </nav>
        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-900" aria-hidden>AR</span>
            <div className="min-w-0 text-sm"><p className="truncate font-semibold text-gray-900">Aisyah Rahman</p><p className="truncate text-xs text-gray-600">admin@secondlife.my</p></div>
          </div>
          <Btn className="mt-3 w-full" onClick={onOut}>Sign out</Btn>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-8"><P /></main>
      <div aria-live="polite" role="status" className="fixed bottom-6 right-6 z-[60] flex w-96 flex-col gap-3">
        {s.toasts.map(t => (
          <div key={t.id} className={cx('flex items-start gap-3 rounded-xl bg-white p-4 shadow-lg ring-1', t.tone === 'success' ? 'ring-emerald-200' : 'ring-red-300')}>
            <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold text-white', t.tone === 'success' ? 'bg-emerald-700' : 'bg-red-700')} aria-hidden>{t.tone === 'success' ? '✓' : '!'}</span>
            <p className="flex-1 text-sm font-medium text-gray-900">{t.msg}</p>
            <button aria-label="Dismiss notification" onClick={() => s.dismissToast(t.id)} className="text-gray-500 hover:text-gray-800">×</button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const [auth, setAuth] = useState<'out' | 'in' | 'denied'>('out'); const [denied, setDenied] = useState('')
  if (auth === 'denied') return <Denied email={denied} onBack={() => setAuth('out')} />
  if (auth === 'out') return <Login onIn={() => setAuth('in')} onDenied={e => { setDenied(e); setAuth('denied') }} />
  return <StoreProvider><Shell onOut={() => setAuth('out')} /></StoreProvider>
}
