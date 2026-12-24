import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { More, PageHead, Pic, Rich, To } from '@/components/site/ui'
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
      <PageHead title={p.title} intro={p.focus || p.summary} />
      <div className="wrap band grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-mist lg:sticky lg:top-28 lg:self-start"><Pic src={p.image} alt={p.imageAlt} sizes="(min-width:1024px) 48vw, 100vw" eager /></div>
        <div>
          {p.body && <Rich className="lead max-w-[60ch]">{p.body}</Rich>}
          {p.initiatives.length > 0 && <section className="mt-10"><h2 className="h-md">What this includes</h2><ul className="mt-4 border-t border-line">{p.initiatives.map((x) => <li key={x} className="border-b border-line py-3 font-medium">{x}</li>)}</ul></section>}
          {p.quote && <blockquote className="mt-10 rounded-2xl bg-mist p-7 text-[1.4rem] leading-snug font-[560] text-ribbon" style={{ fontStretch: '92%' }}>&ldquo;{p.quote}&rdquo;</blockquote>}
          {p.ctaLabel && p.ctaLink && <To href={p.ctaLink} className="btn btn-give mt-10">{p.ctaLabel}</To>}
        </div>
      </div>
      {p.photos.length > 0 && <div className="wrap pb-20"><div className={`grid gap-4 sm:grid-cols-2 ${p.photos.length % 3 === 0 ? 'lg:grid-cols-3' : p.photos.length >= 4 ? 'lg:grid-cols-4' : ''}`}>{p.photos.map((x, n) => <div key={n} className={`relative overflow-hidden rounded-2xl bg-mist ${p.photos.length === 1 ? 'aspect-[16/8] sm:col-span-2' : 'aspect-[4/5]'}`}><Pic src={x.image} alt={x.imageAlt} sizes="(min-width:1024px) 33vw, 100vw" /></div>)}</div></div>}
      {next && next !== p && <div className="border-t border-line"><div className="wrap flex flex-wrap items-baseline justify-between gap-4 py-10"><p className="text-soft">Next</p><More href={`/programmes/${next.slug}`} className="h-md">{next.title}</More></div></div>}
    </>
  )
}
