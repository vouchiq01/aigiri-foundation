'use client'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { ApiError, api } from '@/lib/client'

export interface Field { key: string; label: string; type: string; help?: string; required?: boolean; options?: { value: string; label: string }[]; fields?: Field[]; itemLabel?: string; video?: true; group?: string; default?: unknown }
export interface Singleton { key: string; label: string; help: string; preview: string; section: string; ownerOnly?: boolean; fields: Field[] }
export interface Collection { key: string; label: string; singular: string; help: string; preview: string; titleField: string; imageField?: string; fields: Field[] }
export interface Schema { singletons: Singleton[]; collections: Collection[]; forms: Record<string, { label: string; fields: Field[] }> }
export interface Me { id: string; name: string; email: string; role: 'owner' | 'editor'; twoStep: boolean; mustSecure: boolean }

export const AdminContext = createContext<{ me: Me; schema: Schema; toast: (m: string, bad?: boolean) => void; refreshCounts: () => void }>(null as never)
export const useAdmin = () => useContext(AdminContext)

export function useApi<T>(url: string) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(() => api<T>('GET', url).then((d) => { setData(d); setError('') }).catch((e: ApiError) => setError(e.message)), [url])
  useEffect(() => { setData(null); load() }, [load])
  return { data, setData, error, reload: load }
}
export const emptyValue = (f: Field): unknown => f.default !== undefined ? f.default : f.type === 'number' ? null : f.type === 'boolean' ? false : f.type === 'lines' || f.type === 'list' ? [] : f.type === 'select' ? f.options?.[0]?.value : ''
export const emptyFor = (fields: Field[]) => Object.fromEntries(fields.map((f) => [f.key, emptyValue(f)]))
export const when = (d: string | null) => !d ? '' : new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

export const card = 'rounded-xl bg-white ring-1 ring-line'
const base = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 pt-0.5 font-semibold disabled:opacity-55'
export const btn = { main: `${base} bg-leaf text-white hover:bg-leaf/90`, plain: `${base} bg-white ring-1 ring-inset ring-leaf/30 hover:bg-mist`, quiet: `${base} !px-2.5 hover:bg-mist`, danger: `${base} text-[#a3211a] hover:bg-[#fdeceb]` }
export const iconBtn = 'grid size-11 shrink-0 place-items-center rounded-lg hover:bg-mist disabled:opacity-30'

export const Title = ({ children, help, actions }: { children: React.ReactNode; help?: string; actions?: React.ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div className="max-w-[62ch]"><h1 className="text-[2rem]">{children}</h1>{help && <p className="mt-1.5 text-soft">{help}</p>}</div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>
)
export const Loading = ({ error, retry }: { error?: string; retry?: () => void }) => error
  ? <div className={`${card} p-6`} role="alert"><p className="font-semibold">{error}</p>{retry && <button className={`${btn.plain} mt-3`} onClick={retry}>Try again</button>}</div>
  : <p className="py-10 text-soft" role="status">Loading…</p>
export const Empty = ({ children }: { children: React.ReactNode }) => <div className={`${card} px-6 py-12 text-center text-soft`}>{children}</div>
export const Badge = ({ tone = 'grey', children }: { tone?: 'grey' | 'green' | 'amber' | 'red'; children: React.ReactNode }) => (
  <span className={`inline-block rounded-md px-2 pt-0.5 text-sm font-semibold whitespace-nowrap ${{ grey: 'bg-line text-ink', green: 'bg-[#d5efdc] text-[#14532d]', amber: 'bg-[#fde9c3] text-[#6b4200]', red: 'bg-[#fbdad7] text-[#8c1d18]' }[tone]}`}>{children}</span>
)
export function Dialog({ title, onClose, children, wide, className = '' }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close() }} aria-label={title} className={`m-auto max-h-[90dvh] overflow-y-auto rounded-2xl bg-white p-0 text-ink backdrop:bg-black/55 ${wide ? 'w-[min(1060px,95vw)]' : 'w-[min(560px,94vw)]'} max-w-none ${className}`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3 print:hidden"><h2 className="text-[1.35rem]">{title}</h2><button type="button" className={iconBtn} aria-label="Close" onClick={() => ref.current?.close()}><X aria-hidden /></button></div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}
/** Files opened in Excel must not run as formulas, whatever a visitor typed. */
export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))]
  const cell = (v: unknown) => { let s = Array.isArray(v) ? v.join(', ') : String(v ?? ''); if (/^[=@\t\r]|^[+-](?![\d ]+$)/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"` }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + [cols.map(cell).join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n')], { type: 'text/csv' }))
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href)
}
