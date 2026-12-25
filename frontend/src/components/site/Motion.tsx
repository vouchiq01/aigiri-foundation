'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** A soft fade between pages. The first page is shown at once. */
export function PageFade() {
  const path = usePathname(), last = useRef(path)
  useLayoutEffect(() => {
    if (last.current === path) return
    last.current = path
    if (!calm()) document.getElementById('main')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' })
  }, [path])
  return null
}

/** Runs once, when the element is first on the screen. */
function useSeen(ref: React.RefObject<HTMLElement | null>, run: () => (() => void) | void, key: string) {
  useEffect(() => {
    const el = ref.current
    if (!el || calm()) return
    let stop: (() => void) | void
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); stop = run() } }, { threshold: 0.6 })
    io.observe(el)
    return () => { io.disconnect(); stop?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}

/** Counts up to an amount already written as text, like "₹5 crore" or "₹1,25,000". The page itself always holds the real figure. */
export function CountUp({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [now, setNow] = useState<string | null>(null)
  useSeen(ref, () => {
    const m = text.match(/[\d,.]*\d/)
    if (!m) return
    const end = Number(m[0].replace(/,/g, '')), places = / /.test(text) ? Math.max(1, m[0].split('.')[1]?.length ?? 0) : 0
    let id = 0, start = 0
    const tick = (t: number) => {
      start ||= t
      const p = Math.min(1, (t - start) / 1400), v = end * (1 - (1 - p) ** 4)
      setNow(p < 1 ? text.replace(m[0], v.toLocaleString('en-IN', { minimumFractionDigits: places, maximumFractionDigits: places })) : null)
      if (p < 1) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(id); setNow(null) }
  }, text)
  return <span ref={ref} className="tabular-nums"><span className="sr-only">{text}</span><span aria-hidden>{now ?? text}</span></span>
}

/** The filled part of a progress bar. */
export function Fill({ pct }: { pct: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useSeen(ref, () => { ref.current?.animate([{ clipPath: 'inset(0 100% 0 0 round 99px)' }, { clipPath: 'inset(0 0 0 0 round 99px)' }], { duration: 1400, easing: 'cubic-bezier(.2,.7,.2,1)' }) }, String(pct))
  return <div ref={ref} className="h-full rounded-full bg-marigold" style={{ width: `${Math.max(pct, 1.5)}%` }} />
}

/** Marigold petals, once, after someone gives. */
export const Petals = () => (
  <div className="petals pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
    {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 5) % 97}%`, '--wait': `${(i * 7) % 10 * 0.13}s`, '--fall': `${2.6 + (i * 5) % 7 * 0.22}s`, '--sway': `${(i % 2 ? 1 : -1) * (1.5 + i % 3)}rem`, '--turn': `${(i % 2 ? 1 : -1) * (160 + i * 23)}deg` } as React.CSSProperties} />)}
  </div>
)
