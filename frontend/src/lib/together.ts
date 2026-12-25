import { inr } from './format'
import type { Campaign, Content } from './types'

/** What is still missing for a mission, in rupees. */
export const left = (k: Campaign) => (k.goal ? Math.max(0, k.goal - (k.raised ?? 0)) : 0)

/** How many people it takes if each gives the same. Always rounded up, never made to look easier than it is. */
export const heads = (missing: number, each: number) => Math.ceil(missing / each)
export function people(n: number): string {
  const up = (unit: number) => String(Math.ceil((n / unit) * 100 - 1e-6) / 100)
  return n > 99_90_000 ? `${up(1e7)} crore` : n > 99_900 ? `${up(1e5)} lakh` : n.toLocaleString('en-IN')
}

export interface TogetherData { slug: string; name: string; missing: number; need: string; amounts: number[]; start: number; title: string; text: string; place: string; population: number }
/** "If this many people give ₹100 each": worked out from the mission's own goal and raised amount. */
export function together(c: Content, k: Campaign | undefined): TogetherData | null {
  const h = c.site, amounts = [...new Set(((h.togetherAmounts ?? []) as { value: number | null }[]).map((a) => a.value ?? 0).filter((v) => v >= 1))].slice(0, 4)
  if (!h.togetherOn || !k || k.status !== 'active' || !amounts.length) return null
  const missing = left(k)
  if (missing <= Math.max(...amounts)) return null
  const say = (s?: string) => (s ?? '').replaceAll('{name}', k.name)
  return { slug: k.slug, name: k.name, missing, need: inr(missing), amounts, start: amounts.includes(100) ? 100 : amounts[0], title: say(h.togetherTitle), text: say(h.togetherText), place: h.togetherPlace ?? '', population: h.togetherPopulation ?? 0 }
}
