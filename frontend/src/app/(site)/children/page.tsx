import type { Metadata } from 'next'
import Link from 'next/link'
import { More, PageHead, Pic, Progress } from '@/components/site/ui'
import { getContent } from '@/lib/content'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: "Children's campaigns", description: pages.campaignsIntro } }
export const STATUS: Record<string, string> = { active: 'Active now', paused: 'Paused', completed: 'Goal reached', past: 'Past campaign' }

export default async function Children() {
  const { campaigns, pages } = await getContent()
  const order = ['active', 'paused', 'completed', 'past']
  return (
    <>
      <PageHead title={pages.campaignsTitle} intro={pages.campaignsIntro} />
      <div className="wrap band space-y-14">
        {[...campaigns].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status)).map((k) => (
          <article key={k.id} className="grid gap-7 border-b border-line pb-14 last:border-0 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
            <Link href={`/children/${k.slug}`} tabIndex={-1} aria-hidden className="relative block aspect-[16/11] overflow-hidden rounded-3xl bg-mist"><Pic src={k.image} sizes="(min-width:1024px) 55vw, 100vw" /></Link>
            <div>
              <p className={`font-semibold ${k.status === 'active' ? 'text-ribbon' : 'text-soft'}`}>{STATUS[k.status]}</p>
              <h2 className="h-lg mt-1 !text-[clamp(1.9rem,3.2vw,2.8rem)]"><Link href={`/children/${k.slug}`} className="hover:text-ribbon">{k.headline}</Link></h2>
              <p className="mt-4 mb-6">{k.summary}</p>
              <Progress c={k} />
              <div className="mt-6 flex flex-wrap items-center gap-6">{k.status === 'active' && <Link href={`/donate?for=${k.slug}`} className="btn btn-give">Donate for {k.name}</Link>}<More href={`/children/${k.slug}`}>Read {k.name}&rsquo;s story</More></div>
            </div>
          </article>
        ))}
        <div className="rounded-3xl bg-mist p-8 sm:p-12"><h2 className="h-md">Do you know a child who needs help?</h2><p className="mt-2 max-w-[60ch]">We help children under 18 who need critical treatment their family cannot afford.</p><More href="/ask-for-help" className="mt-4">Read how it works and send us the details</More></div>
      </div>
    </>
  )
}
