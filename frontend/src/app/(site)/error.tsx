'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="wrap grid min-h-[60dvh] content-center justify-items-start gap-5 py-20"><h1 className="h-lg">This page did not load</h1><p className="lead max-w-[50ch] text-soft">The website is waking up or your connection dropped. Please try again.</p><button onClick={reset} className="btn btn-leaf">Try again</button></div>
}
