import { inr } from './format'
import { heads, people, together } from './together'
import type { Campaign, Content } from './types'
import { video } from './video'

export const STATUS: Record<string, string> = { active: 'Active mission', paused: 'Active mission, on hold', completed: 'Successful mission', past: 'Past mission' }
/** Which part of the missions page each one stands in. */
export const WHERE: Record<string, string> = { active: 'active', paused: 'active', completed: 'successful', past: 'past' }

/** A mission's videos that can be played, in the order set in the admin. */
export const clips = (k: Campaign) => (k.videos ?? []).flatMap((x) => { const v = video(x.url); return v ? [{ v, title: x.title || `A video about ${k.name}`, cover: x.cover, poster: k.image }] : [] })

export interface Spotlight { slug: string; name: string; condition: string; href: string; label: string; title: string; short: string; goal: string; raised: string; pct: number | null; others: number; each: string; summary: string; image: string; imageAlt: string; heading: string; after: number }
/** The mission to point at from every page: the first one collecting now. Nothing is active, nothing is shown. */
export function spotlight(c: Content): Spotlight | null {
  const live = c.campaigns.filter((k) => k.status === 'active'), k = live[0]
  if (!k) return null
  const goal = k.goal ? inr(k.goal) : '', raised = k.goal && k.raised != null ? inr(k.raised) : '', t = together(c, k)
  return {
    slug: k.slug, name: k.name, condition: k.condition, href: `/missions/${k.slug}`, goal, raised, others: live.length - 1,
    label: (c.site.missionLabel || 'Help {name}').replaceAll('{name}', k.name), title: c.site.missionTitle || 'Active mission',
    summary: k.summary, image: k.image, imageAlt: k.imageAlt, heading: (c.site.popupTitle || '{name} needs our help').replaceAll('{name}', k.name), after: Math.max(3, c.site.popupAfter ?? 8),
    each: t ? `${inr(t.start, true)} each from ${people(heads(t.missing, t.start))} people completes it.` : '',
    short: raised ? `${raised} of ${goal}` : goal && `${goal} needed`, pct: raised ? Math.min(100, (k.raised! / k.goal!) * 100) : null,
  }
}
