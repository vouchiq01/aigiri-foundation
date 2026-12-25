'use client'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { inr } from '@/lib/format'
import { Loading, Title, card, useAdmin, useApi, when } from './kit'

export function Overview() {
  const { me, schema } = useAdmin()
  const { data: o, error, reload } = useApi<any>('/api/admin/overview')
  const { data: kids } = useApi<any[]>('/api/admin/entries/campaigns')
  const { data: site } = useApi<any>('/api/admin/singletons/site')
  if (!o) return <Loading error={error} retry={reload} />
  const owner = me.role === 'owner'
  const active = kids?.find((k) => k.published && k.data.status === 'active')
  const waiting = o.donations.find((d: any) => d.status === 'submitted'), got = o.donations.find((d: any) => d.status === 'confirmed')
  const todo: [string, string][] = [
    ...(waiting ? [[`${waiting.n} donation${waiting.n > 1 ? 's' : ''} to check against the bank statement`, '/admin/donations']] : []) as [string, string][],
    ...o.submissions.map((s: any) => [`${s.n} new: ${schema.forms[s.type]?.label.toLowerCase() ?? s.type}`, '/admin/messages']),
    ...(active && active.data.raisedBase == null ? [[`Add how much ${active.data.name} has raised so far, so the progress bar appears`, `/admin/list/campaigns/${active.id}`]] : []) as [string, string][],
    ...(!o.social.some((s: any) => s.provider === 'instagram') ? [['Connect Instagram, so new posts appear by themselves', '/admin/connections']] : []) as [string, string][],
    ...(!o.social.some((s: any) => s.provider === 'youtube') ? [['Connect the YouTube channel', '/admin/connections']] : []) as [string, string][],
    ...o.social.filter((s: any) => s.last_error).map((s: any) => [`${s.provider === 'youtube' ? 'YouTube' : 'Instagram'} stopped updating. Please check the connection`, '/admin/connections']),
    ...(me.role === 'owner' && site && !site.data.youtube ? [['Add the YouTube channel link for the footer', '/admin/page/site']] : []) as [string, string][],
  ]
  const quick: [string, string][] = [[active ? `Post an update about ${active.data.name}` : 'Start a campaign for a child', active ? `/admin/list/campaigns/${active.id}#Updates` : '/admin/list/campaigns/new'], ['Write a news story', '/admin/list/news/new'], ['Announce an event', '/admin/list/events/new'], ['Add a photo to the gallery', '/admin/list/gallery/new'], ...(me.role === 'owner' ? [['Change the notice at the top of the website', '/admin/page/site#Notice bar at the very top'] as [string, string]] : []), ['Change the home page', '/admin/page/home']]
  const list = 'divide-y divide-line'
  const row = 'flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-mist'
  return (
    <>
      <Title>Namaste, {me.name.split(' ')[0]}</Title>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section className={`${card} overflow-hidden`}><h2 className="border-b border-line px-5 pt-4 pb-3 text-[1.35rem]">Needs your attention</h2>
          {todo.length ? <ul className={list}>{todo.map(([t, h]) => <li key={t}><Link href={h} className={row}>{t}<ArrowRight className="size-5 shrink-0 text-ribbon" aria-hidden /></Link></li>)}</ul> : <p className="px-5 py-6 text-soft">Nothing is waiting for you.</p>}</section>
        <section className={`${card} overflow-hidden`}><h2 className="border-b border-line px-5 pt-4 pb-3 text-[1.35rem]">What would you like to do?</h2>
          <ul className={list}>{quick.map(([t, h]) => <li key={t}><Link href={h} className={row}>{t}<ArrowRight className="size-5 shrink-0 text-ribbon" aria-hidden /></Link></li>)}</ul></section>
        {owner && got && <section className={`${card} p-5`}><h2 className="text-[1.35rem]">Confirmed donations</h2><p className="mt-2 text-[2.4rem] leading-none font-[650]" style={{ fontStretch: '88%' }}>{inr(Number(got.paise) / 100, true)}</p><p className="mt-1 text-soft">from {got.n} donation{got.n > 1 ? 's' : ''} recorded here</p></section>}
        <section className={`${card} p-5 xl:col-span-2`}><h2 className="text-[1.35rem]">Recent changes</h2>
          {o.log.length ? <ul className="mt-3 space-y-1.5">{o.log.map((l: any, i: number) => <li key={i} className="flex flex-wrap justify-between gap-x-4"><span><b>{l.actor}</b> {l.action} {l.target}</span><span className="text-soft">{when(l.created_at)}</span></li>)}</ul> : <p className="mt-2 text-soft">Changes made by you and your team are listed here.</p>}</section>
      </div>
    </>
  )
}
