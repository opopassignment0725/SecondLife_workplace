import { useEffect, useRef, useState, type ReactNode } from 'react'

export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ')

const tones: Record<string, string> = {
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  yellow: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  red: 'bg-red-50 text-red-800 ring-red-600/20',
  gray: 'bg-gray-100 text-gray-700 ring-gray-500/20',
  blue: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  purple: 'bg-violet-50 text-violet-800 ring-violet-600/20',
}
const toneOf: Record<string, string> = {
  ACTIVE: 'green', PAID: 'green', COMPLETED: 'green', RESOLVED: 'green', RECEIVED: 'green', EXECUTED: 'green',
  SUSPENDED: 'red', DISABLED: 'red', CANCELLED: 'red', REFUNDED: 'purple',
  PENDING: 'yellow', OPEN: 'yellow', UNPAID: 'yellow', AUTHORISED: 'yellow', SHIPPED: 'blue', IN_REVIEW: 'blue', IN_TRANSIT: 'blue', DELIVERED: 'blue',
  NOT_SHIPPED: 'gray', BUYER: 'gray', SELLER: 'blue', ADMIN: 'purple',
  USER_REPORT: 'gray', PRODUCT_REPORT: 'yellow', ORDER_DISPUTE: 'red',
}
export function Chip({ v, tone }: { v: string; tone?: string }) {
  return <span className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', tones[tone || toneOf[v] || 'gray'])}>{v}</span>
}

export function Card({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-xl bg-white shadow-sm ring-1 ring-gray-200', className)}>
      {title && (
        <header className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function Btn({ variant = 'secondary', className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  const v = {
    primary: 'bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-emerald-700/40',
    secondary: 'bg-white text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:text-gray-400',
    danger: 'bg-red-700 text-white hover:bg-red-800 disabled:bg-red-700/40',
    ghost: 'text-emerald-800 hover:bg-emerald-50 disabled:text-gray-400',
  }[variant]
  return <button type="button" {...p} className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold shadow-xs disabled:cursor-not-allowed', v, className)} />
}

export const inputCls = 'block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-500 focus:ring-2 focus:ring-emerald-700'

export function Field({ label, error, help, children, id }: { label: string; error?: string; help?: string; children: ReactNode; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-900">{label}</label>
      {children}
      {help && !error && <p id={id + '-help'} className="mt-1.5 text-xs text-gray-600">{help}</p>}
      {error && <p id={id + '-err'} role="alert" className="mt-1.5 text-sm font-medium text-red-700">{error}</p>}
    </div>
  )
}

export function Toolbar({ search, onSearch, placeholder, children }: { search: string; onSearch: (s: string) => void; placeholder: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-4">
      <div className="relative w-80">
        <svg aria-hidden className="pointer-events-none absolute left-3 top-2.5 size-4 text-gray-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 3a6 6 0 1 0 3.7 10.7l3.3 3.3 1-1-3.3-3.3A6 6 0 0 0 9 3Zm-4 6a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z" clipRule="evenodd" /></svg>
        <input aria-label={placeholder} value={search} onChange={e => onSearch(e.target.value)} placeholder={placeholder} className={cx(inputCls, 'pl-9')} />
      </div>
      {children}
    </div>
  )
}

export function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <select aria-label={label} value={value} onChange={e => onChange(e.target.value)} className={cx(inputCls, 'w-auto pr-8')}>
      {options.map(o => <option key={o} value={o}>{o === 'ALL' ? `${label}: All` : o}</option>)}
    </select>
  )
}

export interface Col<T> { header: string; render: (r: T) => ReactNode; className?: string }

export function useFakeLoad(dep: unknown, ms = 450) {
  const [loading, setLoading] = useState(true)
  useEffect(() => { setLoading(true); const t = setTimeout(() => setLoading(false), ms); return () => clearTimeout(t) }, [dep])
  return loading
}

export function DataTable<T extends { id: string }>({ rows, cols, onOpen, loading, pageSize = 8, emptyTitle, emptyHint, resetKey }: {
  rows: T[]; cols: Col<T>[]; onOpen?: (r: T) => void; loading?: boolean; pageSize?: number; emptyTitle: string; emptyHint?: string; resetKey?: string
}) {
  const [page, setPage] = useState(1)
  useEffect(() => setPage(1), [resetKey])
  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const cur = Math.min(page, pages)
  const slice = rows.slice((cur - 1) * pageSize, cur * pageSize)
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {cols.map(c => <th key={c.header} scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">{c.header}</th>)}
              {onOpen && <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100" aria-busy={loading}>
            {loading && Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>{Array.from({ length: cols.length + (onOpen ? 1 : 0) }).map((__, j) => <td key={j} className="px-4 py-4"><div className="h-4 animate-pulse rounded bg-gray-200" /></td>)}</tr>
            ))}
            {!loading && slice.map(r => (
              <tr key={r.id} onClick={() => onOpen?.(r)} className={cx('hover:bg-emerald-50/40', onOpen && 'cursor-pointer')}>
                {cols.map(c => <td key={c.header} className={cx('px-4 py-3 align-middle text-gray-700', c.className)}>{c.render(r)}</td>)}
                {onOpen && <td className="px-4 py-3 text-right"><Btn variant="ghost" className="!py-1" onClick={e => { e.stopPropagation(); onOpen(r) }}>Inspect</Btn></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!loading && rows.length === 0 && (
        <div className="px-6 py-14 text-center">
          <div className="mx-auto mb-3 grid size-10 place-items-center rounded-full bg-gray-100 text-gray-500" aria-hidden>
            <svg className="size-5" viewBox="0 0 20 20" fill="currentColor"><path d="M3 4h14v2H3V4Zm0 5h14v2H3V9Zm0 5h8v2H3v-2Z" /></svg>
          </div>
          <p className="text-sm font-semibold text-gray-900">{emptyTitle}</p>
          {emptyHint && <p className="mt-1 text-sm text-gray-600">{emptyHint}</p>}
        </div>
      )}
      <nav aria-label="Pagination" className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-sm text-gray-700">
        <p>{loading ? 'Loading…' : rows.length === 0 ? '0 results' : `Showing ${(cur - 1) * pageSize + 1}–${Math.min(cur * pageSize, rows.length)} of ${rows.length}`}</p>
        <div className="flex items-center gap-2">
          <Btn disabled={cur <= 1} onClick={() => setPage(cur - 1)}>Previous</Btn>
          <span aria-current="page" className="px-2 text-gray-600">Page {cur} of {pages}</span>
          <Btn disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Next</Btn>
        </div>
      </nav>
    </div>
  )
}

function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const el = ref.current
    el?.querySelector<HTMLElement>('[data-autofocus]')?.focus() ?? el?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex="0"]')].filter(x => !(x as HTMLButtonElement).disabled)
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); prev?.focus() }
  }, [open])
  return ref
}

export function Drawer({ open, title, subtitle, onClose, children }: { open: boolean; title: string; subtitle?: ReactNode; onClose: () => void; children: ReactNode }) {
  const ref = useDialog(open, onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-gray-900/40" onClick={onClose} aria-hidden />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="relative flex h-full w-[560px] flex-col bg-white shadow-xl outline-none">
        <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-6 py-4">
          <div><h2 className="text-lg font-semibold text-gray-900">{title}</h2>{subtitle && <div className="mt-1 text-sm text-gray-600">{subtitle}</div>}</div>
          <button data-autofocus aria-label="Close panel" onClick={onClose} className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100">
            <svg className="size-5" viewBox="0 0 20 20" fill="currentColor"><path d="m5.3 4.3 4.7 4.7 4.7-4.7 1 1L11 10l4.7 4.7-1 1L10 11l-4.7 4.7-1-1L9 10 4.3 5.3l1-1Z" /></svg>
          </button>
        </header>
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

export function Modal({ open, title, children, onClose, footer }: { open: boolean; title: string; children: ReactNode; onClose: () => void; footer: ReactNode }) {
  const ref = useDialog(open, onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-6">
      <div className="absolute inset-0 bg-gray-900/50" onClick={onClose} aria-hidden />
      <div ref={ref} tabIndex={-1} role="alertdialog" aria-modal="true" aria-label={title} className="relative w-[480px] rounded-xl bg-white p-6 shadow-xl outline-none">
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        <div className="mt-3 space-y-3 text-sm text-gray-700">{children}</div>
        <div className="mt-6 flex justify-end gap-3">{footer}</div>
      </div>
    </div>
  )
}

export function Confirm({ open, title, body, confirmLabel, danger, onConfirm, onCancel }: { open: boolean; title: string; body: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal open={open} title={title} onClose={onCancel} footer={<><Btn data-autofocus onClick={onCancel}>Cancel</Btn><Btn variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Btn></>}>
      {body}
    </Modal>
  )
}

export function Notice({ tone = 'blue', title, children }: { tone?: 'blue' | 'yellow' | 'red' | 'green'; title?: string; children: ReactNode }) {
  const c = { blue: 'bg-sky-50 text-sky-900 ring-sky-200', yellow: 'bg-amber-50 text-amber-900 ring-amber-200', red: 'bg-red-50 text-red-900 ring-red-200', green: 'bg-emerald-50 text-emerald-900 ring-emerald-200' }[tone]
  return <div role={tone === 'red' ? 'alert' : undefined} className={cx('rounded-lg p-3 text-sm ring-1 ring-inset', c)}>{title && <p className="font-semibold">{title}</p>}<div className={title ? 'mt-0.5' : ''}>{children}</div></div>
}

export function DL({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-3 gap-x-4 gap-y-3 text-sm">
      {items.map(([k, v]) => (<div key={k} className="contents"><dt className="text-gray-600">{k}</dt><dd className="col-span-2 font-medium text-gray-900">{v}</dd></div>))}
    </dl>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <div><h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-gray-600">{title}</h3>{children}</div>
}

export function PageHeader({ title, desc, actions }: { title: string; desc: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between">
      <div><h1 className="text-2xl font-bold tracking-tight text-gray-900">{title}</h1><p className="mt-1 text-sm text-gray-600">{desc}</p></div>
      {actions}
    </div>
  )
}
