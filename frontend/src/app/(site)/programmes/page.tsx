import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHead, Pic } from '@/components/site/ui'
import { getContent } from '@/lib/content'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: 'What we do', description: pages.programmesIntro } }
export default async function Programmes() {
  const { programmes, pages } = await getContent()
  // Large pairs first, then rows of three, so the last row is always full.
  const big = [0, 4, 2][programmes.length % 3]
  return (
    <>
      <PageHead title={pages.programmesTitle} intro={pages.programmesIntro} />
      <ul className="wrap band grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-6">
        {programmes.map((p, i) => (
          <li key={p.id} className={i < big ? 'lg:col-span-3' : 'lg:col-span-2'}>
            <Link href={`/programmes/${p.slug}`} className="group block"><div className={`relative overflow-hidden rounded-2xl bg-mist ${i < big ? 'aspect-[16/10]' : 'aspect-[16/10] lg:aspect-[4/3.4]'}`}><Pic src={p.image} alt={p.imageAlt} sizes="(min-width:1024px) 50vw, 100vw" className="transition-transform duration-700 group-hover:scale-[1.03]" /></div>
              <h2 className="h-md mt-5 group-hover:text-ribbon">{p.title}</h2><p className="mt-2 max-w-[48ch] text-soft">{p.summary}</p></Link>
          </li>
        ))}
      </ul>
    </>
  )
}
