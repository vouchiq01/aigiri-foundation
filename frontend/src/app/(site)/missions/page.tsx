import { ArrowDown } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageTop, Photo, ratio } from '@/components/site/photo'
import { QuickGive } from '@/components/site/QuickGive'
import { More, Progress } from '@/components/site/ui'
import { getContent } from '@/lib/content'
import { Watch } from '@/components/site/Clip'
import { clips, WHERE } from '@/lib/missions'
import type { Campaign } from '@/lib/types'

export async function generateMetadata(): Promise<Metadata> { const { pages } = await getContent(); return { title: 'Missions', description: pages.campaignsIntro } }

export default async function Missions() {
  const c = await getContent(), { campaigns, pages, donate } = c
  const within = (w: string) => campaigns.filter((k) => WHERE[k.status] === w)
  const active = within('active'), won = within('successful'), past = within('past')
  const Head = ({ title, text }: { title: string; text: string }) => <div className="mb-5 sm:mb-9 max-w-[60ch]"><h2 className="h-lg">{title}</h2>{text && <p className="lead mt-1.5 text-soft sm:mt-3">{text}</p>}</div>
  const Card = ({ k }: { k: Campaign }) => (
    <article className="grid gap-3.5 sm:gap-7 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-14">
      <Link href={`/missions/${k.slug}`} tabIndex={-1} aria-hidden><Photo src={k.image} sizes="(min-width:1024px) 45vw, 100vw" maxH={28} /></Link>
      <div><h3 className="h-lg !text-[clamp(1.7rem,2.8vw,2.4rem)] max-sm:!text-[1.5rem]"><Link href={`/missions/${k.slug}`} className="-my-2 inline-block py-2 hover:text-ribbon">{k.headline}</Link></h3><p className="mt-1.5 mb-3 max-w-[60ch] sm:mt-3 sm:mb-5">{k.summary}</p><Progress c={k} /><More href={`/missions/${k.slug}`} className="mt-3 sm:mt-5">Read {k.name}&rsquo;s story</More></div>
    </article>
  )
  return (
    <>
      <PageTop title={pages.campaignsTitle} intro={pages.campaignsIntro} photos={pages.campaignsPhotos}>
        {([['active', pages.activeTitle, active], ['successful', pages.successTitle, won], ['past', pages.pastTitle, past]] as const).map(([id, l, list]) => <a key={id} href={`#${id}`} className={`${list.length ? '' : 'max-sm:hidden'} inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 pt-1 font-semibold max-sm:px-3 max-sm:text-base ring-1 ring-leaf/20 hover:ring-leaf`}>{l}{list.length > 0 && <span className="text-ribbon">{list.length}</span>}<ArrowDown className="size-4 text-ribbon max-sm:hidden" aria-hidden /></a>)}
      </PageTop>
      <section id="active" className="tone tone-lilac wrap band">
        <Head title={pages.activeTitle} text={pages.activeText} />
        <div className="space-y-7 sm:space-y-14">{active.map((k) => (
          <article key={k.id} data-mission className="card-in grid overflow-hidden rounded-3xl bg-white lg:grid-cols-[auto_minmax(0,1fr)]">
            <div className="self-center lg:w-(--w) lg:p-5 lg:pr-0" style={{ '--w': `calc(min(48vw, 44rem, 34rem * ${(ratio(c, k.image) ?? 4 / 3).toFixed(3)}) + 1.25rem)` } as React.CSSProperties}><Photo src={k.image} alt={k.imageAlt} sizes="(min-width:1024px) 52vw, 100vw" className="max-lg:!rounded-b-none">{clips(k).slice(0, 1).map((f) => <Watch key={f.v.id} {...f} label="Watch the video" />)}</Photo></div>
            <div className="p-4.5 sm:p-10"><h3 className="h-lg !text-[clamp(1.9rem,3vw,2.7rem)] max-sm:!text-[1.55rem]">{k.headline}</h3><p className="mt-2 mb-3.5 sm:mt-4 sm:mb-5">{k.summary}</p><Progress c={k} />
              {k.status === 'active' ? <div className="mt-5"><QuickGive amounts={donate.amounts} campaign={k.slug} label={`Donate for ${k.name}`} /></div> : <p className="mt-5 font-medium">On hold: not collecting donations now.</p>}
              <More href={`/missions/${k.slug}`} className="mt-5">Read {k.name}&rsquo;s story</More></div>
          </article>
        ))}{!active.length && <p className="lead">There is no active mission today. Gifts now go where they are needed most.</p>}</div>
      </section>
      <section id="successful" className="tone tone-honey"><div className="wrap band">
        <Head title={pages.successTitle} text={pages.successText} />
        {won.length ? <div className="space-y-9 sm:space-y-14">{won.map((k) => <Card key={k.id} k={k} />)}</div> : <p className="h-lg max-w-[24ch] border-l-4 border-marigold pl-4 sm:pl-6 !text-[clamp(1.6rem,2.8vw,2.3rem)] max-sm:!text-[1.35rem] font-[600] text-leaf">{pages.successEmpty}</p>}
      </div></section>
      {past.length > 0 && <section id="past" className="tone tone-mist wrap band"><Head title={pages.pastTitle} text={pages.pastText} /><div className="space-y-9 sm:space-y-14">{past.map((k) => <Card key={k.id} k={k} />)}</div></section>}
      <section className="on-dark tone tone-leaf wrap py-9 text-white sm:py-16"><div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 sm:gap-y-5"><div><h2 className="h-md">Do you know a child who needs help?</h2><p className="mt-2 max-w-[56ch]">We help children under 18 who need critical treatment their family cannot afford.</p></div><Link href="/ask-for-help" className="btn btn-give max-sm:w-full">Ask for help for a child</Link></div></section>
    </>
  )
}
