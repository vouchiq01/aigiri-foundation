import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Share } from '@/components/site/Share'
import { More, Pic, Rich, To } from '@/components/site/ui'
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
    <article className="wrap max-w-[860px] py-14 md:py-20">
      <p className="font-semibold text-ribbon">{[day(s.date), s.time, s.place].filter(Boolean).join(', ')}</p>
      <h1 className="h-xl mt-3 !text-[clamp(2.3rem,4.6vw,3.9rem)]">{s.title}</h1>
      {s.summary && <p className="lead mt-5 text-soft">{s.summary}</p>}
      {s.image && <div className="relative mt-10 aspect-[3/2] overflow-hidden rounded-3xl bg-mist"><Pic src={s.image} alt={s.imageAlt} sizes="860px" eager /></div>}
      {s.body && <Rich className="lead mt-10 max-w-[64ch]">{s.body}</Rich>}
      {s.ctaLabel && s.ctaLink && <To href={s.ctaLink} className="btn btn-give mt-8">{s.ctaLabel}</To>}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-7"><More href="/stories">All stories</More><Share path={`/stories/${s.slug}`} text={s.title} /></div>
    </article>
  )
}
