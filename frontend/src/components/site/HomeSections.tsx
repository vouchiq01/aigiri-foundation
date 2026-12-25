import { ArrowRight } from 'lucide-react'
import type { Content } from '@/lib/types'
import { day, inr, todayIST } from '@/lib/format'
import { feedItems } from '@/lib/feed'
import { Feed } from './Feed'
import { Moments } from './Gallery'
import { clips } from '@/lib/missions'
import { Clip, Watch } from './Clip'
import { Photo, ratio } from './photo'
import { ProgrammeIndex } from './ProgrammeIndex'
import { QuickGive } from './QuickGive'
import { Share } from './Share'
import { giveData, wallData } from '@/lib/give'
import { More, Paras, Pic, Progress, To } from './ui'
import { Wall } from './Wall'

const Head = ({ title, text, className = '' }: { title: string; text?: string; className?: string }) => (
  <div className={`mb-5 grid gap-2 sm:mb-10 sm:gap-4 md:mb-14 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16 ${className}`}><h2 className="h-lg">{title}</h2>{text && <p className="lead max-w-[52ch] text-soft">{text}</p>}</div>
)
type S = (p: { c: Content }) => React.ReactNode

const Campaign: S = ({ c }) => {
  const k = c.campaigns.find((x) => x.status === 'active')
  if (!k) return null
  const facts = [['Age', k.age], ['Condition', k.condition], ['Treatment', k.treatment]].filter(([, v]) => v)
  // On phones the page begins with this very photo: here the video takes its place.
  const film = c.home.heroPhoneImage ? undefined : clips(k)[0]
  const share = <><p className="h-md mb-3 max-w-[24ch] font-[620] sm:mb-4" style={{ fontStretch: '88%', lineHeight: 1.15 }}>Cannot give today? One share can reach the person who can.</p><Share dark path={`/missions/${k.slug}`} text={`${k.headline}. ${k.goal ? `The treatment costs ${inr(k.goal)}. ` : ''}Please help, or pass this on.`} /></>
  return (
    <section data-mission className="tone tone-leaf band" aria-labelledby="campaign">
      <div className="wrap">
        <div className="on-dark text-white"><Head title={c.home.campaignTitle} text={c.home.campaignText} /></div>
        <div className="card-in grid overflow-hidden rounded-3xl bg-white lg:grid-cols-[auto_minmax(0,1fr)]">
          <div className="flex flex-col lg:w-(--w)" style={{ '--w': `min(50vw, 44rem, 35rem * ${(ratio(c, k.image) ?? 4 / 3).toFixed(3)})` } as React.CSSProperties}>
            <Photo src={k.image} alt={k.imageAlt} sizes="(min-width:1024px) 55vw, 100vw" className={`!rounded-none ${c.home.heroPhoneImage || !k.image ? '' : 'max-sm:hidden'}`}>{clips(k).slice(0, 1).map((f) => <Watch key={f.v.id} {...f} label="Watch the video" />)}</Photo>
            {film && <div className="p-3 pb-0 sm:hidden"><Clip {...film} /></div>}
            <div className="on-dark flex-1 content-center bg-ribbon p-6 text-white max-lg:hidden sm:px-10 sm:py-8">{share}</div>
          </div>
          <div className="flex flex-col p-4.5 sm:p-10">
            <h3 id="campaign" className="h-lg !text-[clamp(1.9rem,3vw,2.7rem)] max-sm:!text-[1.55rem]">{k.headline}</h3>
            <p className="mt-2 leading-normal sm:mt-4 sm:leading-[inherit]">{k.summary}</p>
            {/* On phones the first screen has just shown the sum, and the mission's own page has the facts. */}
            <dl className="my-6 divide-y divide-leaf/15 border-y border-leaf/15 max-sm:hidden">
              {facts.map(([a, b]) => <div key={a} className="flex gap-4 py-2 pt-2.5"><dt className="w-28 shrink-0 text-soft">{a}</dt><dd className="font-medium">{b}</dd></div>)}
            </dl>
            <div className="max-sm:hidden"><Progress c={k} /></div>
            <div className="mt-4 sm:mt-6"><QuickGive amounts={c.donate.amounts} campaign={k.slug} label={`Donate for ${k.name}`} /></div>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 sm:mt-5"><More href={`/missions/${k.slug}`}>Read {k.name}&rsquo;s story</More></div>
          </div>
        </div>
        <div className="on-dark mt-3 rounded-3xl bg-ribbon p-4.5 text-white sm:p-6 lg:hidden">{share}</div>
      </div>
    </section>
  )
}
const Programmes: S = ({ c }) => c.programmes.length ? (
  <section className="tone tone-lilac band"><div className="wrap"><Head title={c.home.programmesTitle} text={c.home.programmesText} /><ProgrammeIndex items={c.programmes.map((p) => ({ ...p, r: ratio(c, p.image) }))} /></div></section>
) : null
const Supporters: S = ({ c }) => (
  <section className="tone tone-mist"><div className="wrap band grid gap-5 sm:gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
    <div className="lg:sticky lg:top-[calc(8rem+var(--bar))] lg:self-start"><h2 className="h-lg max-w-[14ch]">{c.home.supportersTitle}</h2>{c.home.supportersText && <p className="lead mt-2 max-w-[42ch] text-soft sm:mt-5">{c.home.supportersText}</p>}<QuickGiveRow c={c} /></div>
    <div className="card-in rounded-3xl bg-white p-4.5 ring-1 ring-line sm:p-9"><Wall w={wallData(c)} rows={6} heading={false} />{wallData(c).top.length > 0 && <To href="/donate" className="btn btn-give mt-4 w-full sm:hidden">Add your name</To>}</div>
  </div></section>
)
const QuickGiveRow: S = ({ c }) => <div className="mt-7 max-w-md max-sm:hidden"><QuickGive amounts={giveData(c).amounts} label="Add your name" /></div>
const Celebrate: S = ({ c }) => (
  <section className="tone tone-honey"><div className="wrap band grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
    <div><div className="float-right mb-3 ml-4 w-[38%] sm:hidden"><Photo src={c.home.celebrateImage} alt={c.home.celebrateImageAlt} sizes="40vw" /></div><h2 className="h-lg max-w-[16ch] text-leaf">{c.home.celebrateTitle}</h2><p className="lead mt-2.5 max-w-[50ch] sm:mt-5">{c.home.celebrateText}</p>
      <ul className="mt-7 grid gap-2.5 max-sm:clear-both max-sm:grid-cols-2 max-sm:gap-2 max-sm:pt-4 sm:grid-cols-2">{c.celebrate.occasions.slice(0, 4).map((o: any) => <li key={o.name}><To href={`/donate?occasion=${encodeURIComponent(o.name)}`} className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-white px-5 pt-1 font-semibold max-sm:h-full max-sm:min-h-12 max-sm:gap-2 max-sm:px-3.5 max-sm:pt-2.5 max-sm:pb-1.5 max-sm:leading-tight ring-1 ring-marigold/40 hover:ring-2 hover:ring-marigold">{o.name}<ArrowRight className="size-5 shrink-0 text-ribbon max-sm:size-4" aria-hidden /></To></li>)}</ul>
      {c.home.celebrateLabel && <More href="/celebrate" className="mt-4 sm:mt-7">{c.home.celebrateLabel}</More>}</div>
    <Photo src={c.home.celebrateImage} alt={c.home.celebrateImageAlt} sizes="(min-width:1024px) 40vw, 100vw" maxH={36} className="max-sm:hidden lg:justify-self-end" />
  </div></section>
)

const Founder: S = ({ c }) => (
  <section className="tone tone-ribbon ribbon-scene on-dark text-white">
    {/* The awareness ribbon from the foundation's logo, drawn as one long loop behind the story. */}
    <svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-1 size-full" aria-hidden><path pathLength={1} className="ribbon-line" d="M-80 720C340 620 640 420 820 210 930 80 1120 20 1190 130c80 125-90 220-250 160C700 200 560 40 500-120" fill="none" stroke="#fff" strokeOpacity=".07" strokeWidth="110" strokeLinecap="round" /></svg>
    <div className="wrap grid items-center gap-5 py-10 sm:gap-10 sm:py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:py-28">
      <Photo src={c.home.founderImage} alt={c.home.founderImageAlt} sizes="(min-width:1024px) 45vw, 90vw" />
      <figure>
        <blockquote className="h-lg font-[620] text-balance" style={{ fontStretch: '88%', lineHeight: 1.1 }}>&ldquo;{c.home.founderQuote}&rdquo;</blockquote>
        <div className="lead mt-3 max-w-[56ch] space-y-4 text-white/85 max-sm:[&>p:nth-child(n+2)]:hidden sm:mt-7"><Paras>{c.home.founderText}</Paras></div>
        <figcaption className="mt-3 leading-snug sm:mt-7 sm:leading-[inherit]"><b className="text-xl">{c.home.founderName}</b><span className="block text-white/75">{c.home.founderRole}</span></figcaption>
        {c.home.founderLinkLabel && <To href="/about" className="btn btn-line mt-4 sm:mt-7">{c.home.founderLinkLabel}</To>}
      </figure>
    </div>
  </section>
)
const Process: S = ({ c }) => (
  <section className="tone tone-cream band"><div className="wrap">
    <Head title={c.home.processTitle} text={c.home.processText} />
    <ol className="grid gap-x-8 gap-y-3.5 sm:gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
      {c.home.processSteps.map((s: any, i: number) => (
        <li key={i} className="step pt-[1.45rem] max-sm:grid max-sm:grid-cols-[2rem_1fr] max-sm:pt-3"><span className="text-[2.6rem] leading-none max-sm:row-span-2 max-sm:text-[1.6rem] font-[650] text-ribbon" style={{ fontStretch: '80%' }} aria-hidden>{i + 1}</span><h3 className="mt-3 text-[1.4rem] max-sm:mt-0.5 max-sm:text-[1.2rem]">{s.title}</h3><p className="mt-2 text-soft max-sm:mt-0.5 max-sm:text-base max-sm:leading-normal">{s.text}</p></li>
      ))}
    </ol>
    <More href="/ask-for-help" className="mt-5 sm:mt-10">Ask for help for a child</More>
  </div></section>
)
const MomentsS: S = ({ c }) => {
  const items = c.gallery.filter((g) => g.featured)
  return items.length ? <section className="tone tone-leaf on-dark band text-white"><div className="wrap"><Head title={c.home.momentsTitle} text={c.home.momentsText} className={c.home.momentsText ? '' : 'lg:!grid-cols-1'} /><Moments items={items.map((g) => ({ ...g, r: ratio(c, g.image) }))} /><More href="/media" className="mt-4 sm:mt-8">See all photos and videos</More></div></section> : null
}
const Social: S = ({ c }) => {
  const items = feedItems(c, true).slice(0, 8)
  return items.length ? (
    <section className="tone tone-lilac band"><div className="wrap"><Head title={c.home.socialTitle} text={c.home.socialText} /><Feed items={items} />
      <div className="mt-4 flex flex-wrap gap-x-8 sm:mt-9 gap-y-3">{c.site.instagram && <More href={c.site.instagram}>Follow on Instagram</More>}{c.site.youtube && <More href={c.site.youtube}>Subscribe on YouTube</More>}</div></div></section>
  ) : null
}
const Events: S = ({ c }) => {
  const items = c.events.filter((e) => e.date >= todayIST()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)
  return items.length ? <section className="tone tone-mist band"><div className="wrap"><Head title={c.home.eventsTitle} /><EventList items={items} /></div></section> : null
}
export const EventList = ({ items }: { items: Content['events'] }) => (
  <ul className="border-t border-line">{items.map((e) => (
    <li key={e.id} className="border-b border-line"><To href={`/stories/${e.slug}`} className="group grid gap-1 py-4 sm:gap-2 sm:py-6 sm:grid-cols-[13rem_1fr] sm:gap-8"><p className="font-semibold text-ribbon">{day(e.date)}{e.time && <span className="block font-normal text-soft">{e.time}</span>}</p><div><h3 className="h-md group-hover:text-ribbon">{e.title}</h3>{e.place && <p className="mt-1 text-soft">{e.place}</p>}{e.summary && <p className="mt-2">{e.summary}</p>}</div></To></li>
  ))}</ul>
)
const Reviews: S = ({ c }) => c.reviews.length ? (
  <section className="tone tone-honey band"><div className="wrap"><Head title={c.home.reviewsTitle} text={c.home.reviewsText} /><ReviewList items={c.reviews.slice(0, 6)} /><More href="/reviews" className="mt-8">Read more, or write your own</More></div></section>
) : null
export const ReviewList = ({ items }: { items: Content['reviews'] }) => (
  <ul className="columns-1 gap-5 md:columns-2 lg:columns-3">{items.map((r) => (
    <li key={r.id} className="mb-5 break-inside-avoid rounded-2xl bg-white p-4.5 ring-1 ring-line max-sm:mb-3 sm:p-7"><blockquote className="text-[1.2rem] max-sm:text-[1.1rem] leading-normal whitespace-pre-line">{r.text}</blockquote>
      <p className="mt-5 flex items-center gap-3">{r.photo && <span className="relative size-11 overflow-hidden rounded-full"><Pic src={r.photo} sizes="44px" /></span>}<span className="leading-tight"><b className="block">{r.name}</b>{r.role && <span className="text-soft">{r.role}</span>}</span>{r.link && <a href={r.link} target="_blank" rel="noopener noreferrer" className="link ml-auto text-base">Original</a>}</p></li>
  ))}</ul>
)
const News: S = ({ c }) => c.news.length ? <section className="tone tone-mist band"><div className="wrap"><Head title={c.home.newsTitle} /><NewsList items={[...c.news].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)} /><More href="/stories" className="mt-9">All stories</More></div></section> : null
export const NewsList = ({ items }: { items: Content['news'] }) => items.length === 1 ? (
  <To href={`/stories/${items[0].slug}`} className="group grid items-center gap-4 sm:gap-8 lg:grid-cols-2 lg:gap-14"><Photo src={items[0].image} alt={items[0].imageAlt} sizes="(min-width:1024px) 50vw, 100vw" /><div><p className="text-soft">{day(items[0].date)}</p><h3 className="h-lg mt-2 !text-[clamp(1.8rem,3vw,2.6rem)] max-sm:mt-0.5 max-sm:!text-[1.5rem] group-hover:text-ribbon">{items[0].title}</h3><p className="lead mt-1.5 sm:mt-4">{items[0].summary}</p></div></To>
) : (
  <ul className="grid gap-x-6 gap-y-6 sm:gap-y-10 md:grid-cols-2 lg:grid-cols-3">{items.map((n) => <li key={n.id}><To href={`/stories/${n.slug}`} className="group block"><div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-mist"><Pic src={n.image} alt={n.imageAlt} sizes="(min-width:1024px) 33vw, 100vw" /></div><p className="mt-2 text-soft sm:mt-4">{day(n.date)}</p><h3 className="h-md mt-1 group-hover:text-ribbon">{n.title}</h3><p className="mt-2 text-soft">{n.summary}</p></To></li>)}</ul>
)
const Press: S = ({ c }) => c.press.length ? <section className="tone tone-cream band"><div className="wrap"><Head title={c.home.pressTitle} /><PressList items={c.press.slice(0, 3)} /></div></section> : null
export const PressList = ({ items }: { items: Content['press'] }) => (
  <ul className="space-y-6 sm:space-y-10">{items.map((p) => (
    <li key={p.id} className="grid items-center gap-7 max-sm:grid-cols-[42%_1fr] max-sm:items-start max-sm:gap-4 lg:grid-cols-[1.3fr_1fr] lg:gap-14">
      {p.image && <a href={p.link || p.image} target="_blank" rel="noopener noreferrer" aria-label={`Open the article: ${p.title}`} className="block bg-white p-3 max-sm:p-1.5 shadow-[0_18px_50px_-22px_rgb(0_0_0/.5)] ring-1 ring-line"><span className="relative block aspect-[2/1]"><Pic src={p.image} alt={p.imageAlt} sizes="(min-width:1024px) 55vw, (min-width:640px) 100vw, 45vw" className="!object-contain" /></span></a>}
      <div><p className="font-semibold text-ribbon">{p.outlet}{p.date && <span className="font-normal text-soft">, {day(p.date)}</span>}</p><h3 className="h-md mt-1 max-sm:mt-0 max-sm:text-[1.2rem]">{p.title}</h3><p className="mt-3 text-soft max-sm:mt-1.5 max-sm:text-base max-sm:leading-normal">{p.summary}</p>{p.link && <More href={p.link} className="mt-3">Read the article</More>}</div>
    </li>
  ))}</ul>
)
const Ways: S = ({ c }) => (
  <section className="tone tone-leaf on-dark band text-white"><div className="wrap">
    <h2 className="h-lg max-w-[18ch]">{c.home.waysTitle}</h2>
    <ul className="mt-5 grid gap-x-14 sm:mt-12 md:grid-cols-2">{c.home.ways.map((w: any, i: number) => (
      <li key={i} className="border-t border-white/25 py-3.5 sm:py-7"><h3 className="h-md max-sm:text-[1.25rem]">{w.title}</h3><p className="mt-2 max-w-[48ch] text-white/80 max-sm:mt-0.5 max-sm:text-base max-sm:leading-normal">{w.text}</p>{w.link && w.linkLabel && <To href={w.link} className="mt-4 inline-block font-semibold text-marigold max-sm:mt-0 max-sm:py-1.5 underline underline-offset-4 hover:decoration-2">{w.linkLabel}</To>}</li>
    ))}</ul>
  </div></section>
)
export const Trust: S = ({ c }) => (
  <section className="tone tone-lilac band"><div className="wrap grid gap-5 sm:gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
    <div><h2 className="h-lg">{c.home.trustTitle}</h2><p className="lead mt-2.5 max-w-[46ch] text-soft sm:mt-5">{c.home.trustText}</p><More href="/transparency" className="mt-3 sm:mt-5">Papers and policies</More></div>
    <Registrations c={c} />
  </div></section>
)
export const Registrations: S = ({ c }) => (
  <dl className="border-t border-line">{c.site.registrations.map((r: any, i: number) => (
    <div key={i} className="border-b border-line py-5 max-sm:py-2.5"><dt className="text-soft max-sm:text-base max-sm:leading-snug">{r.label}</dt><dd className="text-[1.45rem] max-sm:text-[1.2rem] leading-tight font-[640] break-words" style={{ fontStretch: '92%' }}>{r.value}</dd>{r.note && <dd className="mt-1 text-base text-soft max-sm:mt-0 max-sm:leading-snug">{r.note}</dd>}</div>
  ))}</dl>
)
export const SECTIONS: Record<string, S> = { campaign: Campaign, supporters: Supporters, celebrate: Celebrate, programmes: Programmes, founder: Founder, process: Process, moments: MomentsS, social: Social, events: Events, reviews: Reviews, news: News, press: Press, ways: Ways, trust: Trust }
