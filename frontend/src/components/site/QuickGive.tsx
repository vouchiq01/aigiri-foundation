'use client'
import Link from 'next/link'
import { useState } from 'react'
import { inr } from '@/lib/format'

/** Pick an amount; the button opens the QR code for it. */
export function QuickGive({ amounts, campaign = '', label = 'Donate' }: { amounts: { value: number }[]; campaign?: string; label?: string }) {
  const list = amounts.filter((a) => a.value).slice(0, 4)
  const [v, setV] = useState(list[1]?.value ?? list[0]?.value ?? 1000)
  return (
    <>
      <fieldset className="grid grid-cols-4 gap-2 max-[359px]:gap-1.5 max-[359px]:text-[.95rem]">
        <legend className="sr-only">Choose an amount</legend>
        {list.map((a) => (
          <label key={a.value} data-on={v === a.value || undefined} className="grid min-h-12 cursor-pointer place-items-center rounded-lg bg-white pt-1 font-semibold ring-[1.5px] ring-line ring-inset has-checked:bg-leaf has-checked:text-white has-checked:ring-leaf max-sm:data-on:bg-leaf max-sm:data-on:text-white max-sm:data-on:ring-leaf has-focus-visible:outline-3">
            <input type="radio" name="amount" value={a.value} checked={v === a.value} onChange={() => setV(a.value)} className="sr-only" />{inr(a.value, true)}
          </label>
        ))}
      </fieldset>
      <Link href={`/donate?amount=${v}${campaign ? `&for=${campaign}` : ''}`} className="btn btn-give mt-3 w-full">{label}</Link>
    </>
  )
}
