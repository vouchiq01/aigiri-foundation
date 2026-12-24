'use client'
import { Download, Phone } from 'lucide-react'
import { useState } from 'react'
import { WhatsApp } from '@/components/site/icons'
import { ApiError, api } from '@/lib/client'
import { Badge, Empty, Loading, Title, btn, card, downloadCsv, useAdmin, useApi, when } from './kit'

const STATUS: Record<string, [string, 'amber' | 'green' | 'grey' | 'red']> = { new: ['New', 'red'], in_progress: ['Working on it', 'amber'], done: ['Done', 'green'], archived: ['Archived', 'grey'] }
const wa = (p: string) => { const d = p.replace(/\D/g, ''); return d.length === 10 ? '91' + d : d.replace(/^0/, '91') }

export function Messages() {
  const { schema, toast, me, refreshCounts } = useAdmin()
  const { data, setData, error, reload } = useApi<any[]>('/api/admin/submissions')
  const [type, setType] = useState('')
  const [old, setOld] = useState(false)
  const [open, setOpen] = useState('')
  const [find, setFind] = useState('')
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); reload(); refreshCounts() } catch (e) { toast((e as ApiError).message, true) } }
  const rows = data?.filter((s) => (!type || s.type === type) && (old || s.status !== 'archived') && (!find || JSON.stringify(s.data).toLowerCase().includes(find.toLowerCase())))
  const show = (v: unknown) => (Array.isArray(v) ? v.join(', ') : typeof v === 'number' ? v.toLocaleString('en-IN') : String(v))
  return (
    <>
      <Title help="Everything people send through the website." actions={rows && rows.length > 0 && <button className={btn.plain} onClick={() => downloadCsv(type || 'messages', rows.map((s) => ({ Received: when(s.created_at), Type: schema.forms[s.type]?.label, Status: STATUS[s.status][0], ...Object.fromEntries((schema.forms[s.type]?.fields ?? []).map((f) => [f.label, s.data[f.key]])), Notes: s.notes })))}><Download className="size-5" aria-hidden />Download for Excel</button>}>Messages</Title>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {['', ...Object.keys(schema.forms)].map((k) => { const n = data?.filter((s) => s.status === 'new' && (!k || s.type === k)).length; return <button key={k} aria-pressed={type === k} onClick={() => setType(k)} className="min-h-10 rounded-lg bg-white px-3.5 pt-0.5 ring-1 ring-line ring-inset hover:bg-mist aria-pressed:bg-leaf aria-pressed:text-white">{k ? schema.forms[k].label : 'All'}{!!n && ` (${n})`}</button> })}
        <label className="ml-auto flex min-h-10 items-center gap-2"><input type="checkbox" className="size-5 accent-leaf" checked={old} onChange={(e) => setOld(e.target.checked)} />Archived too</label>
      </div>
      <input type="search" className="field mb-4 max-w-sm" placeholder={type === 'blood' ? 'Search, for example O+ or Kengeri' : 'Search'} aria-label="Search messages" value={find} onChange={(e) => setFind(e.target.value)} />
      {!rows ? <Loading error={error} retry={reload} /> : !rows.length ? <Empty>No messages here.</Empty> : <ul className="space-y-2">{rows.map((s) => {
        const [label, tone] = STATUS[s.status], on = open === s.id
        return (
          <li key={s.id} className={card}>
            <button aria-expanded={on} onClick={() => setOpen(on ? '' : s.id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-xl px-5 py-3.5 text-left hover:bg-mist"><b>{s.data.name}</b><span className="text-soft">{schema.forms[s.type]?.label}{s.type === 'blood' && `, ${s.data.group}`}{s.type === 'help' && `, ${s.data.childName}`}</span><span className="ml-auto text-base text-soft">{when(s.created_at)}</span><Badge tone={tone}>{label}</Badge></button>
            {on && <div className="border-t border-line p-5">
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[12rem_1fr]">{(schema.forms[s.type]?.fields ?? []).filter((f) => f.key !== 'name' && s.data[f.key] != null && s.data[f.key] !== '' && s.data[f.key]?.length !== 0).map((f) => <div key={f.key} className="contents"><dt className="text-soft">{f.label}</dt><dd className="break-words whitespace-pre-line">{f.key === 'email' ? <a className="link" href={`mailto:${s.data.email}`}>{s.data.email}</a> : show(s.data[f.key])}</dd></div>)}</dl>
              <div className="mt-5 flex flex-wrap gap-2">{s.data.phone && <><a className={btn.plain} href={`tel:${s.data.phone}`}><Phone className="size-5" aria-hidden />Call</a><a className={btn.plain} href={`https://wa.me/${wa(s.data.phone)}`} target="_blank" rel="noreferrer"><WhatsApp />WhatsApp</a></>}
                {s.type === 'review' && s.status !== 'done' && <button className={btn.main} onClick={() => act(() => api('POST', `/api/admin/submissions/${s.id}/publish-review`), 'The review is on the website')}>Publish on the website</button>}</div>
              <div className="mt-5 grid gap-4 sm:grid-cols-[14rem_1fr]">
                <label><span className="mb-1 block font-semibold">Status</span><select className="field" value={s.status} onChange={(e) => act(() => api('PATCH', `/api/admin/submissions/${s.id}`, { status: e.target.value }), 'Saved')}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></label>
                <label><span className="mb-1 block font-semibold">Notes for the team</span><textarea rows={2} className="field" defaultValue={s.notes} onBlur={(e) => { const notes = e.target.value; if (notes !== s.notes) api('PATCH', `/api/admin/submissions/${s.id}`, { notes }).then(() => { setData(data!.map((x) => (x.id === s.id ? { ...x, notes } : x))); toast('Note saved') }).catch((x) => toast(x.message, true)) }} /></label>
              </div>
              {me.role === 'owner' && <button className={`${btn.danger} mt-3`} onClick={() => { if (confirm('Delete this message for good? It holds personal details, so this cannot be undone.')) act(() => api('DELETE', `/api/admin/submissions/${s.id}`), 'Deleted') }}>Delete</button>}
            </div>}
          </li>
        )
      })}</ul>}
    </>
  )
}
