import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { base, call, content, editor, owner, pw, site_ } from './harness.js'

const { parseFeed, youtubeId } = await import('../src/social/youtube.js')
const { savePosts } = await import('../src/social/sync.js')

test('content comes seeded and holds nothing private', async () => {
  const c = await content()
  assert.equal(c.programmes.length, 8)
  assert.equal(c.campaigns[0].slug, 'chirasvi')
  assert.equal(c.campaigns[0].raised, null, 'unknown totals stay unknown')
  assert.equal(c.campaigns[1].raised, 18000000)
  assert.doesNotMatch(JSON.stringify(c), /"[^"]*(password|token|encrypted|phone_|donor_phone|donor_email|raisedBase|utr)[^"]*":/i)
})

test('setup works once; sign-in and the CSRF header are enforced', async () => {
  assert.ok(owner && editor)
  assert.equal((await call('POST', '/api/admin/setup', { name: 'Second', email: 'x@example.org', password: pw })).status, 409)
  assert.equal((await call('POST', '/api/admin/login', { email: 'owner@example.org', password: 'wrong-password' })).status, 401)
  assert.equal((await call('GET', '/api/admin/me')).status, 401)
  assert.equal((await call('PUT', '/api/admin/singletons/home', {}, owner, { 'x-aigiri-admin': '' })).status, 403)
})

test('every admin route refuses visitors', async () => {
  for (const [m, u] of [['GET', 'overview'], ['GET', 'donations'], ['GET', 'submissions'], ['GET', 'users'], ['GET', 'social'], ['GET', 'media'], ['POST', 'media'], ['PUT', 'singletons/donate'], ['GET', 'revisions?target=singleton:donate']])
    assert.equal((await call(m, '/api/admin/' + u, m === 'GET' ? undefined : {})).status, 401, `${m} ${u}`)
})

test('an edit goes live, tells the website to refresh, and can be undone', async () => {
  const { data } = (await call('GET', '/api/admin/singletons/home', undefined, editor)).body
  const before = site_.refreshes
  const r = await call('PUT', '/api/admin/singletons/home', { data: { ...data, heroTitle: 'A new headline' } }, editor)
  assert.equal(r.status, 200)
  assert.equal((await content()).home.heroTitle, 'A new headline')
  await new Promise((r) => setTimeout(r, 600))
  assert.ok(site_.refreshes > before)
  const revs = (await call('GET', '/api/admin/revisions?target=singleton:home', undefined, editor)).body
  assert.equal(revs[0].data.heroTitle, data.heroTitle)
})

test('dangerous links are refused', async () => {
  const { data } = (await call('GET', '/api/admin/singletons/home', undefined, owner)).body
  for (const bad of ['javascript:alert(1)', '//evil.example', 'data:text/html,x']) {
    const r = await call('PUT', '/api/admin/singletons/home', { data: { ...data, heroPrimaryLink: bad } }, owner)
    assert.equal(r.status, 400); assert.ok(r.body.fields.heroPrimaryLink)
  }
})

test('items can be added, hidden, reordered and deleted', async () => {
  const add = (text: string) => call('POST', '/api/admin/entries/reviews', { data: { name: 'Asha', text } }, editor)
  const a = (await add('one')).body, b = (await add('two')).body
  assert.equal(b.slug, 'asha-2')
  assert.equal((await content()).reviews.length, 2)
  await call('PUT', '/api/admin/entries/reviews/order', { ids: [a.id, b.id] }, editor)
  assert.deepEqual((await content()).reviews.map((x: any) => x.text), ['one', 'two'])
  await call('PATCH', `/api/admin/entries/reviews/${a.id}/published`, { published: false }, editor)
  assert.equal((await content()).reviews.length, 1)
  for (const x of [a, b]) assert.equal((await call('DELETE', `/api/admin/entries/reviews/${x.id}`, undefined, editor)).status, 200)
})

test('editors cannot reach money, people or payment details', async () => {
  for (const [m, u] of [['GET', 'donations'], ['GET', 'users'], ['PUT', 'singletons/donate'], ['POST', 'social/youtube'], ['GET', 'revisions?target=singleton:donate']])
    assert.equal((await call(m, '/api/admin/' + u, m === 'GET' ? undefined : { data: {} }, editor)).status, 403, `${m} ${u}`)
})

test('forms reach the inbox; a review is public only after approval', async () => {
  assert.equal((await call('POST', '/api/public/forms/help', { name: 'A B', phone: '9876543210', relation: 'Father', childName: 'C', childAge: 21, condition: 'x', hospital: 'y', city: 'z', message: 'm' })).status, 400)
  assert.equal((await call('POST', '/api/public/forms/constructor', {})).status, 404)
  await call('POST', '/api/public/forms/contact', { name: 'Bot', phone: '9876543210', message: 'spam', website: 'http://spam' })
  assert.equal((await call('POST', '/api/public/forms/review', { name: 'Meena', role: 'Parent', text: 'They stood by us.' })).status, 201)
  assert.doesNotMatch(JSON.stringify(await content()), /stood by us/)
  const inbox = (await call('GET', '/api/admin/submissions', undefined, editor)).body
  assert.equal(inbox.length, 1)
  assert.equal((await call('POST', `/api/admin/submissions/${inbox[0].id}/publish-review`, {}, editor)).status, 200)
  assert.equal((await call('POST', `/api/admin/submissions/${inbox[0].id}/publish-review`, {}, editor)).status, 409)
  assert.match(JSON.stringify((await content()).reviews), /stood by us/)
})

test('photos are re-encoded without location data; other files are refused', async () => {
  const jpg = await sharp({ create: { width: 3000, height: 1000, channels: 3, background: '#0a0' } }).withExif({ IFD0: { Copyright: 'secret-exif' } }).jpeg().toBuffer()
  const send = (b: Buffer, name: string) => { const f = new FormData(); f.append('files', new Blob([new Uint8Array(b)]), name); return call('POST', '/api/admin/media', f, editor) }
  const up = await send(jpg, 'a.jpg')
  assert.equal(up.status, 201); assert.equal(up.body[0].width, 2000)
  const back = await fetch(base + up.body[0].url)
  assert.equal(back.headers.get('content-type'), 'image/webp')
  assert.doesNotMatch(Buffer.from(await back.arrayBuffer()).toString('latin1'), /secret-exif/)
  assert.equal((await send(Buffer.from('<svg onload=alert(1)>'), 'x.jpg')).status, 400)
  assert.equal((await call('DELETE', `/api/admin/media/${up.body[0].id}`, undefined, editor)).status, 200)
})

test('YouTube: feed is understood, posts are stored once and can be hidden', async () => {
  assert.equal(youtubeId('https://www.youtube.com/shorts/abcdefghijk'), 'abcdefghijk')
  assert.equal(youtubeId('https://youtu.be/abcdefghijk?t=1'), 'abcdefghijk')
  assert.equal(youtubeId('https://evil.example/watch?v=abcdefghijk'), null)
  const posts = parseFeed(`<feed xmlns:yt="x"><entry><yt:videoId>abcdefghijk</yt:videoId><title>Camp &amp; care</title><published>2026-12-01T00:00:00+00:00</published></entry></feed>`).map((p) => ({ ...p, thumbSource: '' }))
  assert.equal(posts[0].caption, 'Camp & care')
  assert.equal(await savePosts('youtube', posts), 1)
  assert.equal(await savePosts('youtube', posts), 0)
  assert.equal((await content()).social.length, 1)
  const { posts: list } = (await call('GET', '/api/admin/social', undefined, editor)).body
  await call('PATCH', `/api/admin/social/posts/${list[0].id}`, { hidden: true }, editor)
  assert.equal((await content()).social.length, 0)
})

test('changing a password signs out other devices', async () => {
  const other = (await call('POST', '/api/admin/login', { email: 'editor@example.org', password: pw })).cookie
  const r = await call('POST', '/api/admin/password', { current: pw, password: 'quiet marble orchard 42' }, editor)
  assert.equal(r.status, 200)
  assert.equal((await call('GET', '/api/admin/me', undefined, other)).status, 401)
  assert.equal((await call('GET', '/api/admin/me', undefined, editor)).status, 200, 'this device stays signed in')
})

test('a mission takes Instagram and YouTube links, and refuses anything the website cannot play', async () => {
  const k = (await content()).campaigns[0]
  const save = (url: string) => call('POST', '/api/admin/entries/campaigns', { data: { name: 'Test', headline: 'Test', summary: 'Test', status: 'past', videos: [{ url, title: 'A video' }] } }, editor)
  assert.equal(k.videos.length, 2)
  for (const url of ['https://www.instagram.com/reel/DhX0EcSuSVV/?igsh=abc', 'https://www.instagram.com/some.name/p/DgHwg8-hSCj/', 'https://youtu.be/mUQEdfy5_Mk?si=x', 'https://www.youtube.com/shorts/mUQEdfy5_Mk', 'https://m.youtube.com/watch?app=desktop&v=mUQEdfy5_Mk']) {
    const r = await save(url); assert.equal(r.status < 300, true, url)
    await call('DELETE', `/api/admin/entries/campaigns/${r.body.id}`, undefined, editor)
  }
  for (const url of ['https://www.instagram.com/aigiri_foundation/', 'https://www.youtube.com/@channel', 'https://example.org/video', 'javascript:alert(1)//youtu.be/mUQEdfy5_Mk', '']) assert.equal((await save(url)).status, 400, url || 'empty')
})
