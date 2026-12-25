import type { Metadata } from 'next'
import { Feed } from '@/components/site/Feed'
import { Albums } from '@/components/site/Gallery'
import { PageTop, ratio } from '@/components/site/photo'
import { getContent } from '@/lib/content'
import { feedItems } from '@/lib/feed'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: 'Photos and videos', description: pages.mediaIntro } }
export default async function Media() {
  const c = await getContent(), feed = feedItems(c)
  return (
    <>
      <PageTop title={c.pages.mediaTitle} intro={c.pages.mediaIntro} photos={c.pages.mediaPhotos} />
      {feed.length > 0 && <section className="tone tone-lilac wrap band"><h2 className="h-lg mb-4 sm:mb-10">Latest videos and posts</h2><Feed items={feed} /></section>}
      <section className="tone tone-cream wrap band"><h2 className="h-lg mb-4 sm:mb-8">Photos</h2><Albums items={c.gallery.map((g) => ({ ...g, r: ratio(c, g.image) }))} /></section>
    </>
  )
}
