import type { Metadata } from 'next'
import { WhatsApp } from '@/components/site/icons'
import { SiteForm } from '@/components/site/SiteForm'
import { PageTop } from '@/components/site/photo'
import { More } from '@/components/site/ui'
import { getContent } from '@/lib/content'
import { WHO } from '@/lib/forms'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: 'Contact', description: pages.contactIntro } }
export default async function Contact() {
  const { site, pages } = await getContent()
  const row = 'border-b border-line py-2.5 sm:py-5'
  return (
    <>
      <PageTop title={pages.contactTitle} intro={pages.contactIntro} photos={pages.contactPhotos} />
      <div className="tone tone-cream wrap band grid gap-8 sm:gap-14 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div>
          {site.whatsapp && <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn btn-wa mb-4 w-full sm:mb-8"><WhatsApp className="-mt-1 size-6 text-[#25d366]" />Message us on WhatsApp</a>}
          <dl className="border-t border-line">
            {site.phone && <div className={row}><dt className="text-soft">Phone</dt><dd className="h-md font-[640]"><a href={`tel:${site.phone.replace(/\s/g, '')}`} className="-my-2 inline-block py-2 hover:text-ribbon">{site.phone}</a></dd></div>}
            {site.email && <div className={row}><dt className="text-soft">Email</dt><dd className="font-semibold break-words"><a href={`mailto:${site.email}`} className="-my-2 inline-block py-2 hover:text-ribbon">{site.email}</a></dd></div>}
            {site.address && <div className={row}><dt className="text-soft">Address</dt><dd className="font-semibold">{site.address}</dd>{site.mapUrl && <dd className="mt-1"><More href={site.mapUrl}>Open in Google Maps</More></dd>}</div>}
          </dl>
        </div>
        <section><h2 className="h-lg mb-4 sm:mb-8">Write to us</h2><SiteForm type="contact" button="Send message" done="We will reply as soon as we can." fields={[...WHO, { name: 'subject', label: 'What is it about?', optional: true }, { name: 'message', label: 'Message', as: 'textarea' }]} /></section>
      </div>
    </>
  )
}
