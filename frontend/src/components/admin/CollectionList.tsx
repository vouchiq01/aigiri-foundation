'use client'
import { ChevronDown, ChevronUp, GripVertical, Plus } from 'lucide-react'
import NextImage from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ApiError, api } from '@/lib/client'
import { day } from '@/lib/format'
import { Badge, Empty, Loading, Title, btn, card, iconBtn, useAdmin, useApi, when, type Collection } from './kit'

// News and events sort themselves by date on the website, so dragging them would do nothing.
const BY_DATE = ['news', 'events']
export function CollectionList({ c }: { c: Collection }) {
  const { toast } = useAdmin()
  const { data, setData, error, reload } = useApi<any[]>(`/api/admin/entries/${c.key}`)
  const [drag, setDrag] = useState<number | null>(null)
  const [find, setFind] = useState('')
  const { data: gone, reload: reloadGone } = useApi<{ id: string; title: string; by: string; at: string }[]>(`/api/admin/deleted/${c.key}`)
  const sortable = !BY_DATE.includes(c.key) && !find
  const move = async (a: number, b: number) => {
    if (!data || b < 0 || b >= data.length || a === b) return
    const v = [...data]; v.splice(b, 0, ...v.splice(a, 1)); setData(v)
    try { await api('PUT', `/api/admin/entries/${c.key}/order`, { ids: v.map((x) => x.id) }); toast('Order saved') } catch (e) { toast((e as ApiError).message, true); reload() }
  }
  const extra = (d: any) => c.key === 'campaigns' ? c.fields.find((f) => f.key === 'status')?.options?.find((o) => o.value === d.status)?.label : d.date ? day(d.date) : d.role ?? d.outlet ?? d.credit ?? ''
  const rows = (BY_DATE.includes(c.key) && data ? [...data].sort((a, b) => String(b.data.date).localeCompare(a.data.date)) : data)?.filter((e) => !find || JSON.stringify(e.data).toLowerCase().includes(find.toLowerCase()))
  return (
    <>
      <Title help={c.help} actions={<Link href={`/admin/list/${c.key}/new`} className={btn.main}><Plus className="size-5" aria-hidden />Add {/^[aeiou]/.test(c.singular) ? 'an' : 'a'} {c.singular}</Link>}>{c.label}</Title>
      {!rows ? <Loading error={error} retry={reload} /> : !data!.length ? <Empty>Nothing here yet. This part of the website stays hidden until you add something.</Empty> : (
        <>
          {data!.length > 8 && <input type="search" className="field mb-4 max-w-sm" placeholder="Search" aria-label={`Search ${c.label}`} value={find} onChange={(e) => setFind(e.target.value)} />}
          <ul className={`${card} divide-y divide-line overflow-hidden`}>{rows.map((e, i) => {
            const title = String(e.data[c.titleField] || c.singular)
            return (
              <li key={e.id} onDragOver={(x) => { if (drag !== null) x.preventDefault() }} onDrop={() => { if (drag !== null) move(drag, i); setDrag(null) }} className={`flex items-center gap-1 px-2 ${drag === i ? 'opacity-40' : ''}`}>
                {sortable && <span draggable onDragStart={(x) => { setDrag(i); x.dataTransfer.effectAllowed = 'move' }} onDragEnd={() => setDrag(null)} title="Drag to move" className="grid h-12 w-8 cursor-grab place-items-center text-soft max-sm:hidden"><GripVertical className="size-5" aria-hidden /></span>}
                <Link href={`/admin/list/${c.key}/${e.id}`} className="flex min-h-[4.25rem] min-w-0 flex-1 items-center gap-4 rounded-lg px-2 py-2 hover:text-ribbon">
                  {c.imageField && <span className="relative h-13 w-18 shrink-0 overflow-hidden rounded-md bg-mist">{e.data[c.imageField] && <NextImage src={e.data[c.imageField]} alt="" fill sizes="72px" className="object-cover" />}</span>}
                  <span className="min-w-0"><b className="block truncate">{title}</b>{extra(e.data) && <span className="block truncate text-base text-soft">{extra(e.data)}</span>}</span>
                  <span className="ml-auto flex gap-1.5">{e.data.featured === true && c.key === 'gallery' && <Badge tone="amber">On home page</Badge>}{!e.published && <Badge>Hidden</Badge>}</span>
                </Link>
                {sortable && <span className="flex"><button className={iconBtn} disabled={i === 0} aria-label={`Move ${title} up`} onClick={() => move(i, i - 1)}><ChevronUp className="size-5" aria-hidden /></button><button className={iconBtn} disabled={i === rows.length - 1} aria-label={`Move ${title} down`} onClick={() => move(i, i + 1)}><ChevronDown className="size-5" aria-hidden /></button></span>}
              </li>
            )
          })}</ul>
        </>
      )}
      {!!gone?.length && <details className="mt-6"><summary className="cursor-pointer font-semibold text-ribbon">Deleted ({gone.length})</summary><ul className={`${card} mt-3 divide-y divide-line`}>{gone.map((g) => <li key={g.id} className="flex flex-wrap items-center gap-3 px-5 py-3"><p className="min-w-0 flex-1"><b>{g.title}</b><span className="block text-base text-soft">Deleted by {g.by || 'someone'}, {when(g.at)}</span></p><button className={btn.plain} onClick={async () => { try { await api('POST', `/api/admin/deleted/${c.key}/${g.id}/restore`, {}); toast('Brought back. It stays hidden until you show it.'); reload(); reloadGone() } catch (e) { toast((e as ApiError).message, true) } }}>Bring back</button></li>)}</ul></details>}
    </>
  )
}
