import { FileText } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { QuickGive } from '@/components/site/QuickGive'
import { Share } from '@/components/site/Share'
import { Photo } from '@/components/site/photo'
import { More, Progress, Rich } from '@/components/site/ui'
import { Together } from '@/components/site/Together'
import { together } from '@/lib/together'
import { Clip } from '@/components/site/Clip'
import { clips, STATUS, WHERE } from '@/lib/missions'
import { getContent } from '@/lib/content'
import { day, inr, shareImage } from '@/lib/format'

type P = { params: Promise<{ slug: string }> }
const find = async (p: P) => { const slug = decodeURIComponent((await p.params).slug), c = await getContent(); return { c, k: c.campaigns.find((x) => x.slug === slug) } }
export const generateStaticParams = async () => (await getContent()).campaigns.map((c) => ({ slug: c.slug }))
export async function generateMetadata(p: P): Promise<Metadata> {
  const { k } = await find(p)
  return k ? { title: k.headline, description: k.summary, openGraph: { title: k.headline, description: k.summary, images: k.image ? [shareImage(k.image)] : [] } } : {}
}
export default async function Mission(p: P) {
  const { c, k } = await find(p)
  if (!k) notFound()
  const facts = [['Age', k.age], ['Condition', k.condition], ['Treatment', k.treatment], ['From', k.place]].filter(([, v]) => v)
  const share = `${k.headline}. ${k.goal ? `The treatment costs ${inr(k.goal)}. ` : ''}Please help, or pass this on.`
  const t = together(c, k), films = clips(k)
  return (<>
    <div className="tone tone-cream wrap grid gap-x-16 gap-y-5 py-6 sm:gap-y-8 sm:py-10 lg:grid-cols-[1.55fr_1fr] lg:grid-rows-[auto_1fr] lg:py-16">
      <header>
        <p className="mb-1 sm:mb-3"><More href={`/missions#${WHERE[k.status]}`}>{STATUS[k.status]}</More></p>
        <h1 className="h-xl !text-[clamp(2.3rem,4.6vw,4rem)] max-sm:!text-[1.9rem]">{k.headline}</h1>
        <Photo src={k.image} alt={k.imageAlt} sizes="(min-width:1024px) 60vw, 100vw" eager maxH={38} className="mt-4 sm:mt-8" />
      </header>
      <article className="max-lg:order-last lg:row-start-2">
        <Rich className="lead max-w-[62ch] lg:mt-2">{k.story || k.summary}</Rich>
        {films.length > 0 && <section id="videos" className="mt-8 scroll-mt-32 sm:mt-12"><h2 className="h-md">Videos</h2><ul className="mt-3 grid items-start gap-4 sm:mt-5 sm:gap-6 sm:grid-cols-2">{films.map((f, i) => <li key={i} className={f.v.tall ? (f.v.provider === 'instagram' && !f.cover ? '' : 'max-sm:mx-auto max-sm:w-[58%]') : 'sm:col-span-2'}><Clip {...f} /></li>)}</ul></section>}
        {k.documents.length > 0 && <section className="mt-12"><h2 className="h-md">Medical papers</h2><ul className="mt-4 space-y-2">{k.documents.filter((d) => d.file).map((d, i) => <li key={i}><a href={d.file} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-2"><FileText className="size-5" aria-hidden />{d.label}</a></li>)}</ul></section>}
        {k.updates.length > 0 && (
          <section className="mt-8 sm:mt-14"><h2 className="h-md">Updates</h2>
            <ol className="mt-4 space-y-6 sm:mt-6 sm:space-y-8 border-l-[3px] border-line pl-6">{[...k.updates].sort((a, b) => b.date.localeCompare(a.date)).map((u, i) => (
              <li key={i} className="relative before:absolute before:top-2 before:-left-[2.05rem] before:size-3.5 before:rounded-full before:bg-ribbon"><p className="text-soft">{day(u.date)}</p><h3 className="mt-1 text-[1.35rem] max-sm:text-[1.2rem]">{u.title}</h3><p className="mt-2 max-w-[60ch] whitespace-pre-line">{u.text}</p><Photo src={u.image} sizes="520px" maxH={24} className="mt-4" /></li>
            ))}</ol></section>
        )}
      </article>
      <aside className="lg:sticky lg:top-[calc(7rem+var(--bar))] lg:row-span-2 lg:self-start">
        <div className="rounded-3xl bg-white p-4.5 sm:p-8">
          <Progress c={k} />
          {k.raised != null && (k.raisedAsOf || k.onlineDonors > 0) && <p className="mt-2 text-base text-soft">{k.onlineDonors > 0 && `${k.onlineDonors} ${k.onlineDonors === 1 ? 'person has' : 'people have'} given on this website. `}{k.raisedAsOf && `As of ${day(k.raisedAsOf)}.`}</p>}
          {k.status === 'active' ? <div className="mt-4 sm:mt-6"><QuickGive amounts={c.donate.amounts} campaign={k.slug} label={`Donate for ${k.name}`} /></div> : <p className="mt-5 font-medium">This mission is not collecting donations now.</p>}
          <dl className="mt-7 divide-y divide-leaf/15 border-t border-leaf/15 max-lg:hidden">{facts.map(([a, b]) => <div key={a} className="flex gap-4 py-2 pt-2.5"><dt className="w-24 shrink-0 text-soft">{a}</dt><dd className="font-medium">{b}</dd></div>)}</dl>
        </div>
        <div className="mt-4"><Share path={`/missions/${k.slug}`} text={share} /></div>
      </aside>
    </div>
    {t && <Together t={t} />}
  </>)
}
