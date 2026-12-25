'use client'
import { X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { Spotlight } from '@/lib/missions'
import { hush, isDue, isQuiet } from '@/lib/nudge'
import type { TogetherData } from '@/lib/together'
import { CountUp, Fill } from './Motion'
import { Reckoner } from './Together'
import { Pic } from './ui'

/** Once a day, some seconds after arriving: the child, what has been collected, and how few of us it takes. */
export function MissionPopup({ m, t, ratio }: { m: Spotlight; t: TogetherData | null; ratio: number | null }) {
  const path = usePathname(), here = useRef(path)
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => { here.current = path }, [path])

  // The clock runs from arrival and goes on from page to page. It never interrupts a payment, another window or someone typing.
  useEffect(() => {
    if (!isDue(m.slug)) return
    let id = setTimeout(function look() {
      if (!isDue(m.slug)) return
      const busy = document.hidden || isQuiet(here.current, m.href) || document.querySelector('dialog[open]') || document.activeElement?.matches('input, textarea, select')
      if (busy) id = setTimeout(look, 2000)
      else { hush(m.slug, 1); setOpen(true) }
    }, m.after * 1000)
    return () => clearTimeout(id)
  }, [m.slug, m.href, m.after])
  useEffect(() => { if (open && !ref.current?.open) { ref.current?.showModal(); ref.current?.focus() } }, [open])

  const close = () => ref.current?.close()
  return (
    <dialog ref={ref} tabIndex={-1} aria-labelledby="mission-popup" onClose={() => setOpen(false)}
      // Every link in here leads on, so the window makes way.
      onClick={(e) => { if (e.target === ref.current || (e.target as Element).closest('a')) close() }}
      className={`pop no-print m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-none overflow-y-auto overscroll-contain rounded-2xl bg-white p-0 text-ink outline-none backdrop:bg-leaf/65 ${t ? 'sm:w-[min(62rem,100vw-3rem)]' : 'sm:w-[min(30rem,100vw-3rem)]'}`}>
      {open && (
        <div className={`relative ${t ? 'lg:grid lg:grid-cols-[1fr_1.12fr]' : ''}`}>
          <div className="sticky top-0 z-10 h-0 lg:col-span-2"><button type="button" onClick={close} aria-label="Close" className="absolute top-2 right-2 grid size-11 place-items-center rounded-full bg-white text-ink shadow-md hover:bg-mist"><X aria-hidden /></button></div>
          <div className="flex flex-col p-5 sm:p-7">
            {m.image && <div className="relative mb-5 w-full overflow-hidden rounded-xl bg-mist max-sm:hidden" style={{ aspectRatio: ratio ?? 4 / 3, maxWidth: `calc(min(20.5rem, max(11rem, 100dvh - 27rem)) * ${(ratio ?? 4 / 3).toFixed(3)})` }}><Pic src={m.image} alt={m.imageAlt} sizes="24rem" className={ratio ? '' : '!object-contain'} /></div>}
            <p className="flex items-center gap-2.5 pr-9 leading-tight font-semibold text-ribbon"><i className="live" aria-hidden />{m.title}</p>
            <div className="mt-1 flex items-center gap-4 max-sm:mt-3.5">
              {m.image && <div className="relative w-26 shrink-0 overflow-hidden rounded-xl bg-mist max-[359px]:w-20 sm:hidden" style={{ aspectRatio: ratio ?? 1 }}><Pic src={m.image} alt={m.imageAlt} sizes="6rem" className={ratio ? '' : '!object-contain'} /></div>}
              <div className="min-w-0">
                <h2 id="mission-popup" className="text-[1.7rem] text-leaf max-[359px]:text-[1.5rem] sm:pr-8 sm:text-[clamp(1.7rem,2.6vw,2.2rem)]">{m.heading}</h2>
              </div>
            </div>
            <p className="mt-2.5 text-[1.05rem] leading-normal">{m.summary}</p>
            {m.goal && (
              <div className="mt-4">
                <p className="text-soft">{m.raised ? <><b className="h-md font-[650] text-ink" style={{ fontStretch: '88%' }}><CountUp text={m.raised} /></b> already raised of {m.goal}</> : <><b className="h-md font-[650] text-ink">{m.goal}</b> needed</>}</p>
                {m.pct != null && <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line" aria-hidden><Fill pct={m.pct} /></div>}
              </div>
            )}
            {!t && <div className="mt-5"><Link href={`/donate?for=${m.slug}`} className="btn btn-give w-full">Give now</Link><Foot m={m} close={close} /></div>}
          </div>
          {t && <Reckoner t={t} tight className="content-center p-5 sm:p-7 lg:pt-12">{() => <Foot m={m} close={close} dark />}</Reckoner>}
        </div>
      )}
    </dialog>
  )
}
const Foot = ({ m, close, dark = false }: { m: Spotlight; close: () => void; dark?: boolean }) => (
  <div className="mt-2 flex flex-wrap justify-between gap-x-5"><Link href={m.href} className="link inline-flex min-h-11 items-center">Read {m.name}&rsquo;s story</Link><button type="button" onClick={close} className={`min-h-11 underline-offset-4 hover:underline ${dark ? 'text-white/85' : 'text-soft'}`}>Maybe later</button></div>
)
