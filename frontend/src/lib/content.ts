import 'server-only'
import { cache } from 'react'
import fallback from './fallback.json'
import type { Content } from './types'

const API = (process.env.API_URL || 'http://localhost:4100').replace(/\/$/, '')

/**
 * All public content in one request. Cached until the admin saves something (tag "content"), or five minutes.
 * If the backend is unreachable while building, the bundled copy is used; at runtime a failed
 * refresh keeps the last good page online instead.
 */
export const getContent = cache(async (): Promise<Content> => {
  try {
    const r = await fetch(`${API}/api/public/content`, { next: { tags: ['content'], revalidate: 300 }, signal: AbortSignal.timeout(20_000) })
    if (!r.ok) throw new Error(`content API answered ${r.status}`)
    return await r.json()
  } catch (err) {
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw err
    console.warn('Backend not reachable during build, using the bundled content')
    return fallback as unknown as Content
  }
})
