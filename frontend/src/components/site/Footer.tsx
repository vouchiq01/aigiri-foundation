import NextImage from 'next/image'
import type { Content } from '@/lib/types'
import { Facebook, Instagram, WhatsApp, YouTube } from './icons'
import { To } from './ui'

export function Footer({ c }: { c: Content }) {
  const { site, menu } = c
  const socials = [['Instagram', site.instagram, Instagram], ['YouTube', site.youtube, YouTube], ['Facebook', site.facebook, Facebook], ['WhatsApp', site.whatsapp && `https://wa.me/${site.whatsapp}`, WhatsApp]] as const
  return (
    <footer className="on-dark no-print overflow-hidden bg-night text-white">
      <div className="wrap grid gap-12 pt-16 pb-10 md:grid-cols-[1.2fr_1.3fr_1fr]">
        <div>
          {site.logo && <NextImage src={site.logo} alt="" width={96} height={96} className="size-24 rounded-full bg-white p-1.5" />}
          <p className="mt-5 max-w-[36ch] text-white/80">{site.about}</p>
          <div className="mt-5 flex gap-2">
            {socials.map(([name, href, Icon]) => href && <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} className="grid size-11 place-items-center rounded-lg bg-white/10 hover:bg-white/20"><Icon /></a>)}
          </div>
        </div>
        <nav aria-label="Footer" className="columns-2 gap-8 [&>a]:block [&>a]:break-inside-avoid [&>a]:py-1.5">
          {menu.footer.map((l: any) => <To key={l.href + l.label} href={l.href} className="text-white/85 underline-offset-4 hover:text-white hover:underline">{l.label}</To>)}
        </nav>
        <address className="space-y-3 not-italic text-white/85">
          {site.phone && <p><a className="h-md font-[620] text-white hover:underline" style={{ fontStretch: '88%' }} href={`tel:${site.phone.replace(/\s/g, '')}`}>{site.phone}</a></p>}
          {site.email && <p><a className="break-words hover:underline" href={`mailto:${site.email}`}>{site.email}</a></p>}
          {site.address && <p>{site.address}</p>}
        </address>
      </div>
      {site.nameLocal && <p lang="kn" aria-hidden className="font-kannada wrap text-[clamp(3.5rem,14.5vw,13rem)] leading-[1.42] font-bold whitespace-nowrap text-white/[.07] select-none">{site.nameLocal}</p>}
      <div className="border-t border-white/15">
        <div className="wrap flex flex-wrap gap-x-6 gap-y-2 py-5 pb-24 text-base text-white/70 sm:pb-5">
          <p className="mr-auto">© {new Date().getFullYear()} {site.name}</p>
          {menu.legal.map((l: any) => <To key={l.href} href={l.href} className="hover:text-white hover:underline">{l.label}</To>)}
        </div>
      </div>
    </footer>
  )
}
