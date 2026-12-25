import Link from 'next/link'
import { Footer } from '@/components/site/Footer'
import { Header } from '@/components/site/Header'
import { WhatsApp } from '@/components/site/icons'
import { Live } from '@/components/site/Live'
import { MissionCard } from '@/components/site/Mission'
import { MissionPopup } from '@/components/site/MissionPopup'
import { ratio } from '@/components/site/photo'
import { PageFade } from '@/components/site/Motion'
import { GiveDialog } from '@/components/site/GiveDialog'
import { Permission } from '@/components/site/Permission'
import { Ticker } from '@/components/site/Ticker'
import { getContent } from '@/lib/content'
import { absolute, siteUrl } from '@/lib/format'
import { gifts, giveData, wallData } from '@/lib/give'
import { spotlight } from '@/lib/missions'
import { together } from '@/lib/together'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const c = await getContent()
  const { site, menu } = c, mission = spotlight(c)
  const lines = [...(site.noticeOn && site.noticeText ? [{ text: site.noticeText, href: site.noticeLink }] : []), ...site.tickerLines]
  const org = { '@context': 'https://schema.org', '@type': 'NGO', name: site.name, alternateName: site.nameLocal, slogan: site.tagline, url: siteUrl, logo: absolute(site.logo || '/'), description: site.seoText, email: site.email, telephone: site.phone, address: { '@type': 'PostalAddress', streetAddress: site.address, addressRegion: 'Karnataka', addressCountry: 'IN' }, sameAs: [site.instagram, site.youtube, site.facebook].filter(Boolean) }
  return (
    <>
      <a href="#main" className="btn btn-leaf fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">Skip to the content</a>
      {site.tickerOn && <Ticker gifts={gifts(c)} lines={lines} wall={wallData(c)} />}
      <Header site={site} menu={menu} mission={site.missionButton ? mission : null} />
      <main id="main">{children}</main>
      <Footer c={c} />
      {/* On phones, giving and asking are always one thumb away. */}
      <aside aria-label="Give or ask us" className="phone-bar float-help no-print fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-white p-2.5 pb-[max(.625rem,env(safe-area-inset-bottom))] sm:hidden">
        <Link href={menu.donateLink || '/donate'} className="btn btn-give !min-h-12 flex-1 !px-2">{menu.donateLabel || 'Donate'}</Link>
        {site.whatsapp && <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn btn-wa !min-h-12 flex-1 !px-2"><WhatsApp className="-mt-1 size-6 text-[#25d366]" />WhatsApp</a>}
      </aside>
      {site.whatsapp && <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="Message us on WhatsApp" className="float-help no-print fixed right-6 bottom-6 z-30 hidden size-14 place-items-center rounded-full bg-[#25d366] text-white shadow-lg transition-transform hover:scale-105 sm:grid"><WhatsApp className="size-8" /></a>}
      {mission && site.missionCard && <MissionCard m={mission} popup={!!site.missionPopup} />}
      {mission && site.missionPopup && <MissionPopup m={mission} t={together(c, c.campaigns.find((k) => k.slug === mission.slug))} ratio={ratio(c, mission.image)} />}
      <GiveDialog g={giveData(c)} />
      <Permission on={!!site.permissionOn} text={site.permissionText} />
      <PageFade />
      <Live builtAt={c.builtAt ?? 0} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, '\\u003c') }} />
    </>
  )
}
