'use client'
import Link from 'next/link'
import { useState } from 'react'
import { inr } from '@/lib/format'
import type { Donor, TopDonor } from '@/lib/types'

export interface WallData { title: string; text: string; empty: string; top: TopDonor[]; latest: Donor[] }
export const giftFor = (d: Donor) => d.occasion ? `${d.occasion}${d.honouree ? `, ${d.honouree}` : ''}` : d.mission ? `For ${d.mission}` : ''
const who = (n: string) => n || 'A well-wisher'

/** Top supporters and the latest gifts. `rows` keeps it short beside other things. */
export function Wall({ w, rows = 10, heading = true, className = '' }: { w: WallData; rows?: number; heading?: boolean; className?: string }) {
  const [tab, setTab] = useState<'top' | 'latest'>('top')
  return (
    <div className={className}>
      {heading && <><h2 className="h-md">{w.title}</h2>{w.text && <p className="mt-1.5 text-base leading-snug text-soft">{w.text}</p>}</>}
      {!w.top.length ? (
        <div className={heading ? 'mt-3 sm:mt-5' : ''}><p className="h-md max-w-[20ch] font-[600] text-ribbon max-sm:max-w-none max-sm:text-[1.25rem] max-sm:leading-snug">{w.empty}</p><Link href="/donate" className="btn btn-give mt-3 max-sm:w-full sm:mt-5">Be the first</Link></div>
      ) : (
        <>
          <div role="group" aria-label="Show" className={`grid grid-cols-2 gap-1 rounded-lg bg-mist p-1 ${heading ? 'mt-5' : ''}`}>{([['top', 'Top supporters'], ['latest', 'Latest gifts']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className="min-h-10 rounded-md pt-0.5 text-base font-semibold text-soft aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-sm">{l}</button>)}</div>
          {tab === 'top' ? (
            <ol className="swap mt-2 divide-y divide-line">{w.top.slice(0, rows).map((d, i) => (
              <li key={i} className="flex items-center gap-3.5 py-3"><span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-full pt-0.5 font-bold ${i < 3 ? 'bg-marigold text-[#1c1503]' : 'bg-mist'}`}>{i + 1}</span><span className="min-w-0 flex-1 leading-snug"><b className="block truncate">{who(d.name)}</b>{d.gifts > 1 && <span className="text-base text-soft">{d.gifts} gifts</span>}</span><b className="text-ribbon tabular-nums">{inr(d.amount, true)}</b></li>
            ))}</ol>
          ) : (
            <ul className="swap mt-2 divide-y divide-line">{w.latest.slice(0, rows).map((d, i) => (
              <li key={i} className="flex items-start gap-3.5 py-3"><span className="min-w-0 flex-1 leading-snug"><b className="block truncate">{who(d.name)}</b>{giftFor(d) && <span className="block text-base text-soft">{giftFor(d)}</span>}{d.message && <span className="mt-1 block">{d.message}</span>}</span><b className="text-ribbon tabular-nums">{inr(d.amount, true)}</b></li>
            ))}</ul>
          )}
        </>
      )}
    </div>
  )
}
