import { useState, type ReactNode } from 'react'
import { go, StoreProvider, useRoute, useStore, type DemoMode } from './store'
import { Icon, Link, Toasts } from './ui'
import { Auth, Deactivated } from './screens/Auth'
import { Profile } from './screens/Profile'
import { ProductDetail, Products, Wishlist } from './screens/Catalog'
import { Cart, Checkout, OfferForm, Offers, Pay } from './screens/Buying'
import { Cases, OrderDetail, Orders, Reviews } from './screens/Orders'

const NAV = [
  { to: '/products', label: 'Shop', icon: 'home' }, { to: '/wishlist', label: 'Wishlist', icon: 'heart' }, { to: '/cart', label: 'Cart', icon: 'cart' },
  { to: '/orders', label: 'Orders', icon: 'box' }, { to: '/profile', label: 'Account', icon: 'user' },
]
const DESK_EXTRA = [{ to: '/offers', label: 'Offers' }, { to: '/reviews', label: 'Ratings' }, { to: '/cases', label: 'Cases' }]

function Screen({ route }: { route: string }) {
  const [, a, b, c] = route.split('/')
  if (a === 'product') return <ProductDetail id={b} />
  if (a === 'offer' && b === 'new') return <OfferForm pid={c} />
  if (a === 'order') return <OrderDetail id={b} />
  if (a === 'pay') return <Pay id={b} />
  const m: Record<string, ReactNode> = { products: <Products />, wishlist: <Wishlist />, cart: <Cart />, checkout: <Checkout />, offers: <Offers />, orders: <Orders />, reviews: <Reviews />, cases: <Cases />, profile: <Profile /> }
  return <>{m[a] ?? <Products />}</>
}

function Shell() {
  const s = useStore(); const route = useRoute()
  const path = '/' + route.split('/')[1]
  const cartN = s.cart.filter((l) => l.status === 'ACTIVE').length
  const unread = s.notices.filter((n) => !n.read).length
  if (s.deactivated) return <Deactivated />
  if (!s.user) return <Auth />
  const active = (to: string) => path === to || (to === '/orders' && ['/order', '/pay', '/checkout'].includes(path)) || (to === '/products' && path === '/product') || (to === '/profile' && ['/offers', '/reviews', '/cases', '/offer'].includes(path))
  return (
    <div className="flex min-h-full flex-col">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }} className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
          <Link to="/products" className="flex items-center gap-2 text-lg font-extrabold text-emerald-800"><span className="flex size-9 items-center justify-center rounded-lg bg-emerald-700 text-white"><Icon n="tag" className="size-5" /></span>SecondLife</Link>
          <nav aria-label="Main" className="ml-4 hidden flex-1 items-center gap-1 @3xl:flex">
            {[...NAV.slice(0, 4), ...DESK_EXTRA, NAV[4]].map((n) => (
              <Link key={n.to} to={n.to} aria-label={n.label} className={`relative flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold ${active(n.to) || path === n.to ? 'bg-emerald-50 text-emerald-900' : 'text-slate-700 hover:bg-slate-100'}`}>
                {n.label}{n.to === '/cart' && cartN > 0 && <span className="ml-1.5 rounded-full bg-emerald-700 px-1.5 text-xs text-white">{cartN}</span>}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 @3xl:ml-0">
            <button aria-label={`Notices${unread ? `, ${unread} unread` : ''}`} onClick={() => go('/profile')} className="relative flex size-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"><Icon n="bell" />{unread > 0 && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-red-600 ring-2 ring-white" />}</button>
            <span className="hidden size-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-900 @3xl:flex" title={s.user.name}>{s.user.name[0]}</span>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-24 outline-none @3xl:py-8 @3xl:pb-10"><Screen route={route} /></main>
      <footer className="hidden border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-600 @3xl:block">SecondLife Buyer prototype · Dummy data, simulated payment and internal demo tracking</footer>
      <nav aria-label="Primary" className="sticky bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white @3xl:hidden">
        {NAV.map((n) => (
          <Link key={n.to} to={n.to} aria-label={n.label} className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${active(n.to) ? 'text-emerald-800' : 'text-slate-600'}`}>
            <Icon n={n.icon} className="size-6" />{n.label}
            {n.to === '/cart' && cartN > 0 && <span className="absolute right-[calc(50%-22px)] top-1.5 rounded-full bg-emerald-700 px-1.5 text-[10px] text-white">{cartN}</span>}
            {active(n.to) && <span className="absolute top-0 h-0.5 w-8 bg-emerald-700" />}
          </Link>
        ))}
      </nav>
    </div>
  )
}

function PreviewBar({ vp, setVp }: { vp: string; setVp: (v: string) => void }) {
  const s = useStore()
  const sel = 'min-h-11 rounded-lg px-3 text-sm font-semibold'
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-slate-900 px-3 py-1.5 text-slate-100">
      <span className="text-xs font-medium text-slate-300">Prototype preview</span>
      <div role="group" aria-label="Viewport" className="flex gap-1">
        {[['fit', 'Responsive'], ['1440', 'Desktop 1440'], ['390', 'Mobile 390']].map(([v, l]) => <button key={v} aria-pressed={vp === v} onClick={() => setVp(v)} className={`${sel} ${vp === v ? 'bg-emerald-600 text-white' : 'text-slate-200 hover:bg-slate-800'}`}>{l}</button>)}
      </div>
      <label className="flex items-center gap-2 text-xs text-slate-300">Data state
        <select value={s.demoMode} onChange={(e) => s.setDemoMode(e.target.value as DemoMode)} className="min-h-11 rounded-lg bg-slate-800 px-2 text-sm text-white"><option value="normal">Normal</option><option value="loading">Loading</option><option value="error">Error</option></select></label>
    </div>
  )
}

export default function App() {
  const [vp, setVp] = useState('fit')
  return (
    <StoreProvider>
      <PreviewBar vp={vp} setVp={setVp} />
      <div className={vp === 'fit' ? '' : 'overflow-x-auto py-6'}>
        <div id="shell-scroll" className={vp === 'fit' ? '@container min-h-[calc(100vh-3rem)]' : vp === '390' ? '@container mx-auto h-[min(844px,calc(100dvh-9rem))] w-[390px] overflow-y-auto rounded-[2rem] border-[10px] border-slate-900 bg-slate-50 shadow-2xl' : '@container mx-auto w-[1440px] overflow-hidden rounded-xl border border-slate-300 bg-slate-50 shadow-xl'}>
          <Shell />
        </div>
      </div>
      <Toasts />
    </StoreProvider>
  )
}
