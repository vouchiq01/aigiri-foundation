'use client'
import { Heart, Pause, Play, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { inr } from '@/lib/format'
import type { Donor } from '@/lib/types'
import { To } from './ui'
import { Wall, type WallData } from './Wall'

/** On a special day the wish comes first: "Happy birthday, Asha! Ravi gave ₹1,000 for Chirasvi". */
const line = (d: Donor) => <>{d.wish && <><b className="font-[650] text-marigold">{d.wish}</b> </>}{d.wish && d.name && d.name === d.honouree ? 'Thank you for giving' : <><b className="font-[650]">{d.name || 'A well-wisher'}</b> gave</>} <b className="font-[650] text-marigold">{inr(d.amount, true)}</b>{d.mission && ` for ${d.mission}`}</>

/** The slim bar at the very top, always in sight: latest confirmed gifts, then the foundation's own lines. */
export function Ticker({ gifts, lines, wall }: { gifts: Donor[]; lines: { text: string; href: string }[]; wall: WallData }) {
  const [still, setStill] = useState(false)
  const drawer = useRef<HTMLDialogElement>(null)
  const items = [...gifts.map((d) => ({ node: line(d), href: '', gift: true })), ...lines.map((l) => ({ node: l.text as React.ReactNode, href: l.href, gift: false }))]
  if (!items.length) return null
  const times = Math.max(1, Math.ceil(9 / items.length)) // enough to fill a wide screen
  const run = (copy: boolean) => <ul aria-hidden={copy || undefined} className={`flex shrink-0 ${copy ? 'ticker-copy' : ''}`}>{Array.from({ length: times }, (_, t) => items.map((it, i) => (
    <li key={`${t}-${i}`} aria-hidden={t > 0 || undefined} className={`flex shrink-0 items-center gap-2.5 px-6 ${t > 0 ? 'ticker-copy' : ''}`}>{it.gift && <Heart className="size-3.5 fill-marigold text-marigold" aria-hidden />}{it.href ? <To href={it.href} tabIndex={copy || t > 0 ? -1 : undefined} className="flex h-10 items-center underline-offset-4 hover:underline">{it.node}</To> : <span>{it.node}</span>}</li>
  )))}</ul>
  return (
    <>
    <section aria-label="Latest gifts and news" className="ticker-bar on-dark no-print sticky top-0 z-[41] flex h-10 items-stretch bg-ribbon text-base text-white">
      <button type="button" onClick={() => drawer.current?.showModal()} className="z-10 flex shrink-0 items-center gap-2 bg-[color-mix(in_oklab,var(--ribbon)_78%,black)] px-4 pt-0.5 font-semibold hover:bg-[color-mix(in_oklab,var(--ribbon)_66%,black)] sm:px-5"><Heart className="beat -mt-0.5 size-4 text-marigold" aria-hidden /><span className="max-sm:sr-only">Our supporters</span></button>
      <div className="ticker relative min-w-0 flex-1 overflow-hidden"><div className="ticker-track flex h-full w-max items-center pt-0.5" data-still={still || undefined} style={{ '--t': `${items.length * times * 7}s` } as React.CSSProperties}>{run(false)}{run(true)}</div></div>
      <button type="button" onClick={() => setStill(!still)} aria-label={still ? 'Let the bar move' : 'Stop the moving bar'} className="ticker-stop grid w-10 shrink-0 place-items-center hover:bg-white/10">{still ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}</button>
    </section>
    {/* Outside the bar: in there, text would be coloured for a dark background. */}
    <dialog ref={drawer} onClick={(e) => { if (e.target === drawer.current || (e.target as Element).closest('a')) drawer.current?.close() }} aria-label={wall.title} className="drawer m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-white p-0 text-ink backdrop:bg-leaf/50">
      <div className="min-h-full p-6 sm:p-8"><button type="button" onClick={() => drawer.current?.close()} aria-label="Close" className="float-right -mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-mist"><X aria-hidden /></button><Wall w={wall} />{wall.top.length > 0 && <To href="/donate" className="btn btn-give mt-6 w-full">Add your name</To>}</div>
    </dialog>
    </>
  )
}
