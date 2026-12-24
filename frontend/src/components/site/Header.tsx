'use client'
import { ArrowRight, Menu, X } from 'lucide-react'
import NextImage from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

export function Header({ site, menu }: { site: Record<string, any>; menu: Record<string, any> }) {
  const path = usePathname()
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => { dialog.current?.close() }, [path])
  const here = (href: string) => (path === href || (href !== '/' && path.startsWith(href + '/')) ? 'page' : undefined)
  const links = menu.header as { label: string; href: string }[]
  return (
    <>
      {site.noticeOn && site.noticeText && (
        <div className="on-dark no-print bg-ribbon text-white">
          <p className="wrap flex flex-wrap items-center justify-center gap-x-3 py-2 text-center text-base leading-snug">
            {site.noticeText}
            {site.noticeLink && <Link href={site.noticeLink} className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">{site.noticeLinkLabel || 'Read more'}<ArrowRight className="size-4" aria-hidden /></Link>}
          </p>
        </div>
      )}
      <header className="no-print sticky top-0 z-40 border-b border-line bg-white">
        <div className="wrap flex h-[4.75rem] items-center gap-4">
          <Link href="/" className="mr-auto flex items-center gap-3" aria-label={`${site.name}, home`}>
            {site.logo && <NextImage src={site.logo} alt="" width={58} height={58} className="size-[3.6rem]" />}
            <span className="pt-1 leading-none">
              <b className="block text-[1.35rem] font-[680] tracking-tight" style={{ fontStretch: '92%' }}>{site.name}</b>
              {site.nameLocal && <span lang="kn" className="font-kannada mt-1 block text-[.95rem] leading-[1.35] text-soft">{site.nameLocal}</span>}
            </span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 xl:flex">
            {links.map((l) => <Link key={l.href + l.label} href={l.href} aria-current={here(l.href)} className="rounded-md px-3 pt-2.5 pb-1.5 font-medium decoration-marigold decoration-[3px] underline-offset-8 hover:underline aria-[current=page]:underline">{l.label}</Link>)}
          </nav>
          <Link href={menu.donateLink || '/donate'} className="btn btn-give !min-h-11 !px-5 max-sm:hidden">{menu.donateLabel || 'Donate'}</Link>
          <button type="button" onClick={() => { dialog.current?.showModal(); setOpen(true) }} aria-expanded={open} aria-label="Open menu" className="grid size-11 place-items-center rounded-md hover:bg-mist xl:hidden"><Menu aria-hidden /></button>
        </div>
      </header>
      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label="Menu" className="on-dark m-0 h-dvh max-h-none w-full max-w-none bg-leaf text-white backdrop:bg-black/50 sm:ml-auto sm:max-w-md">
        <div className="flex min-h-full flex-col px-6 py-5">
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close menu" className="ml-auto grid size-11 place-items-center rounded-md hover:bg-white/10"><X aria-hidden /></button>
          <nav aria-label="Mobile" className="mt-4 flex flex-col">
            {links.map((l) => <Link key={l.href + l.label} href={l.href} aria-current={here(l.href)} onClick={() => dialog.current?.close()} className="h-md border-b border-white/15 py-4 font-[620] aria-[current=page]:text-marigold" style={{ fontStretch: '88%' }}>{l.label}</Link>)}
          </nav>
          <Link href={menu.donateLink || '/donate'} onClick={() => dialog.current?.close()} className="btn btn-give mt-8">{menu.donateLabel || 'Donate'}</Link>
        </div>
      </dialog>
    </>
  )
}
