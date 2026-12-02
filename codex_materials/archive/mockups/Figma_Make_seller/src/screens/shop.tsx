import { useEffect, useState } from 'react'
import { Banner, Button, Card, Chip, Dialog, EmptyState, ErrorState, Help, Icon, LinkButton, PageHeader, ProductImage, Skeleton, Stars, TextField, AreaField, SelectField, cx, offerChip, rm } from '../components/ui'
import { CATEGORIES, CONDITIONS, SELLER_REVIEWS, sellerOf, type Product } from '../lib/data'
import { fmtDate, fmtDur, offerStatus, useApp } from '../lib/store'

function WishButton({ id, className }: { id: string; className?: string }) {
  const { s, a, toast } = useApp()
  const on = s.wishlist.some((w) => w.productId === id)
  return (
    <button aria-pressed={on} aria-label={on ? 'Remove from wishlist' : 'Add to wishlist'} onClick={() => { a.toggleWish(id); toast(on ? 'Removed from wishlist' : 'Saved to wishlist', 'info') }}
      className={cx('grid size-11 place-items-center rounded-full bg-white/95 shadow ring-1 ring-slate-200 hover:bg-white', on ? 'text-red-600' : 'text-slate-600', className)}>
      <Icon n="heart" fill={on} />
    </button>
  )
}

export function ProductCard({ p }: { p: Product }) {
  const sel = sellerOf(p.sellerId)
  return (
    <div className="group relative overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
      <a href={'#/product/' + p.id} className="block rounded-xl">
        <div className="relative"><ProductImage p={p} className={p.stock === 0 ? 'opacity-60 grayscale' : ''} />
          {p.stock === 0 && <span className="absolute left-2 top-2"><Chip tone="red" className="bg-white">Out of stock</Chip></span>}
        </div>
        <div className="space-y-1.5 p-3">
          <p className="line-clamp-2 min-h-10 text-sm font-semibold text-slate-900">{p.title}</p>
          <p className="text-lg font-bold text-emerald-800">{rm(p.price)}</p>
          <div className="flex flex-wrap items-center gap-1.5"><Chip tone="green">{p.condition}</Chip><Chip>{p.category}</Chip></div>
          <p className="flex items-center gap-1 pt-1 text-xs text-slate-600"><Icon n="star" fill className="size-3.5 text-amber-500" />{sel.rating} · <span className="truncate">{sel.name}</span></p>
        </div>
      </a>
      <WishButton id={p.id} className="absolute right-2 top-2" />
    </div>
  )
}

export function Products() {
  const { s, settings } = useApp()
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [cond, setCond] = useState(''), [min, setMin] = useState(''), [max, setMax] = useState(''), [sort, setSort] = useState('new')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [tries, setTries] = useState(0)
  useEffect(() => { setLoading(true); const t = setTimeout(() => setLoading(false), 700); return () => clearTimeout(t) }, [tries])
  const lo = min === '' ? 0 : +min, hi = max === '' ? Infinity : +max
  const rangeErr = min !== '' && max !== '' && lo > hi ? 'Minimum price must be lower than maximum.' : (min !== '' && lo < 0) || (max !== '' && hi < 0) ? 'Prices cannot be negative.' : ''
  let list = s.products.filter((p) => (!q || (p.title + p.category).toLowerCase().includes(q.toLowerCase())) && (!cat || p.category === cat) && (!cond || p.condition === cond) && (rangeErr || (p.price >= lo && p.price <= hi)))
  if (sort === 'low') list = [...list].sort((x, y) => x.price - y.price)
  if (sort === 'high') list = [...list].sort((x, y) => y.price - x.price)
  const active = !!(q || cat || cond || min || max)
  const clear = () => { setQ(''); setCat(''); setCond(''); setMin(''); setMax('') }
  const filters = (
    <div className="space-y-4">
      <SelectField label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</SelectField>
      <SelectField label="Condition" value={cond} onChange={(e) => setCond(e.target.value)}><option value="">Any condition</option>{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</SelectField>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-900">Price (RM)</legend>
        <div className="grid grid-cols-2 gap-2">
          <input aria-label="Minimum price" inputMode="numeric" type="number" min={0} placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} className="min-h-11 rounded-lg border-0 px-3 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-emerald-700" />
          <input aria-label="Maximum price" inputMode="numeric" type="number" min={0} placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} className="min-h-11 rounded-lg border-0 px-3 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-emerald-700" />
        </div>
        {rangeErr && <p className="mt-1.5 text-sm font-medium text-red-700">{rangeErr}</p>}
      </fieldset>
      {active && <Button v="secondary" block onClick={clear}>Clear all filters</Button>}
    </div>
  )
  return (
    <div>
      <PageHeader title="Find your next preloved treasure" sub="Verified Malaysian sellers. Prices in Ringgit." />
      <div className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <Icon n="search" className="pointer-events-none absolute left-3 top-3 size-5 text-slate-500" />
          <input type="search" aria-label="Search products" placeholder="Search phones, baju kurung, air fryer" value={q} onChange={(e) => setQ(e.target.value)} className="min-h-11 w-full rounded-lg border-0 bg-white py-2 pl-10 pr-3 text-base shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-700 @md:text-sm" />
        </div>
        <Button v="secondary" className="@5xl:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>Filters{active && <span className="size-2 rounded-full bg-emerald-600" />}</Button>
      </div>
      {open && <Card className="mb-4 @5xl:hidden">{filters}</Card>}
      <div className="grid gap-6 @5xl:grid-cols-[260px_1fr]">
        <aside className="hidden @5xl:block"><Card><h2 className="mb-3 font-semibold">Filters</h2>{filters}</Card></aside>
        <section aria-label="Products">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm text-slate-700" aria-live="polite">{loading || settings.networkError ? 'Loading products' : `${list.length} item${list.length === 1 ? '' : 's'}`}</p>
            <label className="flex items-center gap-2 text-sm text-slate-700">Sort
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="min-h-11 rounded-lg border-0 py-2 pl-3 pr-8 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-emerald-700"><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>
            </label>
          </div>
          {settings.networkError ? <ErrorState onRetry={() => setTries(tries + 1)} body="We could not load products. Check your connection and try again. (Turn this off under Demo controls.)" /> :
            loading ? <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-3 @5xl:grid-cols-4 @5xl:gap-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="rounded-xl bg-white p-3 ring-1 ring-slate-200"><Skeleton className="aspect-square" /><Skeleton className="mt-3 h-4" /><Skeleton className="mt-2 h-5 w-1/2" /></div>)}</div> :
              list.length === 0 ? <EmptyState icon="search" title="No items match your search" body="Try a different keyword or widen your price range." action={<Button onClick={clear}>Clear filters</Button>} /> :
                <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-3 @5xl:grid-cols-4 @5xl:gap-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
        </section>
      </div>
    </div>
  )
}

export function ProductDetail({ id }: { id: string }) {
  const { s, a, toast, nav, now } = useApp()
  const p = s.products.find((x) => x.id === id)
  if (!p) return <EmptyState icon="search" title="Item not found" body="This listing is no longer available." action={<LinkButton to="products">Back to shop</LinkButton>} />
  const sel = sellerOf(p.sellerId)
  const offers = s.offers.filter((o) => o.productId === p.id)
  const inCart = s.cart.find((l) => l.productId === p.id && l.status === 'ACTIVE')
  return (
    <div>
      <PageHeader title="" back={{ to: 'products', label: 'All items' }} />
      <div className="grid gap-6 @3xl:grid-cols-2 @5xl:gap-10">
        <div>
          <ProductImage p={p} className={cx('rounded-2xl', p.stock === 0 && 'opacity-60 grayscale')} />
          <div className="mt-3 grid grid-cols-4 gap-2">{[0, 1, 2, 3].map((i) => <ProductImage key={i} p={{ ...p, hue: p.hue + i * 12 }} className="rounded-lg" />)}</div>
        </div>
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex flex-wrap gap-1.5"><Chip tone="green">{p.condition}</Chip><Chip>{p.category}</Chip>{p.stock === 0 ? <Chip tone="red">Out of stock</Chip> : <Chip tone={p.stock <= 1 ? 'amber' : 'blue'}>{p.stock === 1 ? 'Only 1 left' : `${p.stock} available`}</Chip>}</div>
            <h1 className="text-2xl font-bold text-slate-900 @3xl:text-3xl">{p.title}</h1>
            <p className="mt-2 text-3xl font-extrabold text-emerald-800">{rm(p.price)}</p>
            <p className="mt-1 text-sm text-slate-600">Delivery from RM 8.00 within Malaysia. Seller accepts offers from {rm(Math.ceil(p.price * p.minOfferPct / 100))}.</p>
          </div>
          <p className="text-slate-700">{p.desc}</p>
          {p.stock === 0 && <Banner tone="warn" title="Out of stock">This item sold out. Save it to your wishlist and check back later.</Banner>}
          <div className="flex flex-col gap-2 @md:flex-row">
            <Button block disabled={p.stock === 0} onClick={() => { a.addToCart(p.id); toast(inCart ? 'Quantity updated in cart' : 'Added to cart') }}><Icon n="cart" />{p.stock === 0 ? 'Out of stock' : 'Add to cart'}</Button>
            <Button v="secondary" block disabled={p.stock === 0} onClick={() => nav('offer/' + p.id)}><Icon n="tag" />Make an offer</Button>
            <Button v="secondary" aria-label="Wishlist" onClick={() => { a.toggleWish(p.id) }} className="@md:w-auto"><Icon n="heart" fill={s.wishlist.some((w) => w.productId === p.id)} className="size-5 text-red-600" />{s.wishlist.some((w) => w.productId === p.id) ? 'Saved' : 'Save'}</Button>
          </div>
          {offers.length > 0 && (
            <Card><h2 className="mb-2 text-sm font-semibold">Your offers on this item</h2>
              {offers.map((o) => <div key={o.id} className="flex items-center justify-between gap-2 py-1 text-sm"><span>{rm(o.proposed)}</span>{offerChip(offerStatus(o, now))}</div>)}
              <a href="#/offers" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-emerald-800 underline">Manage offers</a>
            </Card>)}
          <Card>
            <div className="flex items-start gap-3">
              <div className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-800">{sel.name[0]}</div>
              <div className="min-w-0"><h2 className="font-semibold text-slate-900">{sel.name}</h2><p className="flex items-center gap-1 text-sm text-slate-600"><Icon n="pin" className="size-4" />{sel.city}</p></div>
              <Chip tone="green" className="ml-auto"><Icon n="shield" className="size-3.5" />Trusted seller</Chip>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[[<span className="inline-flex items-center gap-1">{sel.rating}<Icon n="star" fill className="size-4 text-amber-500" /></span>, `${sel.reviews} reviews`], [sel.sales, 'Items sold'], [sel.response + '%', 'Replies in a day']].map(([v, l], i) => <div key={i} className="rounded-lg bg-slate-50 p-2"><dt className="sr-only">{l}</dt><dd className="font-bold text-slate-900">{v}</dd><p className="text-xs text-slate-600">{l}</p></div>)}
            </dl>
            <p className="mt-3 text-xs text-slate-600">Member since {sel.joined}</p>
            <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
              {SELLER_REVIEWS.map((r) => <li key={r.who} className="py-2.5 text-sm"><div className="flex items-center justify-between"><span className="font-medium">{r.who}</span><Stars value={r.rating} /></div><p className="text-slate-600">{r.text}</p></li>)}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}

export function Wishlist() {
  const { s, a, toast } = useApp()
  const [edit, setEdit] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [rem, setRem] = useState<string | null>(null)
  const items = s.wishlist.map((w) => ({ w, p: s.products.find((p) => p.id === w.productId)! }))
  return (
    <div>
      <PageHeader title="Wishlist" sub={`${items.length} saved item${items.length === 1 ? '' : 's'}`} />
      {items.length === 0 ? <EmptyState icon="heart" title="Your wishlist is empty" body="Tap the heart on any item to save it here with a private note." action={<LinkButton to="products">Browse items</LinkButton>} /> :
        <ul className="grid gap-4 @3xl:grid-cols-2">
          {items.map(({ w, p }) => (
            <li key={p.id}><Card className="flex gap-4">
              <a href={'#/product/' + p.id} className="w-24 shrink-0 @md:w-32"><ProductImage p={p} className="rounded-lg" /></a>
              <div className="min-w-0 flex-1 space-y-2">
                <a href={'#/product/' + p.id} className="line-clamp-2 font-semibold text-slate-900 hover:underline">{p.title}</a>
                <div className="flex flex-wrap items-center gap-2"><span className="font-bold text-emerald-800">{rm(p.price)}</span>{p.stock === 0 && <Chip tone="red">Out of stock</Chip>}</div>
                {edit === p.id ? (
                  <form onSubmit={(e) => { e.preventDefault(); a.setNote(p.id, draft.trim()); setEdit(null); toast('Note saved') }} className="space-y-2">
                    <AreaField label="Private note" maxLength={120} value={draft} onChange={(e) => setDraft(e.target.value)} hint={`${draft.length}/120. Only you can see this.`} data-autofocus />
                    <div className="flex gap-2"><Button type="submit">Save note</Button><Button v="secondary" onClick={() => setEdit(null)}>Cancel</Button></div>
                  </form>
                ) : (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-inset ring-amber-200">{w.note || <span className="text-slate-600">No note yet</span>}</p>
                )}
                {edit !== p.id && (
                  <div className="flex flex-wrap gap-2">
                    <Button v="secondary" onClick={() => { setEdit(p.id); setDraft(w.note) }}>{w.note ? 'Edit note' : 'Add note'}</Button>
                    <Button disabled={p.stock === 0} onClick={() => { a.addToCart(p.id); toast('Added to cart') }}>Add to cart</Button>
                    <Button v="ghost" onClick={() => setRem(p.id)}>Remove</Button>
                  </div>)}
              </div>
            </Card></li>
          ))}
        </ul>}
      <Dialog open={!!rem} title="Remove from wishlist?" onClose={() => setRem(null)} actions={<><Button v="secondary" onClick={() => setRem(null)}>Keep it</Button><Button v="danger" onClick={() => { a.toggleWish(rem!); setRem(null); toast('Removed from wishlist', 'info') }}>Remove</Button></>}>
        <p>Your note on this item will be deleted too.</p>
      </Dialog>
    </div>
  )
}

export function OfferForm({ id }: { id: string }) {
  const { s, a, toast, nav } = useApp()
  const p = s.products.find((x) => x.id === id)
  const [amt, setAmt] = useState(''), [msg, setMsg] = useState(''), [touched, setTouched] = useState(false), [cancel, setCancel] = useState(false)
  if (!p) return <EmptyState icon="tag" title="Item not found" body="This listing is no longer available." action={<LinkButton to="products">Back to shop</LinkButton>} />
  const minAmt = Math.ceil((p.price * p.minOfferPct) / 100)
  const n = +amt
  const err = !amt ? 'Enter the amount you want to offer.' : isNaN(n) || n <= 0 ? 'Enter a valid amount in RM.' : n < minAmt ? `Too low. This seller does not accept offers below ${rm(minAmt)}.` : n >= p.price ? `Your offer is not below the listed price of ${rm(p.price)}. Add it to your cart instead.` : ''
  const dirty = !!(amt || msg)
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Make an offer" back={{ to: 'product/' + p.id, label: p.title }} />
      <Card className="space-y-5">
        <div className="flex gap-3"><div className="w-20"><ProductImage p={p} className="rounded-lg" /></div><div><p className="font-semibold">{p.title}</p><p className="text-emerald-800 font-bold">{rm(p.price)}</p><p className="text-sm text-slate-600">{sellerOf(p.sellerId).name}</p></div></div>
        {p.stock === 0 && <Banner tone="warn" title="Out of stock">You can still make an offer, but the seller has nothing to sell right now.</Banner>}
        <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); setTouched(true); if (err) return; a.makeOffer(p.id, n, msg); toast('Offer sent to the seller'); nav('offers') }}>
          <TextField label="Your offer (RM)" inputMode="decimal" type="number" step="1" min="0" value={amt} onChange={(e) => setAmt(e.target.value)} onBlur={() => setTouched(true)} error={touched ? err : ''} hint={`Minimum accepted: ${rm(minAmt)}`} placeholder={String(minAmt)} />
          <AreaField label="Message to seller (optional)" maxLength={200} value={msg} onChange={(e) => setMsg(e.target.value)} hint="Be polite and specific, for example when you can collect." />
          <Help><p>The seller has 24 hours to reply. If they accept, you get a price you can add to your cart until the offer expires. An accepted offer does not hold the item, so it can still sell to someone else.</p></Help>
          <div className="flex flex-col-reverse gap-2 @md:flex-row @md:justify-end">
            <Button v="secondary" onClick={() => (dirty ? setCancel(true) : nav('product/' + p.id))}>Cancel</Button>
            <Button type="submit">Send offer</Button>
          </div>
        </form>
      </Card>
      <Dialog open={cancel} title="Discard this offer?" onClose={() => setCancel(false)} actions={<><Button v="secondary" onClick={() => setCancel(false)}>Keep editing</Button><Button v="danger" onClick={() => nav('product/' + p.id)}>Discard</Button></>}><p>What you entered will not be saved.</p></Dialog>
    </div>
  )
}

export function Offers() {
  const { s, a, now, toast, nav } = useApp()
  const [wd, setWd] = useState<string | null>(null)
  return (
    <div>
      <PageHeader title="My offers" sub="Track offers you sent to sellers." back={{ to: 'products', label: 'Shop' }} />
      <div className="mb-4"><Banner tone="info" title="Accepted offers do not hold the item">Add it to your cart before the offer expires. If someone else buys the item first, it becomes out of stock.</Banner></div>
      {s.offers.length === 0 ? <EmptyState icon="tag" title="No offers yet" body="Found something you like? Offer a price and the seller can accept it." action={<LinkButton to="products">Browse items</LinkButton>} /> :
        <ul className="space-y-3">
          {s.offers.map((o) => {
            const p = s.products.find((x) => x.id === o.productId)!
            const st = offerStatus(o, now)
            const live = st === 'PENDING' || st === 'ACCEPTED'
            const price = o.accepted ?? o.proposed
            return (
              <li key={o.id}><Card className="flex flex-col gap-4 @3xl:flex-row">
                <div className="flex flex-1 gap-3">
                  <div className="w-20 shrink-0"><ProductImage p={p} className="rounded-lg" /></div>
                  <div className="min-w-0 space-y-1">
                    <a href={'#/product/' + p.id} className="font-semibold hover:underline">{p.title}</a>
                    <div className="flex flex-wrap items-center gap-2">{offerChip(st)}{p.stock === 0 && <Chip tone="red">Out of stock</Chip>}</div>
                    <p className="text-sm text-slate-700">Your offer: <b>{rm(o.proposed)}</b> · Listed: {rm(p.price)}</p>
                    {st === 'ACCEPTED' && <p className="text-sm font-semibold text-emerald-800">Accepted price: {rm(price)}{o.accepted !== o.proposed && ' (seller counter)'}</p>}
                    <p className={cx('flex items-center gap-1 text-sm', st === 'EXPIRED' ? 'font-medium text-red-700' : 'text-slate-600')}><Icon n="clock" className="size-4" />{st === 'EXPIRED' ? `Offer expired ${fmtDate(o.expiresAt)}` : live ? `Expires ${fmtDate(o.expiresAt)} (${fmtDur(o.expiresAt - now)} left)` : `Closed`}</p>
                    {st === 'EXPIRED' && <p className="text-sm text-slate-600">You can send a new offer or buy at the listed price.</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-start gap-2 @3xl:w-56 @3xl:flex-col">
                  {st === 'ACCEPTED' && <Button block disabled={p.stock === 0} onClick={() => { a.addToCart(p.id, 1, o); toast(`Added to cart at ${rm(price)}`); nav('cart') }}>{p.stock === 0 ? 'Out of stock' : `Add to cart at ${rm(price)}`}</Button>}
                  {st === 'EXPIRED' && <LinkButton to={'offer/' + p.id} v="secondary" block>Offer again</LinkButton>}
                  {live && <Button v="secondary" block onClick={() => setWd(o.id)}>Withdraw offer</Button>}
                  {st === 'PENDING' && (
                    <details className="w-full rounded-lg bg-slate-50 p-2 text-xs text-slate-700 ring-1 ring-slate-200"><summary className="min-h-9 cursor-pointer font-semibold leading-9">Prototype: simulate seller reply</summary>
                      <div className="mt-1 flex flex-wrap gap-1">{(['accept', 'counter', 'decline'] as const).map((h) => <Button key={h} v="secondary" className="!min-h-11 flex-1 capitalize" onClick={() => a.respondOffer(o.id, h)}>{h}</Button>)}</div></details>)}
                </div>
              </Card></li>)
          })}
        </ul>}
      <Dialog open={!!wd} title="Withdraw this offer?" onClose={() => setWd(null)} actions={<><Button v="secondary" onClick={() => setWd(null)}>Keep offer</Button><Button v="danger" onClick={() => { a.withdrawOffer(wd!); setWd(null); toast('Offer withdrawn', 'info') }}>Withdraw</Button></>}>
        <p>The seller will be told you are no longer interested. Any cart item using this offer price will need to switch to the listed price.</p>
      </Dialog>
    </div>
  )
}
