import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageTop, Photo, PhotoRow } from '@/components/site/photo'
import { More, Rich, To } from '@/components/site/ui'
import { getContent } from '@/lib/content'
import { shareImage } from '@/lib/format'

type P = { params: Promise<{ slug: string }> }
export const generateStaticParams = async () => (await getContent()).programmes.map((p) => ({ slug: p.slug }))
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug), p = (await getContent()).programmes.find((x) => x.slug === slug)
  return p ? { title: p.title, description: p.summary, openGraph: { title: p.title, description: p.summary, images: [shareImage(p.image)] } } : {}
}
export default async function Programme({ params }: P) {
  const slug = decodeURIComponent((await params).slug), { programmes } = await getContent()
  const i = programmes.findIndex((x) => x.slug === slug), p = programmes[i]
  if (!p) notFound()
  const next = programmes[(i + 1) % programmes.length]
  return (
    <>
      <PageTop title={p.title} intro={p.focus || p.summary} photos={[{ image: p.image, imageAlt: p.imageAlt }]} tone={(['leaf', 'gold', 'ribbon'] as const)[i % 3]} />
      <div className="tone tone-lilac wrap band grid gap-7 sm:gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
        <div>{p.body && <Rich className="lead max-w-[60ch]">{p.body}</Rich>}
          {p.quote && <blockquote className="mt-5 max-w-[34ch] text-[1.35rem] sm:mt-10 sm:text-[1.6rem] leading-snug font-[580] text-ribbon" style={{ fontStretch: '90%' }}>&ldquo;{p.quote}&rdquo;</blockquote>}
        </div>
        <div>
          {p.initiatives.length > 0 && <section><h2 className="h-md">What this includes</h2><ul className="mt-2.5 border-t border-line sm:mt-4">{p.initiatives.map((x) => <li key={x} className="border-b border-line py-2 leading-snug font-medium sm:py-3 sm:leading-[inherit]">{x}</li>)}</ul></section>}
          {p.ctaLabel && p.ctaLink && <To href={p.ctaLink} className="btn btn-give mt-6 max-sm:w-full sm:mt-10">{p.ctaLabel}</To>}
        </div>
      </div>
      {p.photos.length > 0 && <div className="tone tone-cream wrap band">{p.photos.length === 1 ? <Photo src={p.photos[0].image} alt={p.photos[0].imageAlt} maxH={36} /> : <PhotoRow photos={p.photos} />}</div>}
      {next && next !== p && <div className="tone tone-mist"><div className="wrap flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0 py-6 sm:gap-4 sm:py-10"><p className="text-soft">Next</p><More href={`/programmes/${next.slug}`} className="h-md">{next.title}</More></div></div>}
    </>
  )
}
