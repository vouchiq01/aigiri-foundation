import Link from 'next/link'
export default function NotFound() {
  return <main className="wrap grid min-h-[70dvh] content-center justify-items-start gap-5 py-20"><h1 className="h-xl max-w-[16ch]">We could not find that page</h1><p className="lead text-soft">It may have moved when the website was rebuilt.</p><div className="flex flex-wrap gap-3"><Link href="/" className="btn btn-leaf">Go to the home page</Link><Link href="/children" className="btn btn-line text-leaf">See the children</Link></div></main>
}
