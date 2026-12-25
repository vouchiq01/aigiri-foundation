import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { emptyFor, validate } from '../content/fields.js'
import { collections, forms, singletons } from '../content/schema.js'
import { q } from '../db.js'
import { env } from '../env.js'
import { byIp } from '../gate.js'
import { bad, notFound } from '../http.js'
import { liveStream } from '../live.js'
import { notify } from '../notify.js'
import { syncIfDue } from '../social/sync.js'

export const publicRoutes = Router()

/** Everything the public site shows, in one cacheable response. Nothing private may be added here. */
export async function buildContent() {
  const builtAt = Date.now() // before reading, so a change made meanwhile counts as newer
  const [docs, rows, posts, totals, donors, top, sizes] = await Promise.all([
    q('select key, data from singletons'),
    q('select id, collection, slug, data from entries where published order by position, created_at desc'),
    q('select id, provider, external_id, kind, caption, permalink, thumb_url, published_at from social_posts where not hidden order by pinned desc, published_at desc limit 24'),
    q("select campaign_id, sum(amount_paise) as paise, count(*)::int as donors from donations where status = 'confirmed' and campaign_id is not null group by campaign_id"),
    q("select d.donor_name, d.anonymous, d.amount_paise, d.message, d.confirmed_at, d.occasion, d.honouree, e.data->>'name' as mission from donations d left join entries e on e.id = d.campaign_id and e.published where d.status = 'confirmed' order by d.confirmed_at desc limit 24"),
    // Gifts by one person are added together by phone number. Unnamed gifts always stand alone, so they never point to anyone.
    q(`select (array_agg(donor_name order by confirmed_at desc))[1] as name, bool_or(anonymous or donor_name = '') as hidden, sum(amount_paise) as paise, count(*)::int as gifts
       from (select *, case when anonymous or donor_name = '' or length(regexp_replace(donor_phone, '\\D', '', 'g')) < 10 then id::text else right(regexp_replace(donor_phone, '\\D', '', 'g'), 10) end as who from donations where status = 'confirmed') d
       group by who order by paise desc, max(confirmed_at) desc limit 10`),
    q('select url, width, height from media where width > 0 and height > 0'),
  ])
  const saved = new Map(docs.map((d) => [d.key, d.data]))
  const single = Object.fromEntries(singletons.map((s) => [s.key, { ...emptyFor(s.fields), ...saved.get(s.key) }])) as Record<string, any>
  const online = new Map(totals.map((t) => [t.campaign_id, t]))
  const lists = Object.fromEntries(collections.map((c) => [c.key, rows.filter((r) => r.collection === c.key).map((r) => {
    const item: Record<string, any> = { ...emptyFor(c.fields), ...r.data, id: r.id, slug: r.slug }
    if (c.key === 'campaigns') {
      const o = online.get(r.id)
      const viaSite = Math.round(Number(o?.paise ?? 0) / 100)
      item.raised = item.raisedBase == null ? null : Number(item.raisedBase) + viaSite // unknown until the admin gives the amount raised elsewhere
      item.onlineDonors = o?.donors ?? 0
      delete item.raisedBase
    }
    return item
  })])) as Record<string, any[]>
  return {
    builtAt, ...single, ...lists,
    social: posts.map((p) => ({ id: p.id, provider: p.provider, externalId: p.external_id, kind: p.kind, caption: p.caption, permalink: p.permalink, thumb: p.thumb_url, publishedAt: p.published_at })),
    donors: single.donate.showDonors ? donors.map((d) => ({ name: d.anonymous ? '' : d.donor_name, amount: Math.round(Number(d.amount_paise) / 100), message: d.anonymous ? '' : d.message, at: d.confirmed_at, mission: d.mission ?? '', occasion: d.occasion, honouree: d.anonymous ? '' : d.honouree })) : [],
    topDonors: single.donate.showDonors ? top.map((d) => ({ name: d.hidden ? '' : d.name, amount: Math.round(Number(d.paise) / 100), gifts: d.gifts })) : [],
    photoSizes: Object.fromEntries(sizes.map((m) => [m.url, [m.width, m.height]])),
    payments: { razorpay: Boolean(env.razorpayKeyId && env.razorpayKeySecret) },
  }
}

publicRoutes.get('/content', async (_req, res) => {
  syncIfDue().catch(() => {})
  res.set('Cache-Control', 'no-store').json(await buildContent())
})
publicRoutes.get('/live', liveStream)

const formLimit = rateLimit({ keyGenerator: byIp, windowMs: 15 * 60_000, limit: 12, standardHeaders: true, legacyHeaders: false, message: { error: 'You have sent several forms already. Please try again in a few minutes, or message us on WhatsApp.' } })

publicRoutes.post('/forms/:type', formLimit, async (req, res) => {
  const form = Object.hasOwn(forms, req.params.type as string) ? forms[req.params.type as string] : undefined
  if (!form) throw notFound('Unknown form')
  if (req.body?.website) { res.json({ ok: true }); return } // honeypot: only bots fill the hidden field
  const v = validate(form.fields, req.body)
  if (!v.ok) throw bad('Please check the highlighted fields', v.errors)
  if (req.params.type !== 'review' && v.data.phone.replace(/\D/g, '').length < 10) throw bad('Please check the highlighted fields', { phone: 'Please enter a 10-digit phone number' })
  if (req.params.type === 'help' && v.data.childAge >= 18) throw bad('We can only raise funds for children under 18.', { childAge: 'We can only help children under 18' })
  await q('insert into submissions (type, data) values ($1,$2)', [req.params.type, JSON.stringify(v.data)])
  notify(`New: ${form.label}`, { Name: v.data.name, Phone: v.data.phone }) // details stay in the admin, not in email
  res.status(201).json({ ok: true })
})
