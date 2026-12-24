'use client'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import NextImage from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pic } from './ui'

interface Item { id: string; image: string; imageAlt: string; caption: string; category?: string }

export function Lightbox({ items, at, setAt }: { items: Item[]; at: number | null; setAt: (n: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const go = useCallback((d: number) => { if (at !== null) setAt((at + d + items.length) % items.length) }, [at, items.length, setAt])
  useEffect(() => { const d = ref.current; if (at !== null && !d?.open) d?.showModal(); if (at === null && d?.open) d.close() }, [at])
  const it = at !== null ? items[at] : null
  return (
    <dialog ref={ref} onClose={() => setAt(null)} onClick={(e) => { if (e.target === ref.current) setAt(null) }} onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }} aria-label="Photo" className="on-dark m-0 h-dvh max-h-none w-full max-w-none bg-night/95 text-white">
      {it && (
        <div className="grid h-full grid-rows-[auto_1fr_auto] p-3 sm:p-6">
          <button type="button" onClick={() => setAt(null)} aria-label="Close" className="ml-auto grid size-11 place-items-center rounded-md hover:bg-white/15"><X aria-hidden /></button>
          <div className="relative min-h-0"><NextImage key={it.id} src={it.image} alt={it.imageAlt || it.caption} fill sizes="100vw" className="object-contain" /></div>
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
const Tile = ({ it, onClick, className, sizes }: { it: Item; onClick: () => void; className: string; sizes: string }) => (
  <button type="button" onClick={onClick} className={`group relative block overflow-hidden rounded-xl bg-mist text-left text-white ${className}`}>
    <Pic src={it.image} alt={it.imageAlt || it.caption} sizes={sizes} className="transition-transform duration-700 group-hover:scale-[1.04]" />
    <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-4 pt-12 pb-2.5 text-base leading-snug font-medium">{it.caption}</span>
  </button>
)
// A repeating pattern of tall, wide and square tiles that always closes to a clean edge every seven photos.
const SPAN = ['lg:col-span-2 lg:row-span-2', 'lg:row-span-2', '', '', '', '', 'lg:col-span-2']
export function Moments({ items }: { items: Item[] }) {
  const [at, setAt] = useState<number | null>(null)
  return (
    <>
      <div className="snap-row max-lg:-mx-5 max-lg:px-5 lg:grid lg:auto-rows-[15.5rem] lg:grid-cols-4 lg:overflow-visible">
        {items.slice(0, 7).map((it, i) => <Tile key={it.id} it={it} onClick={() => setAt(i)} sizes="(min-width:1024px) 40vw, 78vw" className={`max-lg:h-[24rem] max-lg:w-[78vw] max-lg:max-w-sm ${items.length >= 7 ? SPAN[i] : ''}`} />)}
      </div>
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
      <div className="flex flex-wrap gap-2" role="group" aria-label="Albums">
        {['', ...present].map((k) => <button key={k} type="button" aria-pressed={album === k} onClick={() => setAlbum(k)} className="min-h-11 rounded-lg px-4 pt-1 font-medium ring-[1.5px] ring-line ring-inset hover:bg-mist aria-pressed:bg-leaf aria-pressed:text-white aria-pressed:ring-leaf">{k ? ALBUMS[k] : 'All photos'}</button>)}
      </div>
      <div className="mt-8 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[17rem] sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((it, i) => <Tile key={it.id} it={it} onClick={() => setAt(i)} sizes="(min-width:1024px) 25vw, 50vw" className="" />)}
      </div>
      <Lightbox items={shown} at={at} setAt={setAt} />
    </>
  )
}
