import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Share } from '@/components/site/Share'
import { Photo } from '@/components/site/photo'
import { More, Rich, To } from '@/components/site/ui'
import { getContent } from '@/lib/content'
import { day, shareImage } from '@/lib/format'

type P = { params: Promise<{ slug: string }> }
const find = async (p: P) => {
  const slug = decodeURIComponent((await p.params).slug), c = await getContent()
  const n = c.news.find((x) => x.slug === slug); if (n) return { ...n, time: '', place: '', ctaLabel: '', ctaLink: '' }
  return c.events.find((x) => x.slug === slug)
}
export const generateStaticParams = async () => { const c = await getContent(); return [...c.news, ...c.events].map((x) => ({ slug: x.slug })) }
export async function generateMetadata(p: P): Promise<Metadata> { const s = await find(p); return s ? { title: s.title, description: s.summary, openGraph: { title: s.title, description: s.summary, ...(s.image ? { images: [shareImage(s.image)] } : {}) } } : {} }
export default async function Story(p: P) {
  const s = await find(p); if (!s) notFound()
  return (
    <article className="tone tone-cream wrap max-w-[860px] py-7 sm:py-14 md:py-20">
      <p className="font-semibold text-ribbon">{[day(s.date), s.time, s.place].filter(Boolean).join(', ')}</p>
      <h1 className="h-xl mt-1.5 !text-[clamp(2.3rem,4.6vw,3.9rem)] max-sm:!text-[1.9rem] sm:mt-3">{s.title}</h1>
      {s.summary && <p className="lead mt-2.5 text-soft sm:mt-5">{s.summary}</p>}
      <Photo src={s.image} alt={s.imageAlt} sizes="860px" eager maxH={44} className="mt-5 sm:mt-10" />
      {s.body && <Rich className="lead mt-5 sm:mt-10 max-w-[64ch]">{s.body}</Rich>}
      {s.ctaLabel && s.ctaLink && <To href={s.ctaLink} className="btn btn-give mt-5 max-sm:w-full sm:mt-8">{s.ctaLabel}</To>}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 sm:mt-12 sm:pt-7"><More href="/stories">All stories</More><Share path={`/stories/${s.slug}`} text={s.title} /></div>
    </article>
  )
}
