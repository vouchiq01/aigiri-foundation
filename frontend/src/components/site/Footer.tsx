import { Mail, MapPin, Phone } from 'lucide-react'
import NextImage from 'next/image'
import type { Content } from '@/lib/types'
import { Facebook, Instagram, WhatsApp, YouTube } from './icons'
import { To } from './ui'

export function Footer({ c }: { c: Content }) {
  const { site, menu } = c
  const socials = [['WhatsApp', site.whatsapp && `https://wa.me/${site.whatsapp}`, WhatsApp, '#25d366'], ['Instagram', site.instagram, Instagram, '#e4405f'], ['YouTube', site.youtube, YouTube, '#ff0000'], ['Facebook', site.facebook, Facebook, '#0866ff']] as const
  const groups = new Map<string, any[]>()
  for (const l of menu.footer) { const k = l.group || 'Explore'; groups.set(k, [...(groups.get(k) ?? []), l]) }
  const contact = [[Phone, site.phone, site.phone && `tel:${site.phone.replace(/\s/g, '')}`], [Mail, site.email, `mailto:${site.email}`], [MapPin, site.address, site.mapUrl]] as const
  return (
    <footer className="no-print relative border-t-4 border-ribbon bg-mist">
      <div className="wrap grid gap-x-12 gap-y-6 pt-8 pb-6 sm:gap-y-12 sm:pt-14 sm:pb-12 lg:grid-cols-[1.35fr_2fr]">
        <div>
          <div className="flex items-center gap-4">
            {site.logo && <NextImage src={site.logo} alt="" width={76} height={76} className="size-19 max-sm:size-14 rounded-full bg-white p-1" />}
            <p className="pt-1 leading-tight"><b className="block text-[1.5rem] max-sm:text-[1.3rem] font-[680] tracking-tight" style={{ fontStretch: '92%' }}>{site.name}</b>{site.tagline && <span className="text-soft">{site.tagline}</span>}</p>
          </div>
          {site.about && <p className="mt-5 max-w-[44ch] text-[1.0625rem] max-sm:mt-3 max-sm:text-base max-sm:leading-normal leading-relaxed">{site.about}</p>}
          <ul className="mt-4 flex gap-2.5 sm:mt-6">
            {socials.map(([name, href, Icon, color]) => href && <li key={name}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={name} style={{ color }} className="grid size-12 place-items-center rounded-full bg-white ring-1 ring-line transition-shadow hover:shadow-md"><Icon className="size-6" /></a></li>)}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-5 sm:gap-x-8 sm:gap-y-10 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
          {[...groups].map(([name, links]) => (
            <nav key={name} aria-label={name} className="max-sm:last:odd:col-span-2 max-sm:last:odd:[&_ul]:columns-2 max-sm:[&_ul]:gap-x-5"><h2 className="text-[1.15rem] max-sm:text-[1.1rem] font-[680] text-leaf">{name}</h2>
              <ul className="mt-1 sm:mt-3">{links.map((l) => <li key={l.href + l.label} className="break-inside-avoid"><To href={l.href} className="block py-1.5 text-[1.0625rem] max-sm:py-[.7rem] max-sm:text-base leading-snug underline-offset-4 hover:text-ribbon hover:underline">{l.label}</To></li>)}</ul></nav>
          ))}
        </div>
        <address className="grid gap-4 rounded-2xl bg-white p-5 max-sm:gap-1.5 max-sm:p-4 not-italic ring-1 ring-line sm:grid-cols-3 sm:p-6 lg:col-span-2">
          {contact.map(([Icon, text, href], i) => text && <p key={i} className="flex items-start gap-3 leading-snug"><Icon className="mt-0.5 size-5 shrink-0 text-ribbon" aria-hidden />{href ? <a href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="-my-2.5 min-w-0 py-2.5 font-medium break-words underline-offset-4 hover:underline">{text}</a> : <span>{text}</span>}</p>)}
        </address>
      </div>
      <div className="border-t border-leaf/12">
        <div className="wrap flex flex-wrap gap-x-6 gap-y-2 py-3 pb-22 sm:py-5 max-sm:gap-y-0 text-base text-soft sm:pr-24 sm:pb-5">
          <p className="mr-auto max-sm:w-full max-sm:pb-1">© {new Date().getFullYear()} {site.name}. {site.nameLocal && <span lang="kn" className="font-kannada">{site.nameLocal}</span>}</p>
          {menu.legal.map((l: any) => <To key={l.href} href={l.href} className="hover:text-ink hover:underline max-sm:py-2.5">{l.label}</To>)}
        </div>
      </div>
    </footer>
  )
}
