'use client'
import Link from 'next/link'
import { useState } from 'react'
import { inr } from '@/lib/format'
import { heads, people, type TogetherData } from '@/lib/together'
import { Share } from './Share'

// The order in which the hundred lights come on: scattered, but always the same.
const TURN = Array.from({ length: 100 }, (_, i) => (i * 37 + 44) % 100)

/** Pick an amount and see how few of us it takes. `tight`: in the pop-up, where the button must be in sight on every phone. */
export function Reckoner({ t, tight = false, className = '', children }: { t: TogetherData; tight?: boolean; className?: string; children?: (each: number, crowd: string) => React.ReactNode }) {
  const [each, setEach] = useState(t.start)
  const n = heads(t.missing, each), crowd = people(n), rupees = inr(each, true)
  const share = t.place && t.population ? (n / t.population) * 100 : 0, lit = Math.max(1, Math.round(share))
  return (
    <div className={`on-dark bg-leaf text-white ${className}`}>
      <fieldset>
        <legend className="mb-2.5 text-white/85">If people like you give</legend>
        <div className="grid grid-cols-4 gap-2">{t.amounts.map((a) => (
          <label key={a} className="grid min-h-12 cursor-pointer place-items-center rounded-lg pt-1 font-semibold ring-[1.5px] ring-white/35 transition-colors ring-inset hover:ring-white has-checked:bg-marigold has-checked:text-[#1c1503] has-checked:ring-marigold has-focus-visible:outline-3">
            <input type="radio" name="each" checked={each === a} onChange={() => setEach(a)} className="sr-only" />{inr(a, true)}
          </label>
        ))}</div>
      </fieldset>
      <p aria-live="polite" className="h-md mt-3.5 min-h-[2.4em] sm:mt-5 font-[620] text-balance" style={{ fontStretch: '88%', lineHeight: 1.2 }}><span key={each} className="bump block">If <span className="text-marigold">{crowd} people</span> give {rupees} each, {t.name}&rsquo;s treatment is fully paid for.</span></p>
      {share > 0 && share <= 100 && (
        <div className="mt-3 sm:mt-5">
          <div role="img" aria-label={`A hundred lights, ${lit} of them lit`} className={`mb-3.5 grid grid-cols-20 gap-x-1.5 gap-y-2.5 max-sm:gap-y-2 ${tight ? 'max-sm:hidden' : ''}`}>{Array.from({ length: 100 }, (_, i) => <i key={i} className="lamp" data-lit={TURN.indexOf(i) < lit || undefined} />)}</div>
          <p className="text-base text-white/85">That is {share < 0.5 ? 'fewer than 1' : `about ${lit}`} in every 100 people in {t.place}. {tight ? 'One of them can be you.' : 'One of those lights can be you.'}</p>
        </div>
      )}
      <Link href={`/donate?amount=${each}&for=${t.slug}`} className={`btn btn-give mt-4 w-full text-xl sm:mt-5 ${tight ? 'sticky bottom-3 shadow-[0_0_0_.75rem_var(--leaf)]' : ''}`}>Give {rupees} now</Link>
      {children?.(each, crowd)}
    </div>
  )
}

/** The same sum on the mission's own page. */
export function Together({ t }: { t: TogetherData }) {
  return (
    <section className="tone tone-cream band">
      <div className="wrap grid items-center gap-5 sm:gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div>
          <h2 className="h-lg max-w-[15ch] text-leaf">{t.title}</h2>
          {t.text && <p className="lead mt-2.5 max-w-[44ch] sm:mt-5">{t.text}</p>}
          <p className="mt-4 sm:mt-7 border-l-[3px] border-marigold pl-5"><b className="h-md block font-[650]" style={{ fontStretch: '88%', lineHeight: 1.15 }}>{t.need}</b><span className="text-soft">still needed for {t.name}</span></p>
        </div>
        <Reckoner t={t} className="card-in rounded-3xl p-4.5 sm:p-9">{(each, crowd) => <div className="mt-3"><Share dark path={`/missions/${t.slug}`} text={`If ${crowd} people give just ${inr(each, true)} each, ${t.name}'s treatment is fully paid for. Will you be one of them?`} /></div>}</Reckoner>
      </div>
    </section>
  )
}
