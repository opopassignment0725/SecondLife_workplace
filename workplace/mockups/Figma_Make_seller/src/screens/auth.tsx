import { useState } from 'react'
import { Banner, Button, Card, Icon, Spinner, TextField, Tabs } from '../components/ui'
import { useApp } from '../lib/store'

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

export function AuthScreen() {
  const { a, toast } = useApp()
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ name: '', email: 'aisyah.rahman@example.my', phone: '', pw: 'Demo1234', pw2: '', terms: false })
  const [err, setErr] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const set = (k: string, v: string | boolean) => setF((x) => ({ ...x, [k]: v }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (mode === 'register' && f.name.trim().length < 2) er.name = 'Enter your full name.'
    if (!emailOk(f.email)) er.email = 'Enter a valid email, for example name@example.my.'
    if (mode === 'register' && !/^(\+?60|0)1\d[- ]?\d{3,4}[- ]?\d{4}$/.test(f.phone.replace(/\s/g, ' ').trim())) er.phone = 'Enter a Malaysian mobile number, for example 012-345 6789.'
    if (mode === 'login' ? !f.pw : f.pw.length < 8 || !/\d/.test(f.pw)) er.pw = mode === 'login' ? 'Enter your password.' : 'Use at least 8 characters including a number.'
    if (mode === 'register' && f.pw2 !== f.pw) er.pw2 = 'Passwords do not match.'
    if (mode === 'register' && !f.terms) er.terms = 'Please accept the terms to continue.'
    setErr(er); setFail('')
    if (Object.keys(er).length) return
    setBusy(true)
    setTimeout(() => {
      setBusy(false)
      if (mode === 'login' && f.pw.toLowerCase() === 'wrongpass') { setFail('The email or password is incorrect. Check them and try again.'); return }
      a.login(mode === 'register' ? { name: f.name, email: f.email, phone: f.phone } : undefined)
      toast(mode === 'register' ? 'Welcome to SecondLife. Your account is ready.' : 'Welcome back, Aisyah.')
      window.location.hash = '/products'
    }, 800)
  }

  return (
    <div className="mx-auto grid min-h-full max-w-5xl items-stretch gap-0 @3xl:grid-cols-2 @3xl:py-10">
      <div className="hidden flex-col justify-between rounded-l-2xl bg-emerald-800 p-10 text-white @3xl:flex">
        <div className="flex items-center gap-2 text-xl font-extrabold"><Icon n="shield" className="size-7" />SecondLife</div>
        <div>
          <h1 className="text-4xl font-extrabold leading-tight">Good things deserve a second home.</h1>
          <p className="mt-4 text-emerald-100">Buy preloved electronics, fashion and home goods from trusted Malaysian sellers. Make offers, pay safely and track every parcel.</p>
        </div>
        <ul className="space-y-2 text-sm text-emerald-50">
          {['Seller ratings from real buyers', 'Pay each seller separately', 'Help if something goes wrong'].map((t) => <li key={t} className="flex items-center gap-2"><Icon n="check" className="size-4" />{t}</li>)}
        </ul>
      </div>
      <div className="bg-white p-6 @md:p-10 @3xl:rounded-r-2xl">
        <div className="mb-6 flex items-center gap-2 text-xl font-extrabold text-emerald-800 @3xl:hidden"><Icon n="shield" className="size-7" />SecondLife</div>
        <Tabs value={mode} onChange={(m) => { setMode(m); setErr({}); setFail('') }} tabs={[{ id: 'login', label: 'Log in' }, { id: 'register', label: 'Create account' }]} />
        <form onSubmit={submit} noValidate className="space-y-4">
          {fail && <Banner tone="error" title="Could not log in">{fail}</Banner>}
          {mode === 'register' && <TextField label="Full name" autoComplete="name" value={f.name} error={err.name} onChange={(e) => set('name', e.target.value)} placeholder="Aisyah binti Rahman" />}
          <TextField label="Email" type="email" autoComplete="email" value={f.email} error={err.email} onChange={(e) => set('email', e.target.value)} />
          {mode === 'register' && <TextField label="Mobile number" type="tel" autoComplete="tel" value={f.phone} error={err.phone} hint="Used for delivery updates." onChange={(e) => set('phone', e.target.value)} placeholder="012-345 6789" />}
          <TextField label="Password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.pw} error={err.pw} hint={mode === 'register' ? 'At least 8 characters with a number.' : undefined} onChange={(e) => set('pw', e.target.value)} />
          {mode === 'register' && <TextField label="Confirm password" type="password" autoComplete="new-password" value={f.pw2} error={err.pw2} onChange={(e) => set('pw2', e.target.value)} />}
          {mode === 'register' && (
            <div>
              <label className="flex min-h-11 items-center gap-3 text-sm text-slate-800"><input type="checkbox" className="size-5 rounded border-slate-400 text-emerald-700 focus:ring-emerald-700" checked={f.terms} onChange={(e) => set('terms', e.target.checked)} />I agree to the Terms and Privacy Policy</label>
              {err.terms && <p className="mt-1 text-sm font-medium text-red-700">{err.terms}</p>}
            </div>
          )}
          <Button type="submit" block disabled={busy}>{busy && <Spinner />}{busy ? 'Please wait' : mode === 'login' ? 'Log in' : 'Create account'}</Button>
        </form>
        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">Prototype: the demo account is filled in. Enter the password <b>wrongpass</b> to see the error state.</p>
      </div>
    </div>
  )
}

export function Deactivated() {
  const { a, toast } = useApp()
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-slate-100 text-slate-700"><Icon n="user" className="size-7" /></div>
        <h1 className="mt-4 text-xl font-bold">Your account is deactivated</h1>
        <p className="mt-2 text-sm text-slate-600">Your profile is hidden and you can no longer place orders. You can reactivate whenever you like.</p>
        <Button className="mt-5" block onClick={() => { a.reactivate(); toast('Account reactivated. Welcome back.'); window.location.hash = '/account' }}>Reactivate account</Button>
        <Button v="secondary" className="mt-2" block onClick={a.logout}>Log out</Button>
      </Card>
    </div>
  )
}
