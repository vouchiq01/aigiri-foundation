import type { Metadata } from 'next'
import { Trust } from '@/components/site/HomeSections'
import { PageTop, Photo } from '@/components/site/photo'
import { Pic, Rich } from '@/components/site/ui'
import { getContent } from '@/lib/content'

export async function generateMetadata(): Promise<Metadata> { const { about } = await getContent(); return { title: 'About us', description: about.intro } }
export default async function About() {
  const c = await getContent(), a = c.about
  return (
    <>
      <PageTop title={a.title} intro={a.intro} photos={[{ image: a.image, imageAlt: a.imageAlt }]} tone="ribbon" />
      <section className="tone tone-cream wrap band grid gap-6 sm:gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
        <div><h2 className="h-lg">{a.storyTitle}</h2><Rich className="lead mt-3 sm:mt-7 max-w-[62ch]">{a.story}</Rich></div>
        <div className="lg:sticky lg:top-[calc(7rem+var(--bar))] lg:self-start"><Photo src={a.storyImage} alt={a.storyImageAlt} sizes="(min-width:1024px) 42vw, 100vw" />{a.storyQuote && <blockquote className="mt-4 text-[1.3rem] sm:mt-7 sm:text-[1.55rem] leading-snug font-[580] text-ribbon" style={{ fontStretch: '90%' }}>&ldquo;{a.storyQuote}&rdquo;</blockquote>}</div>
      </section>
      <section className="tone tone-leaf on-dark band text-white"><div className="wrap grid gap-6 sm:gap-12 md:grid-cols-2 md:gap-20"><div><h2 className="h-md text-marigold">Our vision</h2><p className="lead mt-1.5 sm:mt-4">{a.vision}</p></div><div><h2 className="h-md text-marigold">Our mission</h2><p className="lead mt-1.5 sm:mt-4">{a.mission}</p></div></div></section>
      {a.focus.length > 0 && <section className="tone tone-mist wrap band"><h2 className="h-lg">{a.focusTitle}</h2><dl className="mt-4 border-t sm:mt-10 border-line">{a.focus.map((f: any, i: number) => <div key={i} className="grid gap-0.5 border-b border-line py-3 sm:gap-2 sm:py-7 md:grid-cols-[1fr_1.4fr] md:gap-12"><dt className="h-md font-[640] max-sm:text-[1.2rem]" style={{ fontStretch: '88%' }}>{f.title}</dt><dd className="text-soft max-sm:text-base max-sm:leading-normal">{f.text}</dd></div>)}</dl></section>}
      {c.team.length > 1 && <section className="tone tone-lilac wrap band"><h2 className="h-lg">People</h2><ul className="mt-5 grid grid-cols-2 gap-4 sm:mt-10 sm:gap-8 lg:grid-cols-4">{c.team.map((t) => <li key={t.id}>{t.photo && <div className="relative mb-4 aspect-[4/5] overflow-hidden rounded-2xl bg-mist"><Pic src={t.photo} alt={t.name} sizes="300px" /></div>}<h3 className="h-md">{t.name}</h3><p className="font-medium text-ribbon">{t.role}</p>{t.bio && <p className="mt-2 text-soft">{t.bio}</p>}</li>)}</ul></section>}
      {c.partners.length > 0 && <section className="tone tone-cream wrap band"><h2 className="h-lg">Partners</h2><ul className="mt-4 sm:mt-8 flex flex-wrap items-center gap-x-10 gap-y-6">{c.partners.map((p) => <li key={p.id} className="text-xl font-semibold">{p.logo ? <span className="relative block h-16 w-40"><Pic src={p.logo} alt={p.name} sizes="160px" className="!object-contain" /></span> : p.name}</li>)}</ul></section>}
      {a.goals.length > 0 && <section className="tone tone-honey"><div className="wrap py-9 sm:py-16"><h2 className="h-md">{a.goalsTitle}</h2>{a.goalsText && <p className="mt-2">{a.goalsText}</p>}<ul className="mt-4 grid gap-3 sm:mt-7 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">{a.goals.map((g: any, i: number) => <li key={i} className="flex items-center gap-4"><span className="grid size-14 shrink-0 place-items-center rounded-lg bg-leaf pt-1 text-2xl max-sm:size-11 max-sm:text-xl font-bold text-white">{g.number}</span><span className="leading-snug font-medium">{g.title}</span></li>)}</ul></div></section>}
      <Trust c={c} />
    </>
  )
}
