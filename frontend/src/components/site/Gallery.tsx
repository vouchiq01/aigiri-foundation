'use client'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Img } from './Img'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pic } from './ui'

interface Item { id: string; image: string; imageAlt: string; caption: string; category?: string; r: number | null }

export function Lightbox({ items, at, setAt }: { items: Item[]; at: number | null; setAt: (n: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const go = useCallback((d: number) => { if (at !== null) setAt((at + d + items.length) % items.length) }, [at, items.length, setAt])
  useEffect(() => { const d = ref.current; if (at !== null && !d?.open) d?.showModal(); if (at === null && d?.open) d.close() }, [at])
  const it = at !== null ? items[at] : null
  return (
    <dialog ref={ref} onClose={() => setAt(null)} onClick={(e) => { if (e.target === ref.current) setAt(null) }} onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }} aria-label="Photo" className="pop on-dark m-0 h-dvh max-h-none w-full max-w-none bg-night/95 text-white">
      {it && (
        <div className="grid h-full grid-rows-[auto_1fr_auto] p-3 sm:p-6">
          <button type="button" onClick={() => setAt(null)} aria-label="Close" className="ml-auto grid size-11 place-items-center rounded-md hover:bg-white/15"><X aria-hidden /></button>
          <div className="relative min-h-0"><Img key={it.id} src={it.image} alt={it.imageAlt || it.caption} fill sizes="100vw" plain className="swap object-contain" /></div>
          <div className="flex items-center justify-center gap-4 pt-4">
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="grid size-11 place-items-center rounded-md hover:bg-white/15"><ChevronLeft aria-hidden /></button>
            <p className="min-w-40 text-center" aria-live="polite">{it.caption}</p>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="grid size-11 place-items-center rounded-md hover:bg-white/15"><ChevronRight aria-hidden /></button>
          </div>
        </div>
      )}
    </dialog>
  )
}
/** Every tile keeps the shape of its photo. */
const Tile = ({ it, onClick, className = '', sizes }: { it: Item; onClick: () => void; className?: string; sizes: string }) => (
  <button type="button" onClick={onClick} style={{ '--r': it.r ?? 4 / 3 } as React.CSSProperties} className={`group relative block overflow-hidden rounded-xl bg-mist text-left text-white ${className}`}>
    <Pic src={it.image} alt={it.imageAlt || it.caption} sizes={sizes} className={it.r ? '' : '!object-contain'} />
    <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-4 pt-12 pb-2.5 text-base leading-snug font-medium transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100">{it.caption}</span>
  </button>
)
export function Moments({ items }: { items: Item[] }) {
  const [at, setAt] = useState<number | null>(null)
  return (
    <>
      <div className="snap-row photo-wrap-lg max-lg:-mx-5 max-lg:px-5">{items.slice(0, 8).map((it, i) => <Tile key={it.id} it={it} onClick={() => setAt(i)} sizes="(min-width:1024px) 40vw, (min-width:640px) 78vw, 60vw" className="max-sm:h-[14rem] sm:max-lg:h-[20rem]" />)}</div>
      <Lightbox items={items} at={at} setAt={setAt} />
    </>
  )
}
const ALBUMS: Record<string, string> = { children: 'Children', health: 'Health', animals: 'Animals', earth: 'Nature', values: 'Yoga and Gita', community: 'Community' }
export function Albums({ items }: { items: Item[] }) {
  const [album, setAlbum] = useState('')
  const [at, setAt] = useState<number | null>(null)
  const shown = items.filter((i) => !album || i.category === album)
  const present = Object.keys(ALBUMS).filter((k) => items.some((i) => i.category === k))
  return (
    <>
      <div className="flex flex-wrap gap-2 max-sm:-mx-5 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-5 max-sm:py-0.5 max-sm:[scrollbar-width:none]" role="group" aria-label="Albums">
        {['', ...present].map((k) => <button key={k} type="button" aria-pressed={album === k} onClick={() => setAlbum(k)} className="min-h-11 rounded-lg shrink-0 bg-white px-4 max-sm:px-3.5 pt-1 font-medium ring-[1.5px] ring-line ring-inset hover:bg-mist aria-pressed:bg-leaf aria-pressed:text-white aria-pressed:ring-leaf">{k ? ALBUMS[k] : 'All photos'}</button>)}
      </div>
      <div key={album} className="swap mt-4 columns-2 sm:mt-8 gap-3 sm:gap-4 md:columns-3 lg:columns-4">
        {shown.map((it, i) => <Tile key={it.id} it={it} onClick={() => setAt(i)} sizes="(min-width:1024px) 25vw, 50vw" className="tile mb-3 w-full break-inside-avoid sm:mb-4" />)}
      </div>
      <Lightbox items={shown} at={at} setAt={setAt} />
    </>
  )
}
