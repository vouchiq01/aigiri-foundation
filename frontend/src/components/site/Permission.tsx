'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { answer, askAgain, decide, onAsk, setNeeded } from '@/lib/permission'

/** Asks once, quietly, at the bottom of the screen. Both answers are equally easy to give. */
export function Permission({ on, text }: { on: boolean; text: string }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    setNeeded(on)
    if (!on) return
    const id = answer() ? 0 : window.setTimeout(() => setOpen(true), 900), off = onAsk(() => setOpen(true))
    return () => { clearTimeout(id); off() }
  }, [on])
  if (!on || !open) return null
  const say = (a: 'yes' | 'no') => { decide(a); setOpen(false) }
  return (
    <section aria-label="Your permission" className="permission no-print fixed inset-x-3 bottom-[calc(4.9rem+env(safe-area-inset-bottom))] z-40 rounded-2xl bg-white p-4 shadow-[0_18px_50px_-12px_rgb(18_56_43/.45)] ring-1 ring-line sm:inset-x-0 sm:bottom-0 sm:flex sm:items-center sm:justify-center sm:gap-6 sm:rounded-none sm:px-6 sm:py-2">
      <p className="text-base leading-snug sm:max-w-[72ch]">{text} <Link href="/privacy" className="font-semibold underline underline-offset-4">Privacy policy</Link></p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-0 sm:flex sm:shrink-0"><button type="button" onClick={() => say('no')} className="btn btn-wa !min-h-11 !px-3">No, thanks</button><button type="button" onClick={() => say('yes')} className="btn btn-leaf !min-h-11 !px-3">Yes, that is fine</button></div>
    </section>
  )
}
export const ChangePermission = ({ className }: { className?: string }) => <button type="button" onClick={askAgain} className={className}>Cookie choices</button>
