import Link from 'next/link'
import { Footer } from '@/components/site/Footer'
import { Header } from '@/components/site/Header'
import { WhatsApp } from '@/components/site/icons'
import { Live } from '@/components/site/Live'
import { getContent } from '@/lib/content'
import { absolute, siteUrl } from '@/lib/format'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const c = await getContent()
  const { site, menu } = c
  const org = { '@context': 'https://schema.org', '@type': 'NGO', name: site.name, alternateName: site.nameLocal, slogan: site.tagline, url: siteUrl, logo: absolute(site.logo || '/'), description: site.seoText, email: site.email, telephone: site.phone, address: { '@type': 'PostalAddress', streetAddress: site.address, addressRegion: 'Karnataka', addressCountry: 'IN' }, sameAs: [site.instagram, site.youtube, site.facebook].filter(Boolean) }
  return (
    <>
      <a href="#main" className="btn btn-leaf fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">Skip to the content</a>
      <Header site={site} menu={menu} />
      <main id="main">{children}</main>
      <Footer c={c} />
      {/* On phones, giving and asking are always one thumb away. */}
      <div className="float-help no-print fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-white p-2.5 pb-[max(.625rem,env(safe-area-inset-bottom))] sm:hidden">
        <Link href={menu.donateLink || '/donate'} className="btn btn-give !min-h-12 flex-1">{menu.donateLabel || 'Donate'}</Link>
        {site.whatsapp && <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn btn-leaf !min-h-12 flex-1"><WhatsApp className="-mt-1 size-5" />WhatsApp</a>}
      </div>
      {site.whatsapp && <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="Message us on WhatsApp" className="float-help no-print fixed right-6 bottom-6 z-30 hidden size-14 place-items-center rounded-full bg-leaf text-white shadow-lg ring-2 ring-white hover:scale-105 sm:grid"><WhatsApp className="size-7" /></a>}
      <Live builtAt={c.builtAt ?? 0} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, '\\u003c') }} />
    </>
  )
}
