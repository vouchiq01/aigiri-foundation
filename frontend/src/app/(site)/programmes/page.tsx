import type { Metadata } from 'next'
import Link from 'next/link'
import { PageTop, Photo, PhotoRow } from '@/components/site/photo'
import { More, To } from '@/components/site/ui'
import { getContent } from '@/lib/content'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: pages.programmesTitle, description: pages.programmesIntro } }
/** The first plain paragraph of a longer text. */
const opening = (body: string) => body.split(/\n{2,}/).find((p) => p && !/^[#>-]/.test(p))?.replace(/\*\*|\[([^\]]*)\]\([^)]*\)/g, '$1') ?? ''

export default async function Seva() {
  const { programmes, pages, home } = await getContent()
  return (
    <>
      <PageTop title={pages.programmesTitle} intro={pages.programmesIntro} photos={pages.programmesPhotos} />
      <nav aria-label="Areas of work" className="wrap pb-12 max-sm:pt-1 max-sm:pb-8">
        {/* On phones: one short row for each area. Everything about it is on its own page. */}
        <ul className="divide-y divide-line sm:hidden">{programmes.map((p) => <li key={p.id}><Link href={`/programmes/${p.slug}`} className="grid grid-cols-[34%_1fr] items-center gap-4 py-3.5"><Photo src={p.image} sizes="35vw" maxH={7.5} className="mx-auto !rounded-xl" /><span><span className="h-md block leading-tight font-[640] text-leaf" style={{ fontStretch: '88%' }}>{p.title}</span><span className="mt-1 block text-base leading-snug text-soft">{p.summary || p.focus}</span></span></Link></li>)}</ul>
        <ul className="flex flex-wrap gap-2 max-sm:hidden">{programmes.map((p) => <li key={p.id}><a href={`#${p.slug}`} className="block rounded-lg px-4 pt-2.5 pb-1.5 font-medium ring-[1.5px] ring-line ring-inset hover:bg-mist hover:ring-leaf/50">{p.title}</a></li>)}</ul></nav>
      {programmes.map((p, i) => (
        <section key={p.id} id={p.slug} className={`max-sm:hidden tone ${['tone-lilac', 'tone-cream', 'tone-mist'][i % 3]}`}>
          <div className={`wrap band grid items-start gap-9 lg:gap-20 ${i % 2 ? 'lg:grid-cols-[1.15fr_1fr]' : 'lg:grid-cols-[1fr_1.15fr]'}`}>
            <Link href={`/programmes/${p.slug}`} tabIndex={-1} aria-hidden className={`w-full ${i % 2 ? 'lg:order-2' : ''}`}><Photo src={p.image} sizes="(min-width:1024px) 45vw, 100vw" maxH={38} className={i % 2 ? 'lg:ml-auto' : ''} /></Link>
            <div>
              <h2 className="h-lg"><Link href={`/programmes/${p.slug}`} className="-my-1.5 inline-block py-1.5 hover:text-ribbon">{p.title}</Link></h2>
              <p className="lead mt-4 max-w-[48ch] font-medium text-ribbon">{p.focus || p.summary}</p>
              {p.body && <p className="mt-4 max-w-[60ch]">{opening(p.body)}</p>}
              {p.initiatives.length > 0 && <ul className="mt-6 grid gap-x-8 border-t border-leaf/15 sm:grid-cols-2">{p.initiatives.slice(0, 6).map((x) => <li key={x} className="border-b border-leaf/15 py-2.5 leading-snug">{x}</li>)}</ul>}
              {p.photos.length > 1 && <PhotoRow photos={p.photos.slice(0, 3)} sizes="(min-width:1024px) 20vw, 60vw" className="mt-7" />}
              <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3"><More href={`/programmes/${p.slug}`}>More about this work</More>{p.ctaLabel && p.ctaLink && <More href={p.ctaLink}>{p.ctaLabel}</More>}</div>
            </div>
          </div>
        </section>
      ))}
      <section className="on-dark bg-leaf text-white"><div className="wrap band flex flex-wrap items-end justify-between gap-8"><h2 className="h-lg max-w-[18ch]">{home.waysTitle}</h2><div className="flex flex-wrap gap-3"><To href="/get-involved" className="btn btn-give">Volunteer with us</To><To href="/celebrate" className="btn btn-line">Celebrate a special day</To></div></div></section>
    </>
  )
}
