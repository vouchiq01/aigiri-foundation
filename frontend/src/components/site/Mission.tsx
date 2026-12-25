'use client'
import { ArrowRight, Heart, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { Spotlight } from '@/lib/missions'
import { isDue, isQuiet } from '@/lib/nudge'
import { CountUp, Fill } from './Motion'

/** On the mission's own page the button gives; everywhere else it leads there. */
const useGoal = (m: Spotlight) => (usePathname() === m.href ? `/donate?for=${m.slug}` : m.href)

/** In the header, beside Donate. */
export function MissionPill({ m }: { m: Spotlight }) {
  return <Link href={useGoal(m)} className="glow btn !min-h-11 shrink-0 bg-ribbon !px-4 text-white max-md:hidden"><i className="live" aria-hidden /><span className="max-w-52 truncate">{m.label}</span></Link>
}
/** On phones the header has no room for it: a slim line just below. The home page begins with the mission itself. */
export function MissionStrip({ m }: { m: Spotlight }) {
  const goal = useGoal(m)
  if (usePathname() === '/') return null
  return (
    <section aria-label={m.title} className="no-print md:hidden"><Link href={goal} className="on-dark flex min-h-12 items-center gap-2.5 bg-ribbon px-5 pt-0.5 text-base leading-tight text-white">
      <i className="live" aria-hidden /><b className="shrink-0 font-[650]">{m.label}</b><span className="ml-auto min-w-0 truncate text-white/85">{m.short}</span><ArrowRight className="size-4 shrink-0" aria-hidden />
    </Link></section>
  )
}

const KEY = 'mission-card'
/** Slides in at the corner on every page. Closed, or while the big pop-up is still to come, it is a round button. */
export function MissionCard({ m, popup }: { m: Spotlight; popup: boolean }) {
  const path = usePathname()
  const [open, setOpen] = useState(false), [ready, setReady] = useState(false), [shown, setShown] = useState(false)
  const asked = useRef(false) // the visitor opened or closed it, so the keyboard focus follows
  const quiet = isQuiet(path, m.href)

  useEffect(() => {
    let closed = false
    try {
      if (popup && isDue(m.slug)) sessionStorage.setItem(KEY, m.slug) // one of the two is enough for one visit
      closed = sessionStorage.getItem(KEY) === m.slug
    } catch {}
    setOpen(!closed && matchMedia('(min-width: 640px) and (min-height: 600px)').matches)
    const id = setTimeout(() => setReady(true), 1800)
    return () => clearTimeout(id)
  }, [m.slug, popup])
  // Where the page already shows the mission, the card waits until that has scrolled away.
  useEffect(() => {
    setShown(false)
    const on = new Set<Element>()
    const io = new IntersectionObserver((es) => { for (const e of es) on[e.isIntersecting ? 'add' : 'delete'](e.target); setShown(on.size > 0) }, { rootMargin: '-12% 0px' })
    document.querySelectorAll('main [data-mission]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [path])

  const turn = (to: boolean) => { asked.current = true; setOpen(to); try { if (to) sessionStorage.removeItem(KEY); else sessionStorage.setItem(KEY, m.slug) } catch {} }
  const show = ready && !shown && !quiet
  return (
    <aside aria-label={m.title} data-show={show || undefined} data-open={open || undefined} className={`nudge float-help no-print fixed sm:right-6 sm:bottom-24 sm:left-auto ${open ? 'z-[45] right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))]' : 'z-30 bottom-[max(.625rem,env(safe-area-inset-bottom))] left-2.5'}`} onKeyDown={(e) => { if (e.key === 'Escape' && open) turn(false) }}>
      {open ? (
        <div className="swap on-dark max-h-[calc(100dvh-7rem)] w-[min(20rem,100vw-2rem)] overflow-y-auto rounded-2xl bg-ribbon p-5 text-white shadow-[0_24px_60px_-18px_rgb(30_15_60/.7)] ring-1 ring-white/15">
          <button type="button" autoFocus={asked.current} onClick={() => turn(false)} aria-label="Close" className="float-right -mt-2.5 -mr-2.5 grid size-11 place-items-center rounded-md hover:bg-white/10"><X className="size-5" aria-hidden /></button>
          <p className="flex items-center gap-2.5 text-base text-white/85"><i className="live" aria-hidden />{m.title}</p>
          <p className="h-md mt-1 font-[650]" style={{ fontStretch: '88%', lineHeight: 1.15 }}>{m.name}</p>
          {m.condition && <p className="text-base text-white/85">{m.condition}</p>}
          {m.goal && (
            <div className="mt-3">
              <p className="text-base text-white/85">{m.raised ? <><b className="text-[1.3rem] font-[650] text-white"><CountUp text={m.raised} /></b> raised of {m.goal}</> : <><b className="text-[1.3rem] font-[650] text-white">{m.goal}</b> needed</>}</p>
              {m.pct != null && <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/20" aria-hidden><Fill pct={m.pct} /></div>}
              {m.each && <p className="mt-2.5 text-base leading-snug">{m.each}</p>}
            </div>
          )}
          <div className="mt-4 flex items-center gap-4">
            <Link href={`/donate?for=${m.slug}`} className="btn btn-give !min-h-11 flex-1">Give now</Link>
            <Link href={m.href} className="link inline-flex min-h-11 items-center text-base">Read more</Link>
          </div>
          {m.others > 0 && <p className="mt-3 text-base"><Link href="/missions#active" className="underline underline-offset-4">And {m.others} more active {m.others === 1 ? 'mission' : 'missions'}</Link></p>}
        </div>
      ) : (
        <button type="button" autoFocus={asked.current} onClick={() => turn(true)} aria-label={`${m.title}: ${m.name}`} title={m.name} className="glow swap grid size-12 place-items-center sm:size-14 rounded-full bg-ribbon text-white shadow-lg transition-transform hover:scale-105"><Heart className="size-6 fill-marigold sm:size-7 text-marigold" aria-hidden /></button>
      )}
    </aside>
  )
}
