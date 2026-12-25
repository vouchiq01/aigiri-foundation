import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import { PageTop, Photo } from '@/components/site/photo'
import { SiteForm } from '@/components/site/SiteForm'
import { To } from '@/components/site/ui'
import { getContent } from '@/lib/content'
import { inr } from '@/lib/format'
import { WHO } from '@/lib/forms'

export async function generateMetadata(): Promise<Metadata> { const { celebrate } = await getContent(); return { title: 'Celebrate a special day', description: celebrate.intro } }
export default async function Celebrate() {
  const c = await getContent(), p = c.celebrate, wishes = c.donors.filter((d) => d.occasion).slice(0, 6)
  const occasions: string[] = p.occasions.map((o: any) => o.name), ideas: string[] = p.ideas.map((i: any) => i.title)
  return (
    <>
      <PageTop title={p.title} intro={p.intro} photos={p.photos} tone="gold"><To href={`/donate${occasions[0] ? `?occasion=${encodeURIComponent(occasions[0])}` : ''}`} className="btn btn-give">Give for a birthday</To><a href="#plan" className="btn bg-white ring-[1.5px] ring-leaf/25 ring-inset hover:ring-leaf">Plan a visit</a></PageTop>
      {p.occasions.length > 0 && (
        <section className="tone tone-lilac wrap band"><h2 className="h-lg">{p.occasionsTitle}</h2>
          <ul className="mt-4 grid gap-2.5 sm:mt-9 sm:gap-4 md:grid-cols-2">{p.occasions.map((o: any) => (
            <li key={o.name}><To href={`/donate?occasion=${encodeURIComponent(o.name)}`} className="group flex h-full items-start justify-between gap-6 rounded-2xl bg-white p-7 max-sm:items-center max-sm:gap-4 max-sm:p-4 transition-shadow hover:ring-2 hover:ring-marigold sm:p-8"><span><b className="h-md block font-[650] max-sm:text-[1.2rem]" style={{ fontStretch: '88%' }}>{o.title}</b><span className="mt-2 block max-w-[38ch] max-sm:mt-0.5 max-sm:text-base max-sm:leading-snug">{o.text}</span></span><span className="grid size-12 shrink-0 place-items-center rounded-full bg-marigold max-sm:size-9 text-[#1c1503]"><ArrowRight className="size-6 max-sm:size-5 transition-transform group-hover:translate-x-0.5" aria-hidden /></span></To></li>
          ))}</ul>
        </section>
      )}
      {wishes.length > 0 && (
        <section className="tone tone-honey"><div className="wrap band"><h2 className="h-lg">{p.wishesTitle}</h2>
          <ul className="mt-4 grid gap-x-12 sm:mt-9 sm:grid-cols-2 lg:grid-cols-3">{wishes.map((d, i) => <li key={i} className="border-t border-ribbon/20 py-3 sm:py-5"><p className="h-md font-[640]" style={{ fontStretch: '88%' }}>{d.honouree || d.name || 'A well-wisher'}</p><p className="mt-1 text-ribbon">{d.occasion}, {inr(d.amount, true)}{d.honouree && d.name && d.honouree !== d.name ? ` from ${d.name}` : ''}</p></li>)}</ul></div></section>
      )}
      {p.ideas.length > 0 && (
        <section className="tone tone-mist wrap band"><div className="grid gap-2 sm:gap-4 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16"><h2 className="h-lg">{p.ideasTitle}</h2>{p.ideasText && <p className="lead text-soft">{p.ideasText}</p>}</div>
          <ul className="mt-5 columns-2 gap-3.5 sm:mt-10 sm:gap-6 lg:columns-4">{p.ideas.map((x: any, i: number) => <li key={i} className="mb-5 break-inside-avoid sm:mb-9"><Photo src={x.image} alt={x.imageAlt} sizes="(min-width:1024px) 25vw, (min-width:640px) 100vw, 50vw" /><h3 className="h-md mt-4 max-sm:mt-2 max-sm:text-[1.15rem]">{x.title}</h3><p className="mt-1 text-soft max-sm:mt-0.5 max-sm:text-base max-sm:leading-snug">{x.text}</p></li>)}</ul>
        </section>
      )}
      <section id="plan" className="tone tone-leaf"><div className="wrap band grid gap-5 sm:gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <div className="text-white"><h2 className="h-lg">{p.visitTitle}</h2><p className="lead mt-2 max-w-[40ch] sm:mt-4">{p.visitText}</p></div>
        <div className="rounded-3xl bg-white p-4.5 sm:p-9"><SiteForm type="celebrate" button="Send" done="What a lovely way to spend the day. We will call you soon to plan it." fields={[...WHO, { name: 'occasion', label: 'Occasion', as: 'select', options: [...occasions, 'Something else'], half: true }, { name: 'date', label: 'Date', type: 'date', half: true }, { name: 'plans', label: 'I would like to spend the day', as: 'checks', options: ideas }, { name: 'message', label: 'Anything else', as: 'textarea', optional: true }]} /></div>
      </div></section>
    </>
  )
}
