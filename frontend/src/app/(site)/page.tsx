import { SECTIONS } from '@/components/site/HomeSections'
import { Photo, Ribbon } from '@/components/site/photo'
import { More, Progress, To } from '@/components/site/ui'
import { getContent } from '@/lib/content'
import { spotlight } from '@/lib/missions'

export default async function Home() {
  const c = await getContent()
  const h = c.home, k = c.campaigns.find((x) => x.status === 'active'), m = spotlight(c)
  const own = h.heroPhoneImage || !k?.image, first = own ? { src: h.heroPhoneImage || h.heroImage, alt: h.heroPhoneImage ? h.heroPhoneImageAlt : h.heroImageAlt } : { src: k!.image, alt: k!.imageAlt }
  return (
    <>
      {/* On phones: the child first, then the words. */}
      <section className={`bg-mist sm:hidden ${k ? 'first-mission' : ''}`}>
        <div data-mission={k ? '' : undefined}>
          <Photo {...first} only="phone" sizes="100vw" className="!max-w-none !rounded-none" />
          <div className="wrap enter pt-3.5 pb-8">
            {k && <p className="mb-1.5 flex items-center gap-2.5 leading-tight font-semibold text-ribbon max-[359px]:text-base"><i className="live" aria-hidden />{m!.title} {k.name}</p>}
            <h1 className="text-leaf text-[clamp(1.45rem,7.3vw,2.6rem)]">{h.heroTitle}</h1>
            {k && <div className="mt-3"><Progress c={k} /></div>}
            {h.heroPrimaryLabel && <To href={h.heroPrimaryLink || '/donate'} className="btn btn-give mt-4 w-full">{h.heroPrimaryLabel}</To>}
            <p className="mt-5 leading-normal">{h.heroText}</p>
            {h.heroSecondaryLabel && <More href={h.heroSecondaryLink || '/programmes'} className="mt-2.5">{h.heroSecondaryLabel}</More>}
          </div>
        </div>
      </section>
      <section className="relative isolate overflow-hidden bg-mist max-sm:hidden">
        <Ribbon className="pointer-events-none absolute inset-0 -z-10 size-full text-ribbon opacity-[.13]" />
        <div className="wrap grid gap-10 py-10 lg:min-h-[min(44rem,calc(100dvh-7.25rem))] lg:grid-cols-[1fr_1.02fr] lg:items-center lg:gap-14 lg:py-8">
          <div className="enter">
            <h1 className="h-xl max-w-[13.5ch] text-leaf">{h.heroTitle}</h1>
            <p className="lead mt-5 max-w-[44ch]">{h.heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {h.heroPrimaryLabel && <To href={h.heroPrimaryLink || '/donate'} className="btn btn-give">{h.heroPrimaryLabel}</To>}
              {h.heroSecondaryLabel && <To href={h.heroSecondaryLink || '/programmes'} className="btn bg-white ring-[1.5px] ring-leaf/25 ring-inset hover:ring-leaf">{h.heroSecondaryLabel}</To>}
            </div>
          </div>
          <div className="relative w-full sm:pb-8 lg:justify-self-end">
            <Photo src={h.heroImage} alt={h.heroImageAlt} sizes="(min-width:1024px) 48vw, 100vw" only="wide" maxH={37} fold={14.5} className="rise lg:ml-auto shadow-[0_30px_70px_-30px_rgb(18_56_43/.55)]" />
            {k && (
              <div data-mission className="enter-late relative z-10 mx-3 -mt-8 rounded-2xl bg-white p-5 sm:absolute sm:bottom-0 sm:mx-0 sm:mt-0 sm:w-[21rem] shadow-[0_24px_50px_-20px_rgb(18_56_43/.5)] sm:left-8 lg:left-0">
                <p className="font-semibold text-ribbon">Active mission: {k.name}</p>
                <div className="mt-1"><Progress c={k} /></div>
                <To href={`/donate?for=${k.slug}`} className="btn btn-leaf mt-3 !min-h-11 w-full">Give now</To>
              </div>
            )}
          </div>
        </div>
      </section>
      {h.sections.filter((s: any) => s.visible).map((s: any) => { const Section = SECTIONS[s.key]; return Section ? <Section key={s.key} c={c} /> : null })}
    </>
  )
}
