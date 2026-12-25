'use client'
import { ArrowRight, ChevronDown, Menu } from 'lucide-react'
import { Img } from './Img'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { Spotlight } from '@/lib/missions'
import { MissionPill } from './Mission'
import { type MenuLink, PhoneMenu } from './PhoneMenu'

export function Header({ site, menu, mission }: { site: Record<string, any>; menu: Record<string, any>; mission: Spotlight | null }) {
  const path = usePathname()
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => { dialog.current?.close() }, [path])
  const here = (href: string) => (path === href || (href !== '/' && path.startsWith(href + '/')) ? 'page' : undefined)
  const links = menu.header as MenuLink[]
  // After choosing, let go of the link so its list closes.
  const leave = () => (document.activeElement as HTMLElement | null)?.blur()
  return (
    <>
      {!site.tickerOn && site.noticeOn && site.noticeText && (
        <div className="on-dark no-print bg-ribbon text-white">
          <p className="wrap flex flex-wrap items-center justify-center gap-x-3 py-2 text-center text-base leading-snug">
            {site.noticeText}
            {site.noticeLink && <Link href={site.noticeLink} className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">{site.noticeLinkLabel || 'Read more'}<ArrowRight className="size-4" aria-hidden /></Link>}
          </p>
        </div>
      )}
      <header className="site-head no-print sticky top-0 z-40 border-b border-line bg-white">
        <div className="wrap flex h-16 items-center sm:h-[4.75rem] gap-4">
          <Link href="/" className="mr-auto flex items-center gap-3">
            {site.logo && <Img src={site.logo} alt="" width={58} height={58} className="size-[3.1rem] sm:size-[3.6rem]" />}
            <span className="pt-1 leading-none">
              <b className="block text-[1.35rem] font-[680] tracking-tight" style={{ fontStretch: '92%' }}>{site.name}</b>
              {site.nameLocal && <span lang="kn" className="font-kannada mt-1 block text-[.95rem] leading-[1.35] text-soft">{site.nameLocal}</span>}
              <span className="sr-only">, home</span>
            </span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
            {links.map((l) => (
              <div key={l.href + l.label} className="group relative">
                <Link href={l.href} onClick={leave} aria-current={here(l.href)} className="nav-link flex items-center gap-1 px-3 pt-2.5 pb-1.5 font-medium">{l.label}{!!l.sub?.length && <ChevronDown className="-mt-0.5 size-4 transition-transform group-hover:rotate-180" aria-hidden />}</Link>
                {!!l.sub?.length && (
                  <div className="invisible absolute top-full left-0 translate-y-2 pt-3 opacity-0 transition-all duration-200 group-focus-within:translate-y-0 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <ul className="min-w-64 rounded-xl bg-white p-2 shadow-[0_24px_50px_-18px_rgb(18_56_43/.4)] ring-1 ring-line">{l.sub.map((s) => <li key={s.href + s.label}><Link href={s.href} onClick={leave} className="block rounded-lg px-4 pt-2.5 pb-2 font-medium hover:bg-mist">{s.label}</Link></li>)}</ul>
                  </div>
                )}
              </div>
            ))}
          </nav>
          {mission && <MissionPill m={mission} />}
          <Link href={menu.donateLink || '/donate'} className="btn btn-give !min-h-11 !px-5 max-sm:hidden">{menu.donateLabel || 'Donate'}</Link>
          <button type="button" onClick={() => { dialog.current?.showModal(); setOpen(true) }} aria-expanded={open} aria-label="Open menu" className="grid size-11 place-items-center rounded-md hover:bg-mist xl:hidden"><Menu aria-hidden /></button>
        </div>
      </header>
      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label="Menu" className="drawer m-0 ml-auto h-dvh max-h-none w-full max-w-none bg-[color-mix(in_oklab,var(--marigold)_9%,white)] text-ink backdrop:bg-black/50 sm:max-w-md">
        <PhoneMenu site={site} menu={menu} links={links} mission={mission} here={here} close={() => dialog.current?.close()} />
      </dialog>
    </>
  )
}
