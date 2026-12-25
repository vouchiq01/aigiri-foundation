import type { Metadata } from 'next'
import { DonatePanel } from '@/components/site/DonatePanel'
import { Ribbon } from '@/components/site/photo'
import { Wall } from '@/components/site/Wall'
import { getContent } from '@/lib/content'
import { giveData, wallData } from '@/lib/give'

export async function generateMetadata(): Promise<Metadata> { const { donate } = await getContent(); return { title: 'Donate', description: donate.intro } }
export default async function Donate() {
  const c = await getContent(), d = c.donate
  const bank = [['Bank', d.bankName], ['Account name', d.accountName], ['Account number', d.accountNumber], ['IFSC', d.ifsc]]
  return (
    <>
      <section className="relative isolate overflow-hidden bg-mist"><Ribbon className="pointer-events-none absolute inset-0 -z-10 size-full text-ribbon opacity-[.13] max-sm:hidden" />
        <div className="wrap py-5 sm:py-7 lg:py-9">
          <div className="mb-3 flex flex-wrap items-baseline sm:mb-6 gap-x-8 gap-y-1"><h1 className="h-lg text-leaf">{d.title}</h1><p className="max-w-[70ch] max-sm:hidden">{d.intro}</p></div>
          <div className="grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
            <DonatePanel g={giveData(c)} />
            <Wall w={wallData(c)} rows={6} className="rounded-2xl bg-white p-4.5 ring-1 ring-line sm:p-7" />
          </div>
        </div>
      </section>
      <div className="tone tone-cream wrap band grid gap-7 sm:gap-14 lg:grid-cols-2 lg:gap-20">
        <div className="space-y-7 sm:space-y-12">
          {bank.every(([, v]) => v) && <section><h2 className="h-md">Bank transfer</h2><dl className="mt-4 border-t border-line">{bank.map(([k, v]) => <div key={k} className="flex gap-4 border-b border-line py-3"><dt className="w-36 shrink-0 text-soft">{k}</dt><dd className="font-semibold break-all">{v}</dd></div>)}</dl></section>}
          {c.faqs.length > 0 && <section><h2 className="h-md mb-2.5 sm:mb-4">Questions people ask</h2><div className="border-t border-line">{c.faqs.map((f) => <details key={f.id} className="group border-b border-line"><summary className="flex list-none items-center justify-between gap-4 py-4 pt-5 text-xl max-sm:py-2.5 max-sm:pt-3 max-sm:text-[1.1rem] max-sm:leading-snug font-semibold [&::-webkit-details-marker]:hidden">{f.question}<span aria-hidden className="text-2xl leading-none text-ribbon transition-transform group-open:rotate-45">+</span></summary><p className="pb-4 text-soft sm:pb-6">{f.answer}</p></details>)}</div></section>}
        </div>
        <section className="space-y-2.5 self-start rounded-3xl bg-white p-4.5 sm:space-y-4 sm:p-9"><h2 className="h-md">Good to know</h2>{[d.taxNote, d.refundNote, d.foreignNote].filter(Boolean).map((t) => <p key={t}>{t}</p>)}</section>
      </div>
    </>
  )
}
