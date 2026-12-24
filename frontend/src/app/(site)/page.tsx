import { SECTIONS } from '@/components/site/HomeSections'
import { Pic, To } from '@/components/site/ui'
import { getContent } from '@/lib/content'

export default async function Home() {
  const c = await getContent()
  const h = c.home
  return (
    <>
      <section className="on-dark relative isolate overflow-hidden bg-[#0d0b09] text-white">
        <div className="hero-photo relative -z-10 aspect-[1/.8] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[62%]"><Pic src={h.heroImage} alt={h.heroImageAlt} sizes="(min-width:1024px) 62vw, 100vw" eager className="object-[50%_22%]" /></div>
        <div className="wrap flex flex-col justify-center max-lg:-mt-16 max-lg:pb-14 lg:min-h-[min(46rem,calc(100dvh-7.5rem))] lg:py-20">
          <h1 className="h-xl max-w-[13.5ch]">{h.heroTitle}</h1>
          <p className="lead mt-6 max-w-[44ch] text-white/85">{h.heroText}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            {h.heroPrimaryLabel && <To href={h.heroPrimaryLink || '/donate'} className="btn btn-give">{h.heroPrimaryLabel}</To>}
            {h.heroSecondaryLabel && <To href={h.heroSecondaryLink || '/programmes'} className="btn btn-line">{h.heroSecondaryLabel}</To>}
          </div>
        </div>
      </section>
      {h.sections.filter((s: any) => s.visible).map((s: any) => { const Section = SECTIONS[s.key]; return Section ? <Section key={s.key} c={c} /> : null })}
    </>
  )
}
