import { FileText } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { QuickGive } from '@/components/site/QuickGive'
import { Share } from '@/components/site/Share'
import { Pic, Progress, Rich } from '@/components/site/ui'
import { getContent } from '@/lib/content'
import { day, inr, shareImage } from '@/lib/format'

type P = { params: Promise<{ slug: string }> }
const find = async (p: P) => { const slug = decodeURIComponent((await p.params).slug), c = await getContent(); return { c, k: c.campaigns.find((x) => x.slug === slug) } }
export const generateStaticParams = async () => (await getContent()).campaigns.map((c) => ({ slug: c.slug }))
export async function generateMetadata(p: P): Promise<Metadata> {
  const { k } = await find(p)
  return k ? { title: k.headline, description: k.summary, openGraph: { title: k.headline, description: k.summary, images: k.image ? [shareImage(k.image)] : [] } } : {}
}
export default async function Child(p: P) {
  const { c, k } = await find(p)
  if (!k) notFound()
  const facts = [['Age', k.age], ['Condition', k.condition], ['Treatment', k.treatment], ['From', k.place]].filter(([, v]) => v)
  const share = `${k.headline}. ${k.goal ? `The treatment costs ${inr(k.goal)}. ` : ''}Please help, or pass this on.`
  return (
    <div className="wrap grid gap-10 py-10 lg:grid-cols-[1.55fr_1fr] lg:gap-16 lg:py-16">
      <article className="min-w-0">
        <h1 className="h-xl !text-[clamp(2.3rem,4.6vw,4rem)]">{k.headline}</h1>
        {k.image && <div className="relative mt-8 aspect-[5/4] overflow-hidden rounded-3xl bg-mist sm:aspect-[16/11]"><Pic src={k.image} alt={k.imageAlt} sizes="(min-width:1024px) 60vw, 100vw" eager /></div>}
        <Rich className="lead mt-10 max-w-[62ch]">{k.story || k.summary}</Rich>
        {k.documents.length > 0 && <section className="mt-12"><h2 className="h-md">Medical papers</h2><ul className="mt-4 space-y-2">{k.documents.filter((d) => d.file).map((d, i) => <li key={i}><a href={d.file} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-2"><FileText className="size-5" aria-hidden />{d.label}</a></li>)}</ul></section>}
        {k.updates.length > 0 && (
          <section className="mt-14"><h2 className="h-md">Updates</h2>
            <ol className="mt-6 space-y-8 border-l-[3px] border-line pl-6">{[...k.updates].sort((a, b) => b.date.localeCompare(a.date)).map((u, i) => (
              <li key={i} className="relative before:absolute before:top-2 before:-left-[2.05rem] before:size-3.5 before:rounded-full before:bg-ribbon"><p className="text-soft">{day(u.date)}</p><h3 className="mt-1 text-[1.35rem]">{u.title}</h3><p className="mt-2 max-w-[60ch] whitespace-pre-line">{u.text}</p>{u.image && <div className="relative mt-4 aspect-[3/2] max-w-lg overflow-hidden rounded-xl"><Pic src={u.image} sizes="520px" /></div>}</li>
            ))}</ol></section>
        )}
      </article>
      <aside className="max-lg:order-first lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-3xl bg-mist p-6 sm:p-8">
          <Progress c={k} />
          {k.raised != null && (k.raisedAsOf || k.onlineDonors > 0) && <p className="mt-2 text-base text-soft">{k.onlineDonors > 0 && `${k.onlineDonors} ${k.onlineDonors === 1 ? 'person has' : 'people have'} given on this website. `}{k.raisedAsOf && `As of ${day(k.raisedAsOf)}.`}</p>}
          {k.status === 'active' ? <div className="mt-6"><QuickGive amounts={c.donate.amounts} campaign={k.slug} label={`Donate for ${k.name}`} /></div> : <p className="mt-5 font-medium">This campaign is not collecting donations now.</p>}
          <dl className="mt-7 divide-y divide-leaf/15 border-t border-leaf/15 max-lg:hidden">{facts.map(([a, b]) => <div key={a} className="flex gap-4 py-2 pt-2.5"><dt className="w-24 shrink-0 text-soft">{a}</dt><dd className="font-medium">{b}</dd></div>)}</dl>
        </div>
        <div className="mt-4"><Share path={`/children/${k.slug}`} text={share} /></div>
      </aside>
    </div>
  )
}
