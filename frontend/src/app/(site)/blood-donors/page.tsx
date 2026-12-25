import type { Metadata } from 'next'
import { SiteForm } from '@/components/site/SiteForm'
import { PageTop } from '@/components/site/photo'
import { getContent } from '@/lib/content'
import { WHO } from '@/lib/forms'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: 'Become a blood donor', description: pages.bloodIntro } }
export default async function Blood() {
  const { pages } = await getContent()
  return (
    <>
      <PageTop title={pages.bloodTitle} intro={pages.bloodIntro} photos={pages.bloodPhotos} tone="ribbon" />
      <div className="tone tone-cream wrap band max-w-[760px]"><SiteForm type="blood" button="Join the list" done="You are on our blood donor list. We will call you only when someone nearby needs your group." fields={[...WHO, { name: 'group', label: 'Blood group', as: 'select', options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], half: true }, { name: 'city', label: 'Area or city', half: true }, { name: 'lastDonated', label: 'When did you last donate?', type: 'date', optional: true }]} />
        <p className="mt-5 text-base sm:mt-8 text-soft">Your number is seen only by our team and is never shown on the website.</p></div>
    </>
  )
}
