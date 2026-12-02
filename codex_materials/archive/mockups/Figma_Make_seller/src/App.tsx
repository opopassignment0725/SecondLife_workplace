import { useEffect, useState } from 'react'
import { StoreProvider, useApp } from './lib/store'
import { Icon, OverlayCtx, Toasts, cx, Button } from './components/ui'
import { AuthScreen, Deactivated } from './screens/auth'
import { Products, ProductDetail, Wishlist, OfferForm, Offers } from './screens/shop'
import { Cart, Checkout } from './screens/buy'
import { Orders, OrderDetail, Pay, Track } from './screens/orders'
import { Reviews, Cases } from './screens/after'
import { Account } from './screens/account'

const NAV = [
  { to: 'products', label: 'Shop', icon: 'home' },
  { to: 'wishlist', label: 'Wishlist', icon: 'heart' },
  { to: 'cart', label: 'Cart', icon: 'cart' },
  { to: 'orders', label: 'Orders', icon: 'box' },
  { to: 'account', label: 'Account', icon: 'user' },
]

function Screen() {
  const { route } = useApp()
  const [r, id] = route
  switch (r) {
    case 'product': return <ProductDetail id={id} />
    case 'wishlist': return <Wishlist />
    case 'offer': return <OfferForm id={id} />
    case 'offers': return <Offers />
    case 'cart': return <Cart />
    case 'checkout': return <Checkout />
    case 'orders': return <Orders />
    case 'order': return <OrderDetail id={id} />
    case 'pay': return <Pay id={id} />
    case 'track': return <Track id={id} />
    case 'reviews': return <Reviews />
    case 'cases': return <Cases />
    case 'account': return <Account />
    default: return <Products />
  }
}

function Shell() {
  const { s, route, a } = useApp()
  const cur = route[0] || 'products'
  const section = ({ product: 'products', offer: 'products', offers: 'products', checkout: 'cart', order: 'orders', pay: 'orders', track: 'orders', reviews: 'orders', cases: 'orders' } as Record<string, string>)[cur] ?? cur
  const cartCount = s.cart.filter((l) => l.status === 'ACTIVE').length
  const unread = s.notices.filter((n) => !n.read).length
  const badge = (to: string) => (to === 'cart' ? cartCount : to === 'account' ? unread : to === 'wishlist' ? s.wishlist.length : 0)
  if (!s.user) return <div className="min-h-full bg-slate-50"><AuthScreen /></div>
  if (s.deactivated) return <div className="min-h-full bg-slate-50"><Deactivated /></div>
  return (
    <div className="flex min-h-full flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 @3xl:px-8">
          <a href="#/products" className="flex min-h-11 items-center gap-2 rounded-lg text-lg font-extrabold text-emerald-800"><span className="grid size-8 place-items-center rounded-lg bg-emerald-700 text-white"><Icon n="shield" className="size-5" /></span>SecondLife</a>
          <nav aria-label="Main" className="ml-6 hidden items-center gap-1 @5xl:flex">
            {NAV.map((n) => (
              <a key={n.to} href={'#/' + n.to} aria-current={section === n.to ? 'page' : undefined} className={cx('relative inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold', section === n.to ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700 hover:bg-slate-100')}>
                <Icon n={n.icon} className="size-5" />{n.label}
                {badge(n.to) > 0 && <span className="rounded-full bg-emerald-700 px-1.5 text-xs font-bold text-white">{badge(n.to)}</span>}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <a href="#/offers" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"><Icon n="tag" /><span className="hidden @3xl:inline">My offers</span><span className="sr-only @3xl:hidden">My offers</span></a>
            <a href="#/account" aria-label={`Notices, ${unread} unread`} className="relative grid size-11 place-items-center rounded-lg text-slate-700 hover:bg-slate-100"><Icon n="bell" />{unread > 0 && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-red-600 ring-2 ring-white" />}</a>
            <Button v="ghost" className="hidden @5xl:inline-flex" onClick={a.logout}><Icon n="logout" className="size-4" />Log out</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 @3xl:px-8 @3xl:py-8"><Screen /></main>
      <footer className="hidden border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-600 @5xl:block">SecondLife Malaysia. Prototype with sample data only. Payments and tracking are simulated.</footer>
      <nav aria-label="Main" className="sticky bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white @5xl:hidden">
        {NAV.map((n) => (
          <a key={n.to} href={'#/' + n.to} aria-current={section === n.to ? 'page' : undefined} className={cx('relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold', section === n.to ? 'text-emerald-800' : 'text-slate-600')}>
            <span className="relative"><Icon n={n.icon} className="size-6" />{badge(n.to) > 0 && <span className="absolute -right-2.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-emerald-700 px-1 text-[10px] font-bold text-white">{badge(n.to)}</span>}</span>
            {n.label}
          </a>
        ))}
      </nav>
    </div>
  )
}

function Frame({ mode }: { mode: 'fit' | 'desktop' | 'mobile' }) {
  const { toasts } = useApp()
  const [overlay, setOverlay] = useState<HTMLElement | null>(null)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => { const f = () => setVp({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  const avail = vp.h - 56
  const zoom = mode === 'desktop' ? Math.min(1, (vp.w - 24) / 1440) : 1
  const style = mode === 'desktop' ? { width: 1440, height: avail / zoom - 8 / zoom, zoom } : mode === 'mobile' ? { width: 390, height: Math.min(844, avail - 16) } : { height: avail }
  return (
    <div className={cx('flex justify-center', mode !== 'fit' && 'p-2')}>
      <div className={cx('@container relative flex flex-col overflow-hidden bg-slate-50', mode === 'fit' ? 'w-full' : 'shrink-0 rounded-2xl shadow-2xl ring-1 ring-slate-400', mode === 'mobile' && 'rounded-[2rem] ring-8 ring-slate-800')} style={{ ...style, transform: 'translateZ(0)' }} data-frame={mode}>
        <div data-scroller className="min-h-0 flex-1 overflow-y-auto"><OverlayCtx.Provider value={overlay}><Shell /></OverlayCtx.Provider></div>
        <div ref={setOverlay} className="pointer-events-none absolute inset-0 z-50" />
        <OverlayCtx.Provider value={overlay}><Toasts items={toasts} /></OverlayCtx.Provider>
      </div>
    </div>
  )
}

function Toolbar({ mode, setMode }: { mode: string; setMode: (m: 'fit' | 'desktop' | 'mobile') => void }) {
  const { settings, setSettings, a, toast } = useApp()
  const [open, setOpen] = useState(false)
  const opts = [['fit', 'Responsive'], ['desktop', 'Desktop 1440'], ['mobile', 'Mobile 390']] as const
  return (
    <div className="relative z-[70] flex h-14 items-center gap-3 bg-slate-900 px-3 text-white">
      <span className="hidden text-sm font-bold sm:block">SecondLife /buyer</span>
      <span className="hidden rounded bg-emerald-700 px-2 py-0.5 text-xs font-semibold sm:block">Prototype</span>
      <div role="group" aria-label="Preview size" className="ml-auto flex rounded-lg bg-slate-800 p-1">
        {opts.map(([k, l]) => <button key={k} aria-pressed={mode === k} onClick={() => setMode(k)} className={cx('min-h-9 rounded-md px-3 text-xs font-semibold sm:text-sm', mode === k ? 'bg-white text-slate-900' : 'text-slate-200 hover:bg-slate-700')}>{l}</button>)}
      </div>
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-800 px-3 text-xs font-semibold hover:bg-slate-700 sm:text-sm"><Icon n="tools" className="size-4" />Demo</button>
      {open && (
        <div className="absolute right-3 top-14 w-72 space-y-3 rounded-xl bg-white p-4 text-sm text-slate-800 shadow-2xl ring-1 ring-slate-300">
          <p className="font-bold">Demo controls</p>
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 rounded text-emerald-700" checked={settings.networkError} onChange={(e) => setSettings({ ...settings, networkError: e.target.checked })} />Simulate loading error on Shop</label>
          <label className="block">Shipping cooldown (seconds)
            <select className="mt-1 block min-h-11 w-full rounded-lg border-slate-300" value={settings.cooldown} onChange={(e) => setSettings({ ...settings, cooldown: +e.target.value })}>{[10, 30, 60, 120].map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </label>
          <Button v="secondary" block onClick={() => { a.reset(); toast('Demo data reset.', 'info'); setOpen(false) }}>Reset demo data</Button>
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [mode, setMode] = useState<'fit' | 'desktop' | 'mobile'>('fit')
  return (
    <StoreProvider>
      <Toolbar mode={mode} setMode={setMode} />
      <Frame mode={mode} />
    </StoreProvider>
  )
}
