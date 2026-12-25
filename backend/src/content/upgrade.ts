import { isDeepStrictEqual } from 'node:util'
import type { Query } from '../db.js'
import { singletons } from './schema.js'
import { seedEntries, seedSingletons } from './seed.js'

/**
 * Brings a website that already has content up to the current version of the code.
 * New fields receive their starting text. Old wording is replaced only where nobody has changed it.
 */
const seeds = seedSingletons as Record<string, Record<string, any>>
const l = (label: string, href: string) => ({ label, href })

const RENAMED: [key: string, field: string, was: unknown][] = [
  ['menu', 'header', [l('Children', '/missions'), l('What we do', '/programmes'), l('About', '/about'), l('Photos and videos', '/media'), l('Stories', '/stories'), l('Get involved', '/get-involved')]],
  ['menu', 'footer', [l("Children's campaigns", '/missions'), l('What we do', '/programmes'), l('About us', '/about'), l('Ask for help for a child', '/ask-for-help'), l('Become a blood donor', '/blood-donors'), l('Volunteer', '/get-involved'), l('Reviews', '/reviews'), l('Transparency', '/transparency'), l('Contact', '/contact')]],
  ['home', 'heroSecondaryLabel', 'See what we do'],
  ['home', 'sections', ['campaign', 'programmes', 'founder', 'process', 'moments', 'social', 'events', 'reviews', 'news', 'press', 'ways', 'trust'].map((key) => ({ key, visible: key !== 'news' }))],
  ['pages', 'programmesTitle', 'What we do'],
  ['pages', 'programmesIntro', 'Eight areas of work, one belief: healing begins with compassion.'],
  ['pages', 'campaignsTitle', 'One child at a time'],
]
/** /children became /missions. The old addresses still redirect; this keeps the site's own links direct. */
const relink = (data: unknown) => JSON.parse(JSON.stringify(data).replace(/(["(])\/children(?=["/)#?])/g, '$1/missions'))

export async function upgradeContent(q: Query): Promise<boolean> {
  const rename = !(await q("select 1 from _migrations where name = 'content:missions'")).length
  const saved = new Map((await q('select key, data from singletons for update')).map((r) => [r.key as string, r.data as Record<string, any>]))
  let changed = false
  const keep = (target: string, data: unknown) => q('insert into revisions (target, data, saved_by) values ($1,$2,$3)', [target, JSON.stringify(data), 'Website update'])

  for (const s of singletons) {
    const old = saved.get(s.key), seed = seeds[s.key]
    if (!old) { await q('insert into singletons (key, data) values ($1,$2)', [s.key, JSON.stringify(seed)]); changed = true; continue }
    let data = structuredClone(old)
    if (rename) {
      data = relink(data)
      for (const [key, field, was] of RENAMED) if (key === s.key && isDeepStrictEqual(data[field], was)) data[field] = seed[field]
      // Someone arranged the home page by hand: add the new sections at the end of their order.
      if (s.key === 'home') for (const x of seed.sections) if (!data.sections?.some((y: any) => y.key === x.key)) data.sections = [...(data.sections ?? []), x]
    }
    for (const f of s.fields) if (!(f.key in data) && f.key in seed) data[f.key] = seed[f.key]
    if (isDeepStrictEqual(data, old)) continue
    await keep(`singleton:${s.key}`, old)
    await q('update singletons set data = $2, updated_at = now() where key = $1', [s.key, JSON.stringify(data)])
    changed = true
  }
  if (rename) {
    for (const e of await q('select id, data from entries')) {
      const data = relink(e.data)
      if (data.ctaLabel === 'See the children') data.ctaLabel = 'See our missions'
      if (isDeepStrictEqual(data, e.data)) continue
      await keep(`entry:${e.id}`, e.data)
      await q('update entries set data = $2, updated_at = now() where id = $1', [e.id, JSON.stringify(data)])
      changed = true
    }
    await q("insert into _migrations (name) values ('content:missions')")
  }
  // Chirasvi's own photo and her first videos. Runs once, and leaves a photo or videos chosen by hand alone.
  if (!(await q("select 1 from _migrations where name = 'content:mission-videos'")).length) {
    const seed = seedEntries.campaigns.find((s) => s.slug === 'chirasvi')!.data as Record<string, any>
    for (const e of await q("select id, collection, slug, data from entries where (collection = 'campaigns' and slug = 'chirasvi') or collection = 'legal'")) {
      const data = structuredClone(e.data)
      if (e.collection === 'legal') data.body = String(data.body ?? '').replace('Videos are shown from YouTube, and links may lead to other websites such as Instagram.', 'Videos are shown from YouTube and Instagram, which may set their own cookies, and links may lead to other websites.')
      else {
        if (data.image === '/images/chirasvi-visit.webp') { data.image = seed.image; data.imageAlt = seed.imageAlt }
        if (!('videos' in data)) data.videos = seed.videos
      }
      if (isDeepStrictEqual(data, e.data)) continue
      await keep(`entry:${e.id}`, e.data)
      await q('update entries set data = $2, updated_at = now() where id = $1', [e.id, JSON.stringify(data)])
      changed = true
    }
    await q("insert into _migrations (name) values ('content:mission-videos')")
  }
  // Wishes in the moving bar, and the pop-up after five seconds. Runs once, and only where nobody chose something else.
  if (!(await q("select 1 from _migrations where name = 'content:wishes'")).length) {
    for (const { key, data: old } of await q("select key, data from singletons where key in ('celebrate', 'site')")) {
      const data = structuredClone(old)
      if (key === 'site' && data.popupAfter === 8) data.popupAfter = seeds.site!.popupAfter
      if (key === 'celebrate') for (const o of data.occasions ?? []) { const s = seeds.celebrate!.occasions.find((x: any) => x.name === o.name); if (s && !('wish' in o)) o.wish = s.wish }
      if (isDeepStrictEqual(data, old)) continue
      await keep(`singleton:${key}`, old)
      await q('update singletons set data = $2, updated_at = now() where key = $1', [key, JSON.stringify(data)])
      changed = true
    }
    await q("insert into _migrations (name) values ('content:wishes')")
  }
  // The privacy policy explains the question about permission. Runs once, and leaves wording changed by hand alone.
  if (!(await q("select 1 from _migrations where name = 'content:permission'")).length) {
    const was = 'Videos are shown from YouTube and Instagram, which may set their own cookies, and links may lead to other websites. Their own privacy policies apply there.'
    const now = String(seedEntries.legal!.find((s) => s.slug === 'privacy')!.data.body).split('advertising cookies. ')[1]!.split('\n\n## ')[0]!
    for (const e of await q("select id, data from entries where collection = 'legal' and slug = 'privacy'")) {
      if (!String(e.data.body).includes(was)) continue
      await keep(`entry:${e.id}`, e.data)
      await q('update entries set data = $2, updated_at = now() where id = $1', [e.id, JSON.stringify({ ...e.data, body: String(e.data.body).replace(was, now) })])
      changed = true
    }
    await q("insert into _migrations (name) values ('content:permission')")
  }
  return changed
}
