import assert from 'node:assert/strict'
import { test } from 'node:test'
import { content, q } from './harness.js'

const { tx } = await import('../src/db.js')
const { upgradeContent } = await import('../src/content/upgrade.js')

test('an older website is brought up to date without losing anyone\'s edits', async () => {
  // Put the first version of the content back, with two things changed by hand.
  const l = (label: string, href: string) => ({ label, href })
  const set = (key: string, d: object) => q('update singletons set data = data || $2::jsonb where key = $1', [key, JSON.stringify(d)])
  await q("delete from _migrations where name = 'content:missions'"); await q("delete from singletons where key = 'celebrate'")
  await q("update singletons set data = data - 'tickerLines' - 'tickerOn' where key = 'site'")
  await set('site', { noticeLink: '/children/chirasvi', phone: '+91 11111 22222' })
  await set('menu', { header: [l('Children', '/children'), l('What we do', '/programmes'), l('About', '/about'), l('Photos and videos', '/media'), l('Stories', '/stories'), l('Get involved', '/get-involved')], footer: [l('My own link', '/children')] })
  await set('pages', { programmesTitle: 'What we do', campaignsTitle: 'Our little ones' })
  await q("delete from _migrations where name = 'content:mission-videos'")
  await q("update entries set data = (data - 'videos') || '{\"image\":\"/images/chirasvi-visit.webp\"}'::jsonb where slug = 'chirasvi'")
  await set('home', { sections: [{ key: 'trust', visible: true }, { key: 'campaign', visible: false }] })

  assert.equal(await tx(upgradeContent), true)
  const c = await content()
  assert.equal(c.menu.header[0].label, 'Missions'); assert.equal(c.menu.header[0].sub.length, 4)
  assert.deepEqual(c.menu.footer, [l('My own link', '/missions')], 'an edited menu stays')
  assert.equal(c.site.phone, '+91 11111 22222'); assert.equal(c.site.noticeLink, '/missions/chirasvi'); assert.equal(c.site.tickerOn, true); assert.ok(c.site.tickerLines.length)
  assert.equal(c.pages.programmesTitle, 'Our Seva'); assert.equal(c.pages.campaignsTitle, 'Our little ones')
  assert.deepEqual(c.home.sections.slice(0, 2), [{ key: 'trust', visible: true }, { key: 'campaign', visible: false }]); assert.ok(c.home.sections.some((s: any) => s.key === 'celebrate'))
  assert.equal(c.celebrate.occasions.length, 4)
  const chirasvi = c.campaigns.find((k: any) => k.slug === 'chirasvi'); assert.equal(chirasvi.image, '/images/chirasvi.webp'); assert.equal(chirasvi.videos.length, 2)
  assert.doesNotMatch(JSON.stringify(c), /"\/children/)
  assert.ok((await q("select 1 from revisions where target = 'singleton:menu' and saved_by = 'Website update'")).length, 'the version before can be restored')
  assert.equal(await tx(upgradeContent), false, 'running again changes nothing')
})
