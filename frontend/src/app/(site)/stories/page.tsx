import type { Metadata } from 'next'
import { EventList, NewsList, PressList } from '@/components/site/HomeSections'
import { PageTop } from '@/components/site/photo'
import { getContent } from '@/lib/content'
import { todayIST } from '@/lib/format'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: 'Stories', description: pages.storiesIntro } }
export default async function Stories() {
  const c = await getContent(), today = todayIST()
  const soon = c.events.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)), past = c.events.filter((e) => e.date < today).sort((a, b) => b.date.localeCompare(a.date))
  const block = 'tone wrap band'
  return (
    <>
      <PageTop title={c.pages.storiesTitle} intro={c.pages.storiesIntro} photos={c.pages.storiesPhotos} tone="gold" />
      {soon.length > 0 && <section className={`${block} tone-honey`}><h2 className="h-lg mb-4 sm:mb-10">Coming up</h2><EventList items={soon} /></section>}
      {c.news.length > 0 && <section className={`${block} tone-lilac`}><h2 className="h-lg mb-4 sm:mb-10">News</h2><NewsList items={[...c.news].sort((a, b) => b.date.localeCompare(a.date))} /></section>}
      {c.press.length > 0 && <section className={`${block} tone-cream`}><h2 className="h-lg mb-4 sm:mb-10">In the press</h2><PressList items={c.press} /></section>}
      {past.length > 0 && <section className={`${block} tone-mist`}><h2 className="h-lg mb-4 sm:mb-10">Past events</h2><EventList items={past} /></section>}
    </>
  )
}
