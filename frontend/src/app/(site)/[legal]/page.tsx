import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Rich } from '@/components/site/ui'
import { getContent } from '@/lib/content'

type P = { params: Promise<{ legal: string }> }
const find = async ({ params }: P) => { const slug = decodeURIComponent((await params).legal); return (await getContent()).legal.find((x) => x.slug === slug) }
export const generateStaticParams = async () => (await getContent()).legal.map((l) => ({ legal: l.slug }))
export async function generateMetadata(p: P): Promise<Metadata> { return { title: (await find(p))?.title } }
export default async function Legal(p: P) {
  const l = await find(p); if (!l) notFound()
  return <article className="wrap max-w-[760px] py-16 md:py-24"><h1 className="h-xl !text-[clamp(2.3rem,4.6vw,3.6rem)]">{l.title}</h1><Rich className="mt-10">{l.body}</Rich></article>
}
