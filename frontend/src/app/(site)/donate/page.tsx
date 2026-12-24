import type { Metadata } from 'next'
import { DonateForm } from '@/components/site/DonateForm'
import { Pic } from '@/components/site/ui'
import { getContent } from '@/lib/content'
import { day, inr } from '@/lib/format'

export async function generateMetadata(): Promise<Metadata> { const { donate } = await getContent(); return { title: 'Donate', description: donate.intro } }
export default async function Donate() {
  const c = await getContent(), d = c.donate
  const bank = [['Bank', d.bankName], ['Account name', d.accountName], ['Account number', d.accountNumber], ['IFSC', d.ifsc]]
  return (
    <>
      <section className="on-dark relative isolate bg-leaf text-white">
        {/* Hidden on phones, where the form covers it: the page opens faster there. */}
        <div className="absolute inset-y-0 left-0 -z-10 w-[62%] overflow-hidden max-lg:hidden"><Pic src={d.image} alt="" sizes="62vw" className="opacity-40" /><div className="absolute inset-0 bg-linear-to-r from-leaf/25 via-leaf/50 to-leaf" /></div>
        <div className="wrap grid gap-10 py-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-20">
          <div className="lg:sticky lg:top-32 lg:self-start"><h1 className="h-xl">{d.title}</h1><p className="lead mt-6 max-w-[42ch]">{d.intro}</p></div>
          <DonateForm amounts={d.amounts} campaigns={c.campaigns.filter((k) => k.status === 'active').map((k) => ({ slug: k.slug, name: k.name }))} upiName={d.upiName} siteName={c.site.name} logo={c.site.logo} whatsapp={c.site.whatsapp} taxNote={d.taxNote} />
        </div>
      </section>
      <div className="wrap band grid gap-14 lg:grid-cols-2 lg:gap-20">
        <div className="space-y-12">
          {bank.every(([, v]) => v) && <section><h2 className="h-md">Bank transfer</h2><dl className="mt-4 border-t border-line">{bank.map(([k, v]) => <div key={k} className="flex gap-4 border-b border-line py-3"><dt className="w-36 shrink-0 text-soft">{k}</dt><dd className="font-semibold break-all">{v}</dd></div>)}</dl></section>}
          {c.faqs.length > 0 && <section><h2 className="h-md mb-4">Questions people ask</h2><div className="border-t border-line">{c.faqs.map((f) => <details key={f.id} className="group border-b border-line"><summary className="flex list-none items-center justify-between gap-4 py-4 pt-5 text-xl font-semibold [&::-webkit-details-marker]:hidden">{f.question}<span aria-hidden className="text-2xl leading-none text-ribbon transition-transform group-open:rotate-45">+</span></summary><p className="pb-6 text-soft">{f.answer}</p></details>)}</div></section>}
        </div>
        <div className="space-y-12">
          {c.donors.length > 0 && <section><h2 className="h-md mb-4">Recent supporters</h2><ul className="border-t border-line">{c.donors.map((x, i) => <li key={i} className="border-b border-line py-4"><p className="flex justify-between gap-4"><b>{x.name || 'A well-wisher'}</b><span className="font-semibold text-ribbon">{inr(x.amount, true)}</span></p>{x.message && <p className="mt-1">{x.message}</p>}<p className="text-base text-soft">{day(x.at)}</p></li>)}</ul></section>}
          <section className="space-y-4 rounded-3xl bg-mist p-7 sm:p-9"><h2 className="h-md">Good to know</h2>{[d.taxNote, d.refundNote, d.foreignNote].filter(Boolean).map((t) => <p key={t}>{t}</p>)}</section>
        </div>
      </div>
    </>
  )
}
