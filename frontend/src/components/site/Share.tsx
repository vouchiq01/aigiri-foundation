'use client'
import { Check, Link2 } from 'lucide-react'
import { useState } from 'react'
import { siteUrl } from '@/lib/format'
import { WhatsApp } from './icons'

export function Share({ path, text, dark = false }: { path: string; text: string; dark?: boolean }) {
  const [done, setDone] = useState(false)
  const url = siteUrl + path
  const copy = async () => { try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2500) } catch { window.prompt('Copy this link', url) } }
  return (
    <div className="flex flex-wrap gap-2 max-[359px]:text-[.95rem] max-sm:gap-1">
      <a href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener noreferrer" className="btn btn-wa max-sm:px-4"><WhatsApp className="-mt-1 size-6 text-[#25d366]" />Share on WhatsApp</a>
      <button type="button" onClick={copy} className={`btn max-sm:px-3 ${dark ? 'text-white' : 'text-leaf'} hover:underline`}>{done ? <Check className="-mt-1 size-5" aria-hidden /> : <Link2 className="-mt-1 size-5" aria-hidden />}<span aria-live="polite">{done ? 'Link copied' : 'Copy link'}</span></button>
    </div>
  )
}
