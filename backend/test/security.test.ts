// Attacks on the rules of the live site (STRICT): what a stranger, a password thief, an editor or a
// person with a stolen cookie must not be able to do.
import assert from 'node:assert/strict'
import { test } from 'node:test'
process.env.STRICT = '1'
const { base, call, owner, pw, q } = await import('./harness.js')
const { codeAt, matchStep, stepNow } = await import('../src/totp.js')
const { weakPassword } = await import('../src/auth.js')

const from = (ip: string) => ({ 'x-aigiri-ip': ip })
const age = (minutes: number) => q(`update admin_sessions set confirmed_at = now() - make_interval(mins => $1)`, [minutes])
const forgetStep = () => q('update admin_users set totp_step = 0')
let secret = '', codes: string[] = []

test('codes match the published standard (RFC 6238)', () => {
  assert.equal(codeAt('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 1), '287082')
  assert.equal(codeAt('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', Math.floor(1111111109 / 30)), '081804')
  assert.equal(matchStep('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', '287082', 200_000), null, 'old codes are refused')
})

test('the backend cannot be called directly, only through the website', async () => {
  const direct = (m: string, u: string, h = {}) => fetch(base + u, { method: m, headers: { 'Content-Type': 'application/json', 'x-aigiri-admin': '1', ...h }, body: m === 'GET' ? undefined : '{}' }).then((r) => r.status)
  for (const [m, u] of [['POST', '/api/admin/login'], ['GET', '/api/admin/status'], ['GET', '/api/admin/donations'], ['POST', '/api/public/donations'], ['POST', '/api/public/forms/contact']]) {
    assert.equal(await direct(m, u), 403, u)
    assert.equal(await direct(m, u, { 'x-aigiri-proxy': 'guess' }), 403, u)
  }
  assert.equal(await direct('GET', '/api/admin/media/../donations'), 403)
  assert.equal(await direct('POST', '/api/admin/media'), 401, 'uploads still need a session')
  assert.equal(await direct('GET', '/health'), 200); assert.equal(await direct('GET', '/api/public/content'), 200)
})

test('nothing opens until two-step sign-in is on', async () => {
  for (const u of ['overview', 'donations', 'users', 'submissions', 'singletons/home']) { const r = await call('GET', '/api/admin/' + u, undefined, owner); assert.equal(r.status, 403, u); assert.equal(r.body.code, 'secure') }
  assert.equal((await call('GET', '/api/admin/me', undefined, owner)).body.mustSecure, true)
  secret = (await call('POST', '/api/admin/two-step/start', {}, owner)).body.secret
  assert.equal((await call('POST', '/api/admin/two-step/enable', { code: '000000' }, owner)).status, 400)
  const on = await call('POST', '/api/admin/two-step/enable', { code: codeAt(secret, stepNow()) }, owner)
  codes = on.body.codes; assert.equal(codes.length, 8); assert.match(codes[0], /^[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}$/)
  assert.equal((await call('GET', '/api/admin/overview', undefined, owner)).status, 200)
})

test('a stolen password alone does not get in; codes and recovery codes work once', async () => {
  const login = (code?: string) => call('POST', '/api/admin/login', { email: 'owner@example.org', password: pw, ...(code ? { code } : {}) })
  const half = await login(); assert.deepEqual(half.body, { needsCode: true }); assert.equal(half.cookie, '')
  assert.equal((await login('123456')).status, 401)
  await forgetStep()
  const code = codeAt(secret, stepNow()); const [a, b] = await Promise.all([login(code), login(code)])
  assert.deepEqual([a.status, b.status].sort(), [200, 401], 'one code, one sign-in, even at the same moment')
  assert.equal((await login(codes[0].toLowerCase())).status, 200); assert.equal((await login(codes[0])).status, 401)
  const [u] = await q('select totp_secret, recovery_codes from admin_users'); assert.ok(!u.totp_secret.includes(secret) && !JSON.stringify(u.recovery_codes).includes(codes[1]))
  const [s] = await q('select token_hash from admin_sessions limit 1'); assert.ok(!owner.includes(s.token_hash))
})

test('a stolen cookie cannot redirect donations, add people or read a PAN', async () => {
  const { data } = (await call('GET', '/api/admin/singletons/donate', undefined, owner)).body
  await call('POST', '/api/public/donations', { amount: 500, name: 'Ravi K', phone: '9876543210', wantsReceipt: true, pan: 'ABCDE1234F', address: '12 Main Road, Kengeri' })
  const [d] = (await call('GET', '/api/admin/donations', undefined, owner)).body
  await age(11)
  const tries: [string, string, unknown?][] = [['PUT', 'singletons/donate', { data: { ...data, upiId: 'thief@bank' } }], ['POST', 'users', { name: 'Thief', email: 't@example.org', password: 'velvet anchor 9 tides', role: 'owner' }], ['GET', `donations/${d.id}/pan`], ['POST', 'two-step/start', {}]]
  for (const [m, u, b] of tries) { const r = await call(m, '/api/admin/' + u, b, owner); assert.equal(r.status, 403, u); assert.equal(r.body.code, 'confirm', u) }
  assert.notEqual((await call('GET', '/api/public/content')).body.donate.upiId, 'thief@bank')
  assert.equal((await call('POST', '/api/admin/confirm', { password: pw }, owner)).status, 400, 'the password alone is not enough')
  await forgetStep()
  assert.equal((await call('POST', '/api/admin/confirm', { password: pw, code: codeAt(secret, stepNow()) }, owner)).status, 200)
  assert.equal((await call('GET', `/api/admin/donations/${d.id}/pan`, undefined, owner)).body.pan, 'ABCDE1234F')
})

test('signing out, and signing out everywhere, really end a session', async () => {
  const a = await call('POST', '/api/admin/login', { email: 'owner@example.org', password: pw, code: codes[1] })
  const b = await call('POST', '/api/admin/login', { email: 'owner@example.org', password: pw, code: codes[2] })
  await call('POST', '/api/admin/logout', {}, a.cookie)
  assert.equal((await call('GET', '/api/admin/me', undefined, a.cookie)).status, 401)
  assert.ok((await call('GET', '/api/admin/sessions', undefined, owner)).body.length >= 2)
  await call('DELETE', '/api/admin/sessions', undefined, owner)
  assert.equal((await call('GET', '/api/admin/me', undefined, b.cookie)).status, 401)
  assert.equal((await call('GET', '/api/admin/me', undefined, owner)).status, 200)
  await q("update admin_sessions set seen_at = now() - interval '4 hours' where user_id = (select id from admin_users where role = 'owner')")
  assert.equal((await call('GET', '/api/admin/me', undefined, owner)).status, 401, 'left idle')
  await q('update admin_sessions set seen_at = now()')
})

test('guessing from many computers is stopped, without locking out the real person', async () => {
  const guess = (i: number, cookie = '') => call('POST', '/api/admin/login', { email: 'owner@example.org', password: 'guess number ' + i }, cookie, from('198.51.100.' + i))
  const seen = []; for (let i = 1; i <= 12; i++) seen.push((await guess(i)).status)
  assert.ok(seen.includes(429), 'each guess came from a new address: ' + seen)
  assert.equal((await call('POST', '/api/admin/login', { email: 'owner@example.org', password: pw, code: codes[3] }, owner.split('; ').filter((c) => c.includes('device')).join('; '), from('198.51.100.99'))).status, 200, 'their own browser still works')
  assert.equal((await call('POST', '/api/admin/login', { email: 'owner@example.org', password: pw }, 'aigiri_device=forged', from('198.51.100.98'))).status, 429)
})

test('hostile input is stored as text or refused, never run', async () => {
  const sql = "x'); drop table donations; --"
  assert.equal((await call('POST', '/api/public/forms/contact', { name: sql, phone: '9876543210', message: '<script>alert(1)</script>' })).status, 201)
  assert.equal((await call('POST', '/api/admin/login', { email: { $ne: null }, password: { $ne: null } }, '', from('192.0.2.1'))).status, 401)
  assert.equal((await call('GET', `/api/admin/entries/${encodeURIComponent("reviews' or 1=1--")}`, undefined, owner)).status, 404)
  assert.equal((await call('POST', '/api/public/forms/__proto__', {})).status, 404)
  assert.ok((await q('select count(*)::int as n from donations'))[0].n > 0)
  const { data } = (await call('GET', '/api/admin/singletons/home', undefined, owner)).body
  for (const link of ['JaVaScRiPt:alert(1)', '/\\evil.example', ' //evil.example', 'vbscript:x']) assert.equal((await call('PUT', '/api/admin/singletons/home', { data: { ...data, heroPrimaryLink: link } }, owner)).status, 400, link)
  const svg = new FormData(); svg.append('files', new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>alert(1)</script></svg>']), 'a.png')
  assert.equal((await call('POST', '/api/admin/media', svg, owner)).status, 400)
  for (const u of ['/uploads/../dev-secret', '/uploads/..%2fdev-secret', '/uploads/%2e%2e/dev-secret']) assert.notEqual((await call('GET', u)).status, 200, u)
})

test('a wiped page can be brought back', async () => {
  const c = (await call('GET', '/api/public/content')).body.campaigns[0]
  assert.equal((await call('DELETE', `/api/admin/entries/campaigns/${c.id}`, undefined, owner)).status, 200)
  assert.equal((await call('GET', '/api/admin/deleted/campaigns', undefined, owner)).body[0].id, c.id)
  assert.equal((await call('POST', `/api/admin/deleted/campaigns/${c.id}/restore`, {}, owner)).status, 200)
  assert.equal((await call('GET', '/api/admin/entries/campaigns', undefined, owner)).body.find((x: any) => x.id === c.id).published, false)
})

test('easy passwords are refused', () => {
  for (const p of ['Password12345', 'aigirifoundation1', '111111111111', 'qwertyuiop12', 'meenakshi2026']) assert.ok(weakPassword(p, 'Meenakshi Rao', 'm@example.org'), p)
  assert.equal(weakPassword('copper lantern seven rivers', 'Meenakshi Rao', 'm@example.org'), null)
})
