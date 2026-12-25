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

test('wishes and the quicker pop-up reach an older website, but not over anyone\'s own choice', async () => {
  const again = async (after: number, occasions: object[]) => {
    await q("delete from _migrations where name = 'content:wishes'")
    await q("update singletons set data = data || jsonb_build_object('popupAfter', $1::int) where key = 'site'", [after])
    await q("update singletons set data = data || jsonb_build_object('occasions', $1::jsonb) where key = 'celebrate'", [JSON.stringify(occasions)])
    await tx(upgradeContent); return content()
  }
  let c = await again(8, [{ name: 'Birthday', title: 'My title' }, { name: 'Graduation', title: 'Own' }])
  assert.equal(c.site.popupAfter, 5)
  assert.deepEqual(c.celebrate.occasions, [{ name: 'Birthday', title: 'My title', wish: 'Happy birthday, {name}!' }, { name: 'Graduation', title: 'Own' }])
  c = await again(12, [{ name: 'Birthday', title: 'My title', wish: '' }])
  assert.equal(c.site.popupAfter, 12); assert.equal(c.celebrate.occasions[0].wish, '')
  assert.equal(await tx(upgradeContent), false, 'runs once')
})

test('the privacy policy explains the question about permission, unless it was rewritten', async () => {
  const again = async (body: string) => {
    await q("delete from _migrations where name = 'content:permission'"); await q("update entries set data = data || jsonb_build_object('body', $1::text) where slug = 'privacy'", [body])
    await tx(upgradeContent); return (await q("select data->>'body' as b from entries where slug = 'privacy'"))[0].b as string
  }
  const b = await again('This website does not use advertising cookies. Videos are shown from YouTube and Instagram, which may set their own cookies, and links may lead to other websites. Their own privacy policies apply there.\n\n## Contact\n\nUs')
  assert.match(b, /advertising cookies\. With your permission/); assert.match(b, /policies apply there\.\n\n## Contact\n\nUs$/)
  assert.equal(await again('My own words'), 'My own words')
})
