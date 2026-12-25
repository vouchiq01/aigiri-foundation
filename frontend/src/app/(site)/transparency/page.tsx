import { FileText } from 'lucide-react'
import type { Metadata } from 'next'
import { Registrations } from '@/components/site/HomeSections'
import { PageTop } from '@/components/site/photo'
import { More } from '@/components/site/ui'
import { getContent } from '@/lib/content'

export const metadata: Metadata = { title: 'Transparency', description: 'Registration numbers, certificates, reports and how Aigiri Foundation decides which child to help.' }
export default async function Transparency() {
  const c = await getContent()
  return (
    <>
      <PageTop title={c.home.trustTitle} intro={c.home.trustText} />
      <div className="tone tone-cream wrap band grid gap-8 sm:gap-14 lg:grid-cols-2 lg:gap-20">
        <section><h2 className="h-md mb-2.5 sm:mb-5">Registrations</h2><Registrations c={c} /></section>
        <div className="space-y-8 sm:space-y-12">
          {c.documents.length > 0 && <section><h2 className="h-md mb-2.5 sm:mb-5">Reports and certificates</h2><ul className="border-t border-line">{c.documents.map((d) => <li key={d.id} className="border-b border-line"><a href={d.file} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 py-4 font-semibold hover:text-ribbon"><FileText className="size-6 shrink-0 text-ribbon" aria-hidden />{d.title}{d.year && <span className="ml-auto font-normal text-soft">{d.year}</span>}</a></li>)}</ul></section>}
          <section><h2 className="h-md mb-2.5 sm:mb-5">{c.home.processTitle}</h2><ol className="border-t border-line">{c.home.processSteps.map((s: any, i: number) => <li key={i} className="grid grid-cols-[2.5rem_1fr] border-b border-line py-4 max-sm:py-2.5 max-sm:leading-normal"><span className="text-2xl leading-tight font-[650] text-ribbon">{i + 1}</span><span><b className="block">{s.title}</b><span className="text-soft">{s.text}</span></span></li>)}</ol></section>
          <section className="rounded-3xl bg-white p-4.5 sm:p-7"><h2 className="h-md">Refunds</h2><p className="mt-2">{c.donate.refundNote}</p><More href="/refunds" className="mt-3">Read the policy</More></section>
        </div>
      </div>
    </>
  )
}
