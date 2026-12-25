import { answer, recall, remember } from './permission'

/** When the mission pop-up may show. Remembered in this browser only, and only if the visitor agreed. */
const KEY = 'mission-popup'

/** Not over the mission's own page, a payment, a family writing to ask for help, or the legal pages. */
export const isQuiet = (path: string, mission: string) => path === mission || ['/donate', '/ask-for-help', '/privacy', '/refunds'].includes(path)

/** No pop-up for this many days. A new mission may still introduce itself; after a gift ('*') nothing does. */
export function hush(slug: string, days: number) {
  try { remember(localStorage, KEY, JSON.stringify({ slug, until: Date.now() + days * 86_400_000 })) } catch {}
}
export function isDue(slug: string): boolean {
  try {
    if (answer() === 'no') return false // It could not know that it was closed, and would come back on every visit.
    const was = JSON.parse(recall(localStorage, KEY) ?? 'null')
    return !(was && was.until > Date.now() && (was.slug === slug || was.slug === '*'))
  } catch { return false } // Without a memory it would open on every page: better not at all.
}
