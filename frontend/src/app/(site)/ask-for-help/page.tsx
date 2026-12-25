import type { Metadata } from 'next'
import { SiteForm } from '@/components/site/SiteForm'
import { PageTop } from '@/components/site/photo'
import { getContent } from '@/lib/content'
import { WHO } from '@/lib/forms'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: 'Ask for help for a child', description: pages.helpIntro } }
export default async function Help() {
  const { pages, site } = await getContent()
  return (
    <>
      <PageTop title={pages.helpTitle} intro={pages.helpIntro} photos={pages.helpPhotos} />
      <div className="tone tone-cream wrap band grid gap-8 sm:gap-14 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <dl className="border-t border-line lg:self-start">{pages.helpRules.map((r: any, i: number) => <div key={i} className="border-b border-line py-3 sm:py-6"><dt className="h-md font-[640] max-sm:text-[1.2rem]" style={{ fontStretch: '88%' }}>{r.title}</dt><dd className="mt-0.5 text-soft max-sm:leading-normal sm:mt-2">{r.text}</dd></div>)}</dl>
        <section><h2 className="h-lg mb-4 sm:mb-8">Tell us about the child</h2>
          <SiteForm type="help" button="Send to our team" done={`Our team will read this carefully and call you. If it is urgent, please also call ${site.phone}.`} fields={[...WHO, { name: 'relation', label: 'Your relation to the child', half: true, hint: 'For example: mother, uncle, teacher' }, { name: 'city', label: 'Town and district', half: true }, { name: 'childName', label: "Child's name", half: true }, { name: 'childAge', label: "Child's age in years", half: true, inputMode: 'numeric', hint: 'Write 0 for a baby under one' }, { name: 'condition', label: 'Illness' }, { name: 'hospital', label: 'Hospital and doctor' }, { name: 'estimate', label: 'Treatment estimate in rupees', optional: true, inputMode: 'numeric' }, { name: 'message', label: 'What has happened so far?', as: 'textarea' }]} /></section>
      </div>
    </>
  )
}
