import Link from 'next/link'
/** `inside`: within the site's own frame, which already has the main part of the page. */
export function Lost({ inside = false }: { inside?: boolean }) {
  const Tag = inside ? 'div' : 'main'
  return <><title>Page not found</title><Tag className="wrap grid min-h-[70dvh] content-center justify-items-start gap-5 py-20 max-sm:min-h-[52dvh] max-sm:gap-3 max-sm:py-10"><h1 className="h-xl max-w-[16ch]">We could not find that page</h1><p className="lead text-soft">It may have moved when the website was rebuilt.</p><div className="flex flex-wrap gap-3"><Link href="/" className="btn btn-leaf">Go to the home page</Link><Link href="/missions" className="btn btn-line text-leaf">See our missions</Link></div></Tag></>
}
