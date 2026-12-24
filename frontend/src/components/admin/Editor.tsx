'use client'
import { ArrowLeft, Eye, History, Monitor, Smartphone } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, api } from '@/lib/client'
import { siteUrl } from '@/lib/format'
import { Input } from './Inputs'
import { Dialog, Loading, Title, btn, card, emptyFor, useAdmin, useApi, when, type Collection, type Field, type Singleton } from './kit'

const slugOf = (s: string) => s.replace(/[^a-zA-Z0-9]+/g, '-')

/** The one form behind every page, setting and item in the admin. */
function Editor({ fields, initial, target, preview, save, head, tail, isNew }: { fields: Field[]; initial: Record<string, any>; target?: string; preview: string; save: (d: Record<string, any>) => Promise<Record<string, any> | void>; head?: React.ReactNode; tail?: React.ReactNode; isNew?: boolean }) {
  const { toast } = useAdmin()
  const [data, setData] = useState(initial)
  const [clean, setClean] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const [phone, setPhone] = useState(false)
  const [history, setHistory] = useState(false)
  const root = useRef<HTMLFormElement>(null)
  const dirty = useMemo(() => JSON.stringify(data) !== JSON.stringify(clean), [data, clean])
  const groups = useMemo(() => { const m = new Map<string, Field[]>(); for (const f of fields) m.set(f.group ?? '', [...(m.get(f.group ?? '') ?? []), f]); return [...m] }, [fields])

  const submit = useCallback(async () => {
    setBusy(true); setErrors({})
    try { const d = (await save(data)) ?? data; setData(d); setClean(d); toast('Saved. The website is updated.') }
    catch (e) {
      const x = e as ApiError; setErrors(x.fields); toast(x.message, true)
      setTimeout(() => { const el = root.current?.querySelector<HTMLElement>('[aria-invalid=true]'); el?.focus(); el?.scrollIntoView({ block: 'center' }) }, 60)
    } finally { setBusy(false) }
  }, [data, save, toast])

  // Leaving with unsaved work always asks first.
  useEffect(() => {
    if (!dirty) return
    const leave = (e: BeforeUnloadEvent) => e.preventDefault()
    const click = (e: MouseEvent) => { const a = (e.target as Element).closest?.('a[href^="/admin"]'); if (a && !confirm('You have changes that are not saved. Leave without saving?')) { e.preventDefault(); e.stopPropagation() } }
    addEventListener('beforeunload', leave); document.addEventListener('click', click, true)
    return () => { removeEventListener('beforeunload', leave); document.removeEventListener('click', click, true) }
  }, [dirty])
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); submit() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [submit])
  useEffect(() => { const h = decodeURIComponent(location.hash.slice(1)); if (h) document.getElementById(slugOf(h))?.scrollIntoView({ block: 'start' }) }, [])

  return (
    <div className={show ? 'grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]' : ''}>
      <form ref={root} noValidate onSubmit={(e) => { e.preventDefault(); submit() }} className="max-w-3xl pb-28">
        {head}
        {groups.length > 3 && <nav aria-label="Jump to" className="mb-5 flex flex-wrap gap-x-4 gap-y-1">{groups.map(([g]) => <a key={g} href={`#${slugOf(g)}`} className="py-1 text-ribbon underline-offset-4 hover:underline">{g}</a>)}</nav>}
        <div className="space-y-5">{groups.map(([g, fs]) => <section key={g} id={slugOf(g)} className={`${card} scroll-mt-20 space-y-6 p-5 sm:p-7`}>{g && <h2 className="text-[1.4rem]">{g}</h2>}{fs.map((f) => <Input key={f.key} f={f} value={data[f.key]} onChange={(v) => setData((d) => ({ ...d, [f.key]: v }))} errors={errors} path={f.key} />)}</section>)}{tail}</div>
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-4 py-3 sm:px-8 lg:left-[17.5rem] lg:px-10"><div className="flex flex-wrap items-center gap-2">
          <button className={btn.main} disabled={busy || (!dirty && !isNew)}>{busy ? 'Saving…' : isNew ? 'Add to the website' : 'Save'}</button>
          {dirty && !isNew && <button type="button" className={btn.quiet} onClick={() => { setData(clean); setErrors({}) }}>Undo my changes</button>}
          <span className="mr-auto text-soft max-sm:hidden" aria-live="polite">{dirty ? 'Not saved yet' : isNew ? '' : 'Everything is saved'}</span>
          {target && <button type="button" className={btn.quiet} onClick={() => setHistory(true)}><History className="size-5" aria-hidden /><span className="max-sm:sr-only">Older versions</span></button>}
          {!isNew && <button type="button" className={btn.plain} aria-pressed={show} onClick={() => setShow(!show)}><Eye className="size-5" aria-hidden />{show ? 'Hide page' : 'See page'}</button>}
        </div></div>
      </form>
      {show && <aside className={`${card} overflow-hidden max-2xl:mb-28 2xl:sticky 2xl:top-6`}>
        <div className="flex items-center gap-1 border-b border-line p-1.5"><p className="mr-auto px-3 text-base text-soft">Shows what is live. Save to see your changes here.</p><button className={btn.quiet} aria-pressed={!phone} aria-label="Computer size" onClick={() => setPhone(false)}><Monitor className="size-5" aria-hidden /></button><button className={btn.quiet} aria-pressed={phone} aria-label="Phone size" onClick={() => setPhone(true)}><Smartphone className="size-5" aria-hidden /></button></div>
        <iframe src={preview} title="Live page" className="mx-auto block h-[calc(100dvh-10rem)] bg-white" style={{ width: phone ? 390 : '100%' }} />
      </aside>}
      {history && target && <Versions target={target} fields={fields} onClose={() => setHistory(false)} onPick={(d) => { setData({ ...emptyFor(fields), ...d }); setHistory(false); toast('Older version loaded. Check it, then press Save.') }} />}
    </div>
  )
}
function Versions({ target, fields, onClose, onPick }: { target: string; fields: Field[]; onClose: () => void; onPick: (d: Record<string, any>) => void }) {
  const { data, error } = useApi<any[]>(`/api/admin/revisions?target=${encodeURIComponent(target)}`)
  return <Dialog title="Older versions" onClose={onClose}>{!data ? <Loading error={error} /> : !data.length ? <p className="text-soft">Each time you save, the version before it is kept here.</p> : <ul className="divide-y divide-line">{data.map((r, i) => {
    const next = i === 0 ? null : data[i - 1].data, changed = next ? fields.filter((f) => JSON.stringify(r.data[f.key]) !== JSON.stringify(next[f.key])).map((f) => f.label) : []
    return <li key={r.id} className="flex items-center justify-between gap-4 py-3"><p>{when(r.created_at)}<span className="block text-base text-soft">Replaced by {r.saved_by}{changed.length > 0 && `. Later change: ${changed.slice(0, 3).join(', ')}`}</span></p><button className={btn.plain} onClick={() => onPick(r.data)}>Use this</button></li>
  })}</ul>}</Dialog>
}

export function SingletonEditor({ s }: { s: Singleton }) {
  const { data, error, reload } = useApi<any>(`/api/admin/singletons/${s.key}`)
  const save = useCallback(async (d: Record<string, any>) => (await api('PUT', `/api/admin/singletons/${s.key}`, { data: d })).data, [s.key])
  if (!data) return <><Title help={s.help}>{s.label}</Title><Loading error={error} retry={reload} /></>
  return <Editor fields={s.fields} initial={data.data} target={`singleton:${s.key}`} preview={s.preview} save={save} head={<Title help={s.help}>{s.label}</Title>} />
}

export function EntryEditor({ c, id }: { c: Collection; id: string }) {
  const isNew = id === 'new'
  const router = useRouter()
  const { toast } = useAdmin()
  const [e, setE] = useState<any>(isNew ? { data: emptyFor(c.fields), published: true, slug: '' } : null)
  const [error, setError] = useState('')
  const [slug, setSlug] = useState('')
  const load = useCallback(() => { if (!isNew) api('GET', `/api/admin/entries/${c.key}/${id}`).then((x) => { setE(x); setSlug(x.slug) }).catch((x) => setError(x.message)) }, [c.key, id, isNew])
  useEffect(load, [load])
  const save = useCallback(async (d: Record<string, any>) => {
    if (isNew) { const n = await api('POST', `/api/admin/entries/${c.key}`, { data: d }); router.replace(`/admin/list/${c.key}/${n.id}`); return n.data }
    const n = await api('PUT', `/api/admin/entries/${c.key}/${id}`, { data: d, published: e.published, slug }); setE((x: any) => ({ ...x, slug: n.slug })); setSlug(n.slug); return n.data
  }, [c.key, id, isNew, router, e?.published, slug])
  const back = <Link href={`/admin/list/${c.key}`} className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-ribbon hover:underline"><ArrowLeft className="size-5" aria-hidden />{c.label}</Link>
  if (!e) return <>{back}<Loading error={error} retry={load} /></>
  const own = ['campaigns', 'programmes', 'events', 'news'].includes(c.key), base = c.key === 'legal' ? '' : c.key === 'news' || c.key === 'events' ? '/stories' : c.preview
  const url = own || c.key === 'legal' ? `${base}/${e.slug}` : c.preview
  return (
    <Editor key={id} fields={c.fields} initial={e.data} target={isNew ? undefined : `entry:${id}`} preview={url} save={save} isNew={isNew}
      head={<>{back}<Title actions={!isNew && <><button type="button" className={btn.plain} onClick={async () => { const p = !e.published; try { await api('PATCH', `/api/admin/entries/${c.key}/${id}/published`, { published: p }); setE({ ...e, published: p }); toast(p ? 'Now visible on the website' : 'Hidden from the website') } catch (x) { toast((x as ApiError).message, true) } }}>{e.published ? 'Hide from website' : 'Show on website'}</button></>}>{isNew ? `New ${c.singular}` : String(e.data[c.titleField] || c.singular)}</Title>{!e.published && <p className="mb-5 rounded-lg bg-[#fde9c3] px-4 py-3 font-medium">Hidden. Visitors cannot see this {c.singular}.</p>}</>}
      tail={!isNew && <section className={`${card} space-y-5 p-5 sm:p-7`}>
        {(own || c.key === 'legal') && <div><label htmlFor="slug" className="mb-1 block font-semibold">Web address</label><div className="flex flex-wrap items-center gap-2"><span className="text-soft">{siteUrl.replace(/^https?:\/\//, '')}{base}/</span><input id="slug" className="field !w-auto flex-1" value={slug} onChange={(x) => setSlug(x.target.value)} /><button type="button" className={btn.plain} disabled={!slug || slug === e.slug} onClick={async () => { try { const n = await api('PUT', `/api/admin/entries/${c.key}/${id}`, { data: e.data, published: e.published, slug }); setE({ ...e, slug: n.slug }); setSlug(n.slug); toast('Address changed') } catch (x) { toast((x as ApiError).message, true) } }}>Change address</button></div><p className="mt-1 text-base text-soft">Links already shared with the old address will stop working.</p></div>}
        <button type="button" className={btn.danger} onClick={async () => { if (!confirm(`Delete this ${c.singular} for good? To take it off the website for now, use "Hide from website" instead.`)) return; try { await api('DELETE', `/api/admin/entries/${c.key}/${id}`); toast('Deleted'); router.push(`/admin/list/${c.key}`) } catch (x) { toast((x as ApiError).message, true) } }}>Delete this {c.singular}</button>
      </section>} />
  )
}
