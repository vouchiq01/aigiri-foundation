'use client'
import { ArrowRight, BookOpen, Cake, HandHeart, HeartHandshake, Images, Phone, Sprout, Users, X, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { Spotlight } from '@/lib/missions'
import { WhatsApp } from './icons'
import { Img } from './Img'

export type MenuLink = { label: string; href: string; sub?: MenuLink[] }
const ICONS: Record<string, LucideIcon> = { missions: HeartHandshake, programmes: Sprout, celebrate: Cake, about: Users, media: Images, stories: BookOpen, 'get-involved': HandHeart, contact: Phone }

/** The menu on phones and tablets: the child first, then every page one tap away without scrolling. */
export function PhoneMenu({ site, menu, links, mission, here, close }: { site: Record<string, any>; menu: Record<string, any>; links: MenuLink[]; mission: Spotlight | null; here: (href: string) => 'page' | undefined; close: () => void }) {
  const small = links.filter((l) => !l.sub?.length) // with an odd number, the last one takes the whole row
  return (
    <div className="flex min-h-full flex-col px-5 pt-3 pb-5" onClick={(e) => { if ((e.target as Element).closest('a')) close() }}>
      <div className="flex items-center gap-3">
        {site.logo && <Img src={site.logo} alt="" width={58} height={58} className="size-[3.1rem]" />}
        <p className="mr-auto pt-1 leading-tight"><b className="block text-[1.3rem] font-[680] tracking-tight" style={{ fontStretch: '92%' }}>{site.name}</b>{site.tagline && <span className="text-base text-soft">{site.tagline}</span>}</p>
        <button type="button" onClick={close} aria-label="Close menu" className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-line"><X aria-hidden /></button>
      </div>
      {mission && (
        <Link href={mission.href} className="mt-4 flex items-center gap-4 rounded-2xl bg-white p-3 ring-1 ring-line">
          {mission.image && <Img src={mission.image} alt="" width={96} height={96} sizes="5rem" className="h-auto w-18 shrink-0 rounded-xl" />}
          <span className="min-w-0 flex-1 leading-tight"><span className="flex items-center gap-2 text-base text-soft"><i className="live !bg-help" aria-hidden />{mission.title}</span><b className="mt-0.5 block text-[1.35rem] font-[660]" style={{ fontStretch: '88%' }}>{mission.name}</b>
            {mission.pct != null && <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line" aria-hidden><span className="block h-full rounded-full bg-marigold" style={{ width: `${mission.pct}%` }} /></span>}
            {mission.short && <span className="mt-1.5 block text-base">{mission.short}</span>}</span>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-help text-white"><ArrowRight className="size-5" aria-hidden /></span>
        </Link>
      )}
      <nav aria-label="Mobile" className="mt-4">
        <ul className="grid grid-cols-2 gap-2.5">{links.map((l) => {
          const Icon = ICONS[l.href.split('/')[1]?.split(/[?#]/)[0] ?? ''] ?? ArrowRight, sub = l.sub ?? []
          return (
            <li key={l.href + l.label} className={`rounded-2xl bg-white ring-1 ring-line ${sub.length || (l === small.at(-1) && small.length % 2) ? 'col-span-2' : ''}`}>
              <Link href={l.href} aria-current={here(l.href)} className="flex min-h-14 items-center gap-3 rounded-2xl px-3.5 pt-0.5 text-[1.15rem] font-semibold aria-[current=page]:bg-leaf aria-[current=page]:text-white"><span className="-mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-marigold/20 text-leaf in-aria-[current=page]:bg-marigold"><Icon className="size-5" aria-hidden /></span>{l.label}</Link>
              {sub.length > 0 && <ul className="grid grid-cols-2 gap-x-3 px-3.5 pt-1 pb-2">{sub.map((s) => <li key={s.href + s.label}><Link href={s.href} className="flex min-h-11 items-center text-base leading-tight text-soft">{s.label}</Link></li>)}</ul>}
            </li>
          )
        })}</ul>
      </nav>
      <div className="mt-auto flex gap-2.5 pt-5"><Link href={menu.donateLink || '/donate'} className="btn btn-give flex-1 !px-3">{menu.donateLabel || 'Donate'}</Link>{site.whatsapp && <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn btn-wa flex-1 !px-3"><WhatsApp className="-mt-1 size-6 text-[#25d366]" />WhatsApp</a>}</div>
    </div>
  )
}
