import type { Metadata } from 'next'
import { SiteForm } from '@/components/site/SiteForm'
import { PageTop } from '@/components/site/photo'
import { More } from '@/components/site/ui'
import { getContent } from '@/lib/content'
import { WHO } from '@/lib/forms'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: 'Get involved', description: pages.involvedIntro } }
export default async function GetInvolved() {
  const { pages, home } = await getContent()
  return (
    <>
      <PageTop title={pages.involvedTitle} intro={pages.involvedIntro} photos={pages.involvedPhotos} tone="gold" />
      <div className="tone tone-lilac wrap band grid gap-14 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <ul className="border-t border-line">{home.ways.filter((w: any) => w.link !== '/get-involved').map((w: any, i: number) => <li key={i} className="border-b border-line py-7"><h2 className="h-md">{w.title}</h2><p className="mt-2 text-soft">{w.text}</p><More href={w.link} className="mt-3">{w.linkLabel}</More></li>)}</ul>
        <section id="volunteer"><h2 className="h-lg">{pages.volunteerTitle}</h2><p className="mt-3 mb-8 text-soft">{pages.volunteerIntro}</p>
          <SiteForm type="volunteer" button="Send" done="We will get in touch before the next activity." fields={[...WHO, { name: 'city', label: 'Your area or city', optional: true }, { name: 'interests', label: 'I would like to help with', as: 'checks', options: ['Collecting for children', 'Health camps', 'Teaching', 'Goshala seva', 'Tree planting', 'Visiting elders', 'Photos and videos', 'Medical skills'] }, { name: 'message', label: 'Anything you want to tell us', as: 'textarea', optional: true }]} /></section>
      </div>
    </>
  )
}
