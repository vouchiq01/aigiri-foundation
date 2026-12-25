'use client'
import { Play, X } from 'lucide-react'
import NextImage from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { day } from '@/lib/format'
import { Instagram, YouTube } from './icons'

export interface FeedItem { id: string; provider: 'instagram' | 'youtube'; videoId?: string; title: string; credit?: string; href: string; thumb: string; at?: string; isVideo: boolean }

/** YouTube plays in place, and is only contacted after someone presses play. Instagram opens the original post. */
export function Feed({ items }: { items: FeedItem[] }) {
  const [play, setPlay] = useState<FeedItem | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (play) ref.current?.showModal() }, [play])
  // Only YouTube so far: wide tiles. Once Instagram joins, every tile is upright like the posts.
  const wide = items.every((i) => i.provider === 'youtube')
  const inner = (it: FeedItem) => {
    const Icon = it.provider === 'youtube' ? YouTube : Instagram
    return (
      <>
        <span className={`relative block overflow-hidden rounded-xl bg-leaf ${wide ? 'aspect-video' : 'aspect-[4/5]'}`}>
          {it.thumb && <NextImage src={it.thumb} alt="" fill sizes="(min-width:1024px) 25vw, 70vw" className={`object-cover transition-opacity duration-300 group-hover:opacity-85 ${!wide && it.provider === 'youtube' ? 'scale-[1.36]' : ''}`} />}
          {it.isVideo && <span className="absolute inset-0 grid place-items-center"><span className="grid size-16 place-items-center rounded-full bg-marigold text-[#1c1503] max-sm:size-12 transition-transform group-hover:scale-110"><Play className="ml-1 size-7 fill-current max-sm:size-5" aria-hidden /></span></span>}
          <span className="absolute top-3 left-3 grid size-9 place-items-center rounded-lg bg-white" style={{ color: it.provider === 'youtube' ? '#ff0000' : '#e4405f' }}><Icon /></span>
        </span>
        <span className="mt-2 line-clamp-3 sm:mt-3 leading-snug font-medium">{it.title || 'See the post'}</span>
        {(it.credit || it.at) && <span className="mt-1 block text-base text-soft">{it.credit ? `By ${it.credit}` : day(it.at!)}</span>}
      </>
    )
  }
  return (
    <>
      <ul className={`snap-row max-lg:-mx-5 max-lg:px-5 lg:grid lg:gap-x-5 lg:gap-y-10 lg:overflow-visible ${wide ? (items.length <= 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3') : 'lg:grid-cols-4'}`}>
        {items.map((it) => (
          <li key={it.id} className={wide ? 'max-sm:w-[68vw] sm:max-lg:w-[84vw] max-lg:max-w-[26rem]' : 'max-sm:w-[46vw] sm:max-lg:w-[68vw] max-lg:max-w-[19rem]'}>
            {it.videoId ? <button type="button" onClick={() => setPlay(it)} className="group block w-full text-left"><span className="sr-only">Play video: </span>{inner(it)}</button>
              : <a href={it.href} target="_blank" rel="noopener noreferrer" className="group block">{inner(it)}</a>}
          </li>
        ))}
      </ul>
      <dialog ref={ref} onClose={() => setPlay(null)} onClick={(e) => { if (e.target === ref.current) ref.current?.close() }} aria-label="Video" className="pop on-dark m-auto w-[min(1100px,94vw)] max-w-none bg-transparent text-white backdrop:bg-black/85">
        <button type="button" onClick={() => ref.current?.close()} aria-label="Close video" className="mb-2 ml-auto grid size-11 place-items-center rounded-md hover:bg-white/15"><X aria-hidden /></button>
        {play && <iframe className="aspect-video max-h-[80dvh] w-full rounded-xl bg-black" src={`https://www.youtube-nocookie.com/embed/${play.videoId}?autoplay=1&rel=0`} title={play.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />}
      </dialog>
    </>
  )
}
