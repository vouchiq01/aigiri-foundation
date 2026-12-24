'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

const base = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:4100' : '')

/** Listens for changes made in the admin and refreshes the open page in place. */
export function Live({ builtAt }: { builtAt: number }) {
  const router = useRouter()
  const at = useRef(builtAt)
  useEffect(() => { at.current = builtAt }, [builtAt])
  useEffect(() => {
    let es: EventSource | undefined
    const open = () => {
      if (es || document.hidden) return
      es = new EventSource(`${base}/api/public/live`)
      es.addEventListener('hello', (e) => { if (Number((e as MessageEvent).data) > at.current) router.refresh() })
      es.addEventListener('content', () => router.refresh())
    }
    const toggle = () => { if (document.hidden) { es?.close(); es = undefined } else { open(); router.refresh() } }
    open()
    document.addEventListener('visibilitychange', toggle)
    return () => { es?.close(); document.removeEventListener('visibilitychange', toggle) }
  }, [router])
  return null
}
