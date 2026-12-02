import { createContext, useContext, useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import type { Product, OfferStatus, OrderStatus, Tracking, CaseStatus } from '../lib/data'

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
export const rm = (n: number) => 'RM ' + n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const OverlayCtx = createContext<HTMLElement | null>(null)

const P: Record<string, string> = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  search: 'M5 11a6 6 0 1012 0a6 6 0 10-12 0|M16 16l4 4',
  heart: 'M4.3 6.3a4.5 4.5 0 016.4 0L12 7.6l1.3-1.3a4.5 4.5 0 116.4 6.4L12 20.4 4.3 12.7a4.5 4.5 0 010-6.4z',
  cart: 'M3 4h2l2.4 10.2a1 1 0 001 .8h8.4a1 1 0 001-.8L19.5 8H6|M9 19.5h.01|M17 19.5h.01',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4z|M4 8l8 4 8-4|M12 12v8',
  user: 'M8 8a4 4 0 108 0a4 4 0 10-8 0|M5 20a7 7 0 0114 0',
  check: 'M5 12l5 5 9-10',
  x: 'M6 6l12 12M18 6L6 18',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z',
  bell: 'M6 16V11a6 6 0 1112 0v5l1.5 2h-15z|M10 20a2 2 0 004 0',
  info: 'M3 12a9 9 0 1018 0a9 9 0 10-18 0|M12 11v5|M12 8h.01',
  alert: 'M12 4l9 16H3z|M12 10v4|M12 17h.01',
  tag: 'M3 12V4h8l10 10-8 8z|M7.5 7.5h.01',
  img: 'M4 5h16v14H4z|M4 16l5-5 4 4 3-3 4 4|M9 9h.01',
  truck: 'M3 6h11v10H3z|M14 9h4l3 3v4h-7|M7 18a1.5 1.5 0 103 0a1.5 1.5 0 10-3 0|M16 18a1.5 1.5 0 103 0a1.5 1.5 0 10-3 0',
  flag: 'M5 21V4|M5 5h12l-2 4 2 4H5',
  clock: 'M3 12a9 9 0 1018 0a9 9 0 10-18 0|M12 7v5l3 2',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z|M9 12l2 2 4-4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  pin: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z|M10 10a2 2 0 104 0a2 2 0 10-4 0',
  tools: 'M4 6h16|M4 12h16|M4 18h16',
  logout: 'M10 5H5v14h5|M14 8l4 4-4 4|M18 12H9',
}
export function Icon({ n, className = 'size-5', fill }: { n: string; className?: string; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={cx('shrink-0', className)} aria-hidden="true">
      {P[n].split('|').map((d, i) => <path key={i} d={d} />)}
    </svg>
  )
}

const BTN = {
  primary: 'bg-emerald-700 text-white hover:bg-emerald-800',
  secondary: 'bg-white text-slate-800 ring-1 ring-inset ring-slate-300 hover:bg-slate-50',
  danger: 'bg-red-700 text-white hover:bg-red-800',
  ghost: 'text-emerald-800 hover:bg-emerald-50',
}
export const btnCls = (v: keyof typeof BTN = 'primary', block?: boolean, extra?: string) =>
  cx('inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-60', BTN[v], block && 'w-full', extra)
export function Button({ v = 'primary', block, className, type = 'button', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { v?: keyof typeof BTN; block?: boolean }) {
  return <button type={type} className={btnCls(v, block, className)} {...p} />
}
export function Link({ to, children, className, ...p }: { to: string; children: ReactNode; className?: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  return <a href={'#/' + to} className={className} {...p}>{children}</a>
}
export const LinkButton = ({ to, v = 'primary', block, children, className }: { to: string; v?: keyof typeof BTN; block?: boolean; children: ReactNode; className?: string }) =>
  <a href={'#/' + to} className={btnCls(v, block, className)}>{children}</a>

const TONES = {
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25',
  amber: 'bg-amber-50 text-amber-900 ring-amber-600/30',
  red: 'bg-red-50 text-red-800 ring-red-600/25',
  gray: 'bg-slate-100 text-slate-700 ring-slate-500/25',
  blue: 'bg-sky-50 text-sky-800 ring-sky-600/25',
}
export type Tone = keyof typeof TONES
export const Chip = ({ tone = 'gray', children, className }: { tone?: Tone; children: ReactNode; className?: string }) =>
  <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', TONES[tone], className)}>{children}</span>

export const offerChip = (s: OfferStatus) => {
  const m: Record<OfferStatus, [Tone, string]> = { PENDING: ['amber', 'Waiting for seller'], ACCEPTED: ['green', 'Accepted'], DECLINED: ['red', 'Declined'], WITHDRAWN: ['gray', 'Withdrawn'], EXPIRED: ['red', 'Offer expired'] }
  return <Chip tone={m[s][0]}>{m[s][1]}</Chip>
}
export const orderChip = (s: OrderStatus) => {
  const m: Record<OrderStatus, [Tone, string]> = { AWAITING_PAYMENT: ['amber', 'Awaiting payment'], PAID: ['blue', 'Paid'], COMPLETED: ['green', 'Completed'], CANCELLED: ['gray', 'Cancelled'], EXPIRED: ['red', 'Expired'] }
  return <Chip tone={m[s][0]}>{m[s][1]}</Chip>
}
export const TRACK_LABEL: Record<Tracking, string> = { PENDING: 'Pending', SHIPPED: 'Shipped', IN_TRANSIT: 'In transit', DELIVERED: 'Delivered' }
export const trackChip = (t: Tracking) => <Chip tone={t === 'DELIVERED' ? 'green' : t === 'PENDING' ? 'gray' : 'blue'}>{TRACK_LABEL[t]}</Chip>
export const caseChip = (s: CaseStatus) => {
  const m: Record<CaseStatus, [Tone, string]> = { OPEN: ['amber', 'Open'], IN_REVIEW: ['blue', 'In review'], RESOLVED: ['green', 'Resolved'], WITHDRAWN: ['gray', 'Withdrawn'] }
  return <Chip tone={m[s][0]}>{m[s][1]}</Chip>
}

export const Card = ({ children, className }: { children: ReactNode; className?: string }) =>
  <div className={cx('rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 @md:p-5', className)}>{children}</div>

export function Banner({ tone = 'info', title, children, action }: { tone?: 'info' | 'success' | 'warn' | 'error'; title?: string; children?: ReactNode; action?: ReactNode }) {
  const m = { info: ['bg-sky-50 text-sky-950 ring-sky-300', 'info'], success: ['bg-emerald-50 text-emerald-950 ring-emerald-300', 'check'], warn: ['bg-amber-50 text-amber-950 ring-amber-300', 'alert'], error: ['bg-red-50 text-red-950 ring-red-300', 'alert'] }[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('flex gap-3 rounded-lg p-3 text-sm ring-1 ring-inset', m[0])}>
      <Icon n={m[1]} className="mt-0.5 size-5" />
      <div className="min-w-0 flex-1">{title && <p className="font-semibold">{title}</p>}{children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}{action && <div className="mt-2">{action}</div>}</div>
    </div>
  )
}

function Wrap({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-900">{label}</label>
      {children}
      {hint && !error && <p id={id + '-d'} className="mt-1.5 text-sm text-slate-600">{hint}</p>}
      {error && <p id={id + '-d'} className="mt-1.5 flex items-center gap-1 text-sm font-medium text-red-700"><Icon n="alert" className="size-4" />{error}</p>}
    </div>
  )
}
const field = (err?: string) => cx('block min-h-11 w-full rounded-lg border-0 bg-white px-3 py-2 text-base text-slate-900 shadow-sm ring-1 ring-inset placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-700 @md:text-sm', err ? 'ring-red-600' : 'ring-slate-300')
type FP = { label: string; hint?: string; error?: string }
export function TextField({ label, hint, error, className, ...p }: FP & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return <Wrap id={id} {...{ label, hint, error }}><input id={id} aria-invalid={!!error} aria-describedby={hint || error ? id + '-d' : undefined} className={cx(field(error), className)} {...p} /></Wrap>
}
export function SelectField({ label, hint, error, children, ...p }: FP & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return <Wrap id={id} {...{ label, hint, error }}><select id={id} aria-invalid={!!error} aria-describedby={hint || error ? id + '-d' : undefined} className={field(error)} {...p}>{children}</select></Wrap>
}
export function AreaField({ label, hint, error, ...p }: FP & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return <Wrap id={id} {...{ label, hint, error }}><textarea id={id} rows={3} aria-invalid={!!error} aria-describedby={hint || error ? id + '-d' : undefined} className={field(error)} {...p} /></Wrap>
}

export function Dialog({ open, title, onClose, children, actions }: { open: boolean; title: string; onClose: () => void; children: ReactNode; actions: ReactNode }) {
  const root = useContext(OverlayCtx)
  const ref = useRef<HTMLDivElement>(null)
  const tid = useId()
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const f = () => ref.current?.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href]')
    ;(ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? f()?.[0])?.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
      if (e.key === 'Tab') {
        const l = f(); if (!l?.length) return
        const first = l[0], last = l[l.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', k)
    return () => { document.removeEventListener('keydown', k); prev?.focus() }
  }, [open])
  if (!open || !root) return null
  return createPortal(
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-end justify-center bg-slate-900/55 @md:items-center @md:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={tid} className="max-h-full w-full overflow-auto rounded-t-2xl bg-white p-5 shadow-xl @md:max-w-md @md:rounded-2xl">
        <h2 id={tid} className="text-lg font-bold text-slate-900">{title}</h2>
        <div className="mt-3 space-y-3 text-sm text-slate-700">{children}</div>
        <div className="mt-5 flex flex-col-reverse gap-2 @md:flex-row @md:justify-end">{actions}</div>
      </div>
    </div>, root)
}

export function Toasts({ items }: { items: { id: number; msg: string; tone: string }[] }) {
  const root = useContext(OverlayCtx)
  if (!root) return null
  return createPortal(
    <div className="pointer-events-none absolute inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={cx('pointer-events-auto flex max-w-md items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg', t.tone === 'error' ? 'bg-red-700' : t.tone === 'info' ? 'bg-slate-800' : 'bg-emerald-800')}>
          <Icon n={t.tone === 'error' ? 'alert' : 'check'} className="size-5" />{t.msg}
        </div>
      ))}
    </div>, root)
}

export function Stars({ value, className = 'size-4' }: { value: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Icon key={i} n="star" fill={i <= Math.round(value)} className={cx(className, i > Math.round(value) && 'text-slate-300')} />)}
    </span>
  )
}
export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => onChange(i)} className={cx('grid size-11 place-items-center rounded-lg hover:bg-amber-50', i <= value ? 'text-amber-500' : 'text-slate-400')}>
          <Icon n="star" fill={i <= value} className="size-7" />
        </button>
      ))}
    </div>
  )
}

export function ProductImage({ p, className }: { p: Pick<Product, 'hue' | 'title'>; className?: string }) {
  return (
    <div role="img" aria-label={`Photo placeholder for ${p.title}`} className={cx('relative grid aspect-square place-items-center overflow-hidden', className)} style={{ background: `linear-gradient(135deg, hsl(${p.hue} 60% 94%), hsl(${p.hue} 50% 80%))`, color: `hsl(${p.hue} 45% 28%)` }}>
      <div className="flex flex-col items-center gap-1 opacity-80"><Icon n="img" className="size-1/3 max-h-12 min-h-5 min-w-5" /><span className="hidden text-[10px] font-semibold uppercase tracking-wide @xs:block">Photo</span></div>
    </div>
  )
}

export function Spinner({ className = 'size-5' }: { className?: string }) {
  return <svg className={cx('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity=".25" /><path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
}
export const Skeleton = ({ className }: { className?: string }) => <div className={cx('animate-pulse rounded-lg bg-slate-200', className)} />

export function EmptyState({ icon, title, body, action }: { icon: string; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Icon n={icon} className="size-7" /></div>
      <h2 className="mt-4 text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-slate-600">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
export function ErrorState({ title = 'Something went wrong', body = 'We could not load this page. Check your connection and try again.', onRetry }: { title?: string; body?: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 px-6 py-12 text-center">
      <div className="grid size-14 place-items-center rounded-full bg-white text-red-700 ring-1 ring-red-200"><Icon n="alert" className="size-7" /></div>
      <h2 className="mt-4 text-base font-semibold text-red-950">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-red-900">{body}</p>
      <Button className="mt-5" onClick={onRetry}>Try again</Button>
    </div>
  )
}

export function PageHeader({ title, sub, back, actions }: { title: string; sub?: string; back?: { to: string; label: string }; actions?: ReactNode }) {
  return (
    <div className="mb-5">
      {back && <a href={'#/' + back.to} className="-ml-2 mb-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"><Icon n="left" className="size-4" />{back.label}</a>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {title && <div><h1 className="text-2xl font-bold tracking-tight text-slate-900 @3xl:text-3xl">{title}</h1>{sub && <p className="mt-1 text-sm text-slate-600">{sub}</p>}</div>}
        {actions}
      </div>
    </div>
  )
}

export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={cx('inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold', value === t.id ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-700 hover:text-slate-900')}>
          {t.label}{t.count != null && <span className={cx('rounded-full px-2 py-0.5 text-xs', value === t.id ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-300/70 text-slate-800')}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}
export const Help = ({ children }: { children: ReactNode }) => (
  <details className="group rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-inset ring-slate-200">
    <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 font-semibold text-slate-800"><Icon n="info" className="size-4 text-emerald-700" />How does this work?</summary>
    <div className="pb-1 pt-1">{children}</div>
  </details>
)
