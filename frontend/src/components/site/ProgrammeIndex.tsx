'use client'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import type { Programme } from '@/lib/types'
import { Pic } from './ui'

/** Eight programmes as one large index; the photo beside it follows the pointer or keyboard focus. */
export function ProgrammeIndex({ items }: { items: (Programme & { r: number | null })[] }) {
  const [on, setOn] = useState(0)
  return (
    <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      <ul className="border-t border-line">
        {items.map((p, i) => (
          <li key={p.id} className="border-b border-line">
            <Link href={`/programmes/${p.slug}`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} className="group grid grid-cols-[5.5rem_1fr_auto] items-center gap-4 py-4 sm:grid-cols-[7rem_1fr_auto] lg:grid-cols-[1fr_auto] lg:py-[1.15rem]">
              <span className="relative block aspect-[4/3] overflow-hidden rounded-lg lg:hidden"><Pic src={p.image} sizes="120px" /></span>
              <span>
                <span className="h-md block leading-tight font-[640] transition-[color,translate] duration-300 group-hover:translate-x-2 group-hover:text-ribbon" style={{ fontStretch: '88%' }}>{p.title}</span>
                <span className="mt-1 block text-base leading-snug text-soft">{p.summary}</span>
              </span>
              <ArrowRight className="size-6 text-ribbon transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <div className="hidden lg:block" aria-hidden>
        <div className="sticky top-28 grid items-start">{items.map((p, i) => <div key={p.id} className="relative col-start-1 row-start-1 max-h-[42rem] justify-self-end overflow-hidden rounded-2xl bg-mist transition-[opacity,scale] duration-500" style={{ opacity: i === on ? 1 : 0, scale: i === on ? 1 : 0.96, aspectRatio: p.r ?? 4 / 3, width: `min(100%, ${(42 * (p.r ?? 4 / 3)).toFixed(1)}rem)` }}><Pic src={p.image} sizes="40vw" className={p.r ? '' : '!object-contain'} /></div>)}</div>
      </div>
    </div>
  )
}
