import { getContent } from '@/lib/content'
import local from '@/lib/photo-sizes.json'
import type { Content, Photo as Shot } from '@/lib/types'
import { Pic } from './ui'

/** Width divided by height, known for bundled photos and for everything uploaded in the admin. */
export function ratio(c: Content, src: string): number | null {
  const s = c.photoSizes?.[src] ?? (local as unknown as Record<string, [number, number]>)[src]
  return s ? s[0] / s[1] : null
}
const box = (r: number | null) => ({ '--r': r ?? 4 / 3 }) as React.CSSProperties
/** Without a known size the whole photo is fitted inside instead, so nothing is ever cut. */
const fit = (r: number | null) => (r ? '' : '!object-contain')

/** One photo in its own shape. `maxH` (rem) keeps tall ones from filling the screen. `fold` (rem) is what else must fit on the screen with it. */
export async function Photo({ src, alt = '', sizes, eager, only, maxH = 60, fold, className = '', children }: { src?: string; alt?: string; sizes?: string; eager?: boolean; only?: 'phone' | 'wide'; maxH?: number; fold?: number; className?: string; children?: React.ReactNode }) {
  if (!src) return null
  const r = ratio(await getContent(), src), tall = fold ? `min(${maxH}rem, max(17rem, 100svh - ${fold}rem))` : `${maxH}rem`
  return <div className={`photo relative w-full overflow-hidden rounded-2xl bg-mist ${className}`} style={{ aspectRatio: r ?? 4 / 3, maxWidth: `calc(${tall} * ${(r ?? 4 / 3).toFixed(4)})` }}><Pic src={src} alt={alt} sizes={sizes} eager={eager} only={only} className={fit(r)} />{children}</div>
}
/** Several photos at one height, all of them whole. */
export async function PhotoRow({ photos, eager, sizes = '(min-width:1024px) 40vw, (min-width:640px) 80vw, 63vw', className = '' }: { photos: Shot[]; eager?: boolean; sizes?: string; className?: string }) {
  const c = await getContent(), list = photos.filter((p) => p.image)
  if (!list.length) return null
  return <div className={`photo-row ${list.length > 1 ? 'many' : ''} ${className}`}>{list.map((p, i) => { const r = ratio(c, p.image); return <div key={i} style={box(r)} className="photo relative overflow-hidden rounded-2xl bg-mist"><Pic src={p.image} alt={p.imageAlt} sizes={sizes} eager={eager} className={fit(r)} /></div> })}</div>
}

/** The awareness ribbon from the foundation's logo, drawn as one long loop. */
export const Ribbon = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 1440 620" preserveAspectRatio="xMaxYMid slice" className={className} fill="none" aria-hidden><path pathLength={1} className="draw" d="M-60 600C330 560 690 420 880 210 990 90 1170 10 1245 110c80 118-95 215-255 150C730 160 640 20 590-140" stroke="currentColor" strokeWidth="64" strokeLinecap="round" /></svg>
)
const TONE = { leaf: 'bg-mist text-leaf', gold: 'bg-[color-mix(in_oklab,var(--marigold)_17%,white)] text-marigold', ribbon: 'bg-[color-mix(in_oklab,var(--ribbon)_9%,white)] text-ribbon' }

/** How every inner page begins: the words, then the photos, whole, resting on the edge of the coloured band. */
export async function PageTop({ title, intro, photos = [], tone = 'leaf', children }: { title: string; intro?: string; photos?: Shot[]; tone?: keyof typeof TONE; children?: React.ReactNode }) {
  const c = await getContent(), list = (photos ?? []).filter((p) => p.image).slice(0, 4), wide = list.reduce((n, p) => n + (ratio(c, p.image) ?? 4 / 3), 0)
  const words = (row: boolean) => (
    <div className={row ? 'enter grid text-ink gap-x-16 gap-y-3 sm:gap-y-5 lg:grid-cols-[1.05fr_1fr] lg:items-end' : 'enter self-center text-ink'}>
      <h1 className="h-xl max-w-[16ch] text-leaf">{title}</h1>
      <div>{intro && <p className={`lead max-w-[54ch] text-ink ${row ? '' : 'mt-3 sm:mt-5'}`}>{intro}</p>}{children && <div className="mt-4 sm:mt-6 flex flex-wrap gap-3">{children}</div>}</div>
    </div>
  )
  // On phones an upright photo stands beside the words, whole, instead of filling a screen of its own.
  const beside = list.length === 1 && (ratio(c, list[0].image) ?? 4 / 3) < 1.15
  const art = <Ribbon className="pointer-events-none absolute inset-0 -z-10 size-full opacity-[.13] max-sm:hidden" />
  if (wide >= 2.6) return (
    <header>
      <div className={`relative isolate overflow-hidden ${TONE[tone]}`}>{art}<div className="wrap pt-7 pb-36 sm:pt-12 sm:pb-52 lg:pt-9 lg:pb-62">{words(true)}</div></div>
      <div className="wrap rise relative -mt-31 pb-7 sm:-mt-42 sm:pb-12 lg:-mt-52"><PhotoRow photos={list} eager /></div>
    </header>
  )
  return (
    <header className={`relative isolate overflow-hidden ${TONE[tone]}`}>{art}
      <div className={`wrap grid gap-x-10 gap-y-5 py-7 sm:gap-10 sm:py-12 ${beside ? 'max-sm:grid-cols-[1fr_40%] max-sm:items-center max-sm:gap-x-4' : ''} ${list.length ? 'lg:grid-cols-[1fr_1.15fr] lg:gap-16' : ''}`}>{words(!list.length)}
        {list.length === 1 ? <Photo src={list[0].image} alt={list[0].imageAlt} eager maxH={32} fold={14} sizes="(min-width:1024px) 52vw, 100vw" className="rise lg:justify-self-end" /> : list.length > 1 && <PhotoRow photos={list} eager className="rise self-center" />}
      </div>
    </header>
  )
}
