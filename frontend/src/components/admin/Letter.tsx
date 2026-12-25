'use client'
import { Download, Printer } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { WhatsApp } from '@/components/site/icons'
import { waNumber } from '@/lib/format'
import { type Letter, letterMessage, letterPdf } from '@/lib/letter'
import { Dialog, btn, useAdmin } from './kit'

function Page({ l }: { l: Letter }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">{l.logo && <img src={l.logo} alt="" width={72} height={72} className="size-18 shrink-0 object-contain" />}<p className="min-w-0 leading-tight"><b className="text-xl">{l.org}</b><span className="block text-base text-soft">{l.address}</span><span className="block text-base break-words text-soft">{l.contact}</span></p></div>
      <p>{l.date}</p><p>{l.dear}</p>
      {l.wish && <p className="text-[1.4rem] leading-tight font-[650]">{l.wish}</p>}
      <p>{l.text}</p>
      <dl className="grid grid-cols-[9rem_1fr] gap-y-1 border-y border-line py-3">{l.rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd className="break-all">{v}</dd></div>)}</dl>
      <p>With gratitude,<br /><b>{l.org}</b></p><p className="text-base text-soft">{l.note}</p>
    </div>
  )
}
/** Opens the donor's own chat with the thank-you already written. Nothing when there is no usable number. */
export function ThankOnWhatsApp({ phone, l, className = btn.plain }: { phone: string; l: Letter; className?: string }) {
  const to = waNumber(phone)
  return to ? <a className={className} href={`https://wa.me/${to}?text=${encodeURIComponent(letterMessage(l))}`} target="_blank" rel="noreferrer"><WhatsApp />Thank on WhatsApp</a> : null
}
export function LetterDialog({ l, phone, onClose }: { l: Letter; phone: string; onClose: () => void }) {
  const { toast } = useAdmin()
  const [busy, setBusy] = useState(false)
  const chat = !!waNumber(phone)
  const save = async () => {
    setBusy(true)
    try {
      const a = document.createElement('a'), url = URL.createObjectURL(await letterPdf(l))
      a.href = url; a.download = `thank-you-${l.rows[0]?.[1] ?? 'letter'}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60_000)
      toast('The letter is in your downloads')
    } catch { toast('The letter could not be saved. Please try Print.', true) } finally { setBusy(false) }
  }
  return (
    <Dialog title="Thank-you letter" onClose={onClose}>
      <div className="p-2"><Page l={l} /></div>
      <div className="sticky bottom-0 -mx-5 mt-4 -mb-5 border-t border-line bg-white px-5 py-3">
        <div className="flex flex-wrap gap-2">
          <ThankOnWhatsApp phone={phone} l={l} className={btn.main} />
          <button className={chat ? btn.plain : btn.main} disabled={busy} onClick={save}><Download className="size-5" aria-hidden />{busy ? 'Making it' : 'Download PDF'}</button>
          <button className={btn.plain} onClick={() => print()}><Printer className="size-5" aria-hidden />Print</button>
        </div>
        <p className="mt-2 text-base leading-snug text-soft">{chat ? 'WhatsApp opens this donor’s chat with the words ready. To send the letter too, download it and attach it there.' : 'This donor did not leave a phone number, so download the letter.'}</p>
      </div>
      {createPortal(<div className="print-only"><Page l={l} /></div>, document.body)}
    </Dialog>
  )
}
