'use client'
import { Play, X } from 'lucide-react'
import { Img } from './Img'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { allowed, listen } from '@/lib/permission'
import type { Video } from '@/lib/video'
import { Instagram, YouTube } from './icons'

/**
 * The video itself. Instagram reports how tall its post is only when it can really be shown. Until then, and for
 * accounts that do not allow their posts on other websites, a button to the post stands in its place.
 */
function Player({ v, title, poster, asked = false }: { v: Video; title: string; poster?: string; asked?: boolean }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(0)
  const may = useSyncExternalStore(listen, allowed, () => false) || asked // Instagram sets its own cookies: not before a yes, or a press on play
  useEffect(() => {
    if (v.provider !== 'instagram') return
    const hear = (e: MessageEvent) => {
      if (e.origin !== 'https://www.instagram.com' || e.source !== ref.current?.contentWindow) return
      try { const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data, h = Number(d?.details?.height); if (d?.type === 'MEASURE' && h > 200 && h < 2000) setHeight(h) } catch { /* not a size */ }
    }
    addEventListener('message', hear)
    return () => removeEventListener('message', hear)
  }, [v.provider])
  if (v.provider === 'instagram') return (
    <div className={`relative overflow-hidden rounded-2xl ${height ? 'bg-leaf' : 'max-sm:!h-auto sm:bg-leaf'}`} style={{ height: height || '34rem' }}>
      {may && <iframe ref={ref} src={v.embed} title={title} scrolling="no" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen inert={!height} className={`block size-full bg-white ${height ? '' : 'opacity-0 max-sm:absolute max-sm:inset-0'}`} />}
      {!height && <a href={v.href} target="_blank" rel="noopener noreferrer" className="group absolute inset-0 grid place-items-center text-white max-sm:hidden">
        {poster && <Img src={poster} alt="" fill sizes="(min-width:1024px) 30vw, 92vw" className="object-cover opacity-60" />}
        <span className="relative inline-flex min-h-12 items-center gap-3 rounded-full bg-white px-5 font-semibold text-ink shadow-lg transition-transform group-hover:scale-[1.03]"><span className="text-[#e4405f]"><Instagram /></span><span className="pt-0.5">Watch on Instagram</span></span>
      </a>}
      {!height && <a href={v.href} target="_blank" rel="noopener noreferrer" className="relative flex items-center gap-4 rounded-2xl bg-white p-3 text-ink ring-1 ring-line sm:hidden">
        <span className="relative w-24 shrink-0 overflow-hidden rounded-xl bg-mist">{poster ? <Img src={poster} alt="" width={120} height={150} sizes="7rem" className="block h-auto w-full" /> : <span className="block aspect-[4/5]" />}<span className="absolute inset-0 grid place-items-center"><span className="grid size-10 place-items-center rounded-full bg-white shadow-md"><Play className="ml-0.5 size-4.5 fill-current" aria-hidden /></span></span></span>
        <span className="min-w-0 flex-1 leading-snug"><b className="block font-semibold">{title}</b><span className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#e4405f]/10 px-3 pt-1.5 pb-1 text-base font-semibold"><span className="-mt-0.5 text-[#e4405f]"><Instagram className="size-4.5" /></span>Watch on Instagram</span></span>
      </a>}
    </div>
  )
  return <iframe src={v.embed} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className={`block w-full rounded-2xl bg-black ${v.tall ? 'aspect-[9/16]' : 'aspect-video'}`} />
}

/** A preview on the page. YouTube, and anything with a cover photo, waits for a press; an Instagram post without one shows itself. */
export function Clip({ v, title, cover, poster }: { v: Video; title: string; cover?: string; poster?: string }) {
  const [on, setOn] = useState(false)
  const pic = cover || v.thumb, Icon = v.provider === 'youtube' ? YouTube : Instagram
  return (
    <figure>
      {on || !pic ? <Player v={v} title={title} poster={cover || poster} asked={on} /> : (
        <button type="button" onClick={() => setOn(true)} aria-label={`Play video: ${title}`} className={`group relative block w-full overflow-hidden rounded-2xl bg-leaf ${v.tall ? 'aspect-[9/16]' : 'aspect-video'}`}>
          <Img src={pic} alt="" fill sizes="(min-width:1024px) 50vw, 92vw" className="object-cover transition-opacity duration-300 group-hover:opacity-85" />
          <span className="absolute inset-0 grid place-items-center"><span className="grid size-16 place-items-center rounded-full bg-marigold text-[#1c1503] transition-transform group-hover:scale-110"><Play className="ml-1 size-7 fill-current" aria-hidden /></span></span>
          <span className="absolute top-3 left-3 grid size-9 place-items-center rounded-lg bg-white" style={{ color: v.provider === 'youtube' ? '#ff0000' : '#e4405f' }}><Icon /></span>
        </button>
      )}
      <figcaption className={`mt-3 ${on || pic || v.provider !== 'instagram' ? '' : 'max-sm:sr-only'} leading-snug font-medium`}>{title}</figcaption>
    </figure>
  )
}

/** The button on a mission's photo. The video opens right there, over the page. */
export function Watch({ v, title, label, poster }: { v: Video; title: string; label: string; poster?: string }) {
  const [on, setOn] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (on) ref.current?.showModal() }, [on])
  return (
    <>
      <button type="button" onClick={() => setOn(true)} className="absolute right-3 bottom-3 z-10 inline-flex min-h-12 items-center gap-2.5 rounded-full bg-white py-1.5 pr-5 pl-1.5 font-semibold text-ink shadow-lg transition-transform hover:scale-[1.03]">
        <span className="grid size-9 place-items-center rounded-full bg-marigold text-[#1c1503]"><Play className="ml-0.5 size-4 fill-current" aria-hidden /></span><span className="pt-0.5">{label}</span>
      </button>
      <dialog ref={ref} onClose={() => setOn(false)} onClick={(e) => { if (e.target === ref.current) ref.current?.close() }} aria-label={title} className={`pop on-dark m-auto max-h-[96dvh] max-w-none overflow-y-auto bg-transparent text-white backdrop:bg-black/85 ${v.provider === 'instagram' ? 'w-[min(26rem,94vw)]' : v.tall ? 'w-[min(26rem,94vw,46dvh)]' : 'w-[min(1100px,94vw,(96dvh-4rem)*16/9)]'}`}>
        <button type="button" onClick={() => ref.current?.close()} aria-label="Close video" className="sticky top-0 z-10 mb-2 ml-auto grid size-11 place-items-center rounded-full bg-black/60 hover:bg-black"><X aria-hidden /></button>
        {on && <Player v={v} title={title} poster={poster} asked />}
      </dialog>
    </>
  )
}
