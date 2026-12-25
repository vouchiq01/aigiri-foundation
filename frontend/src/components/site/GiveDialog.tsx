'use client'
import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { GiveData, GiveStart } from '@/lib/give'
import { GivePanel, startFrom } from './GivePanel'

/** Any link to /donate, anywhere on the site, opens the QR code right there instead of loading a page. */
export function GiveDialog({ g }: { g: GiveData }) {
  const [open, setOpen] = useState<(GiveStart & { key: number }) | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || location.pathname === '/donate') return
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank') return
      const u = new URL(a.href)
      if (u.origin !== location.origin || u.pathname !== '/donate') return
      e.preventDefault(); setOpen({ ...startFrom(u.searchParams), key: Date.now() })
    }
    window.addEventListener('click', click, true); return () => window.removeEventListener('click', click, true)
  }, [])
  useEffect(() => { if (open && !ref.current?.open) ref.current?.showModal() }, [open])
  return (
    <dialog ref={ref} onClose={() => setOpen(null)} onClick={(e) => { if (e.target === ref.current) ref.current?.close() }} aria-label="Donate" className="give-dialog pop m-auto max-h-[96dvh] w-[min(52rem,100vw-1.25rem)] max-w-none overflow-y-auto rounded-2xl bg-white p-0 text-ink backdrop:bg-leaf/60">
      {open && <><div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white py-2 pr-2 pl-5 sm:pl-8"><p className="h-md pt-1 font-[650]">Give now</p><button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="grid size-11 place-items-center rounded-md hover:bg-mist"><X aria-hidden /></button></div><GivePanel key={open.key} g={g} start={open} /></>}
    </dialog>
  )
}
