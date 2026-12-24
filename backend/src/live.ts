import type { Request, Response } from 'express'
import { env } from './env.js'

const clients = new Set<Response>()
let changedAt = 0

/** Server-Sent Events: every open page of the site listens here and refreshes itself on a change. */
export function liveStream(req: Request, res: Response) {
  if (clients.size > 2000) { res.status(503).end(); return }
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' })
  res.flushHeaders()
  // A page may have loaded just before a change and connected just after it: this lets it notice.
  res.write(`retry: 10000\nevent: hello\ndata: ${changedAt}\n\n`)
  clients.add(res)
  const beat = setInterval(() => res.write(': ping\n\n'), 25_000)
  req.on('close', () => { clearInterval(beat); clients.delete(res) })
}

let timer: NodeJS.Timeout | undefined
/** Clears the website's cache, then tells open pages to refresh. Bursts of edits are grouped. */
export function contentChanged() {
  changedAt = Date.now()
  clearTimeout(timer)
  timer = setTimeout(async () => {
    try {
      const r = await fetch(`${env.siteUrl}/api/revalidate`, { method: 'POST', headers: { 'x-revalidate-secret': env.revalidateSecret }, signal: AbortSignal.timeout(8000) })
      if (!r.ok) console.warn('revalidate answered', r.status)
    } catch (err) { console.warn('could not reach the website to refresh it:', (err as Error).message) }
    for (const c of clients) c.write('event: content\ndata: 1\n\n')
  }, 150)
  timer.unref()
}
