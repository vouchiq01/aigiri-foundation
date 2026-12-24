'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { inr } from '@/lib/format'

/** Amount picker that carries the choice into the donate page. */
export function QuickGive({ amounts, campaign = '', label = 'Donate', dark = false }: { amounts: { value: number }[]; campaign?: string; label?: string; dark?: boolean }) {
  const router = useRouter()
  const list = amounts.filter((a) => a.value)
  const [v, setV] = useState(list[1]?.value ?? list[0]?.value ?? 1000)
  return (
    <form onSubmit={(e) => { e.preventDefault(); router.push(`/donate?amount=${v}${campaign ? `&for=${campaign}` : ''}`) }}>
      <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <legend className="sr-only">Choose an amount</legend>
        {list.map((a) => (
          <label key={a.value} className={`relative grid min-h-12 cursor-pointer place-items-center rounded-lg pt-1 font-semibold ring-[1.5px] ring-inset has-checked:ring-[3px] has-focus-visible:outline-3 ${dark ? 'ring-white/35 has-checked:bg-white/12 has-checked:ring-marigold' : 'ring-line has-checked:bg-mist has-checked:ring-leaf'}`}>
            <input type="radio" name="amount" value={a.value} checked={v === a.value} onChange={() => setV(a.value)} className="sr-only" />{inr(a.value, true)}
          </label>
        ))}
      </fieldset>
      <button className="btn btn-give mt-3 w-full">{label}</button>
    </form>
  )
}
