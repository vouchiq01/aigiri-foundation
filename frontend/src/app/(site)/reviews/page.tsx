import type { Metadata } from 'next'
import { ReviewList } from '@/components/site/HomeSections'
import { SiteForm } from '@/components/site/SiteForm'
import { PageTop } from '@/components/site/photo'
import { getContent } from '@/lib/content'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: 'Reviews', description: pages.reviewsIntro } }
export default async function Reviews() {
  const { reviews, pages } = await getContent()
  return (
    <>
      <PageTop title={pages.reviewsTitle} intro={pages.reviewsIntro} photos={pages.reviewsPhotos} tone="ribbon" />
      {reviews.length > 0 && <div className="tone tone-mist"><div className="wrap band"><ReviewList items={reviews} /></div></div>}
      <section className="tone tone-cream wrap band max-w-[760px]"><h2 className="h-lg mb-4 sm:mb-8">Write your own</h2>
        <SiteForm type="review" button="Send my words" done="We read every message before it appears on the website." fields={[{ name: 'name', label: 'Your name', half: true, autoComplete: 'name' }, { name: 'role', label: 'You are', half: true, optional: true, hint: 'For example: volunteer, parent, donor' }, { name: 'email', label: 'Email', type: 'email', optional: true, autoComplete: 'email', hint: 'Not shown on the website' }, { name: 'text', label: 'Your words', as: 'textarea' }]} /></section>
    </>
  )
}
