'use client'
import { useEffect, useState } from 'react'
import type { GiveData, GiveStart } from '@/lib/give'
import { GivePanel, startFrom } from './GivePanel'

/** The panel on the donate page itself. Reads the amount, mission or occasion from the address, if a link carried one. */
export function DonatePanel({ g }: { g: GiveData }) {
  const [start, setStart] = useState<GiveStart>({})
  useEffect(() => { if (location.search) setStart(startFrom(new URLSearchParams(location.search))) }, [])
  return <GivePanel key={JSON.stringify(start)} g={g} start={start} className="rounded-2xl ring-1 ring-line" />
}
