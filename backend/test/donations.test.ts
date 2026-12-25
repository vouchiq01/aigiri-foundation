import assert from 'node:assert/strict'
import { test } from 'node:test'
import { base, call, content, owner, q } from './harness.js'

const { hmac } = await import('../src/crypto.js')

test('UPI donation: pending, reference sent, confirmed, then counted for the child', async () => {
  const gift = { amount: 1500, name: 'Ravi K', phone: '9876543210', campaign: 'chirasvi', wantsReceipt: true, pan: 'abcde1234f', address: '12 Main Road, Kengeri', ref: 'AF261225000001' }
  assert.equal((await call('POST', '/api/public/donations', { ...gift, utr: '123' })).status, 400)
  const d = (await call('POST', '/api/public/donations', { ...gift, utr: '1234 5678 9012' })).body
  assert.deepEqual(d, { mode: 'upi', ref: 'AF261225000001' })
  assert.equal((await content()).campaigns[0].raised, null, 'unpaid money is never shown'); assert.equal((await content()).donors.length, 0)
  const [row] = (await call('GET', '/api/admin/donations', undefined, owner)).body
  assert.equal(row.status, 'submitted'); assert.equal(row.utr, '123456789012'); assert.equal(row.pan_encrypted, undefined)
  const [raw] = await q('select pan_encrypted from donations where ref = $1', [d.ref])
  assert.doesNotMatch(raw.pan_encrypted, /ABCDE/)
  assert.equal((await call('GET', `/api/admin/donations/${row.id}/pan`, undefined, owner)).body.pan, 'ABCDE1234F')
  await call('PATCH', `/api/admin/donations/${row.id}`, { status: 'confirmed' }, owner)
  const c = await content()
  assert.equal(c.campaigns[0].raised, null, 'a small online total alone would mislead'); assert.equal(c.campaigns[0].onlineDonors, 1)
  const child = (await call('GET', `/api/admin/entries/campaigns/${c.campaigns[0].id}`, undefined, owner)).body
  await call('PUT', `/api/admin/entries/campaigns/${child.id}`, { data: { ...child.data, raisedBase: 10000 } }, owner)
  assert.equal((await content()).campaigns[0].raised, 11500, 'outside money plus confirmed donations')
  assert.doesNotMatch(JSON.stringify(c), /9876543210|ABCDE1234F|Main Road/)
})

test('anonymous donors are never named in public', async () => {
  await call('POST', '/api/admin/donations', { name: 'Hidden Person', amount: 700, anonymous: true, note: 'secret note' }, owner)
  assert.doesNotMatch(JSON.stringify(await content()), /Hidden Person|secret note/)
})

test('bad donations are refused with a clear reason', async () => {
  for (const [x, field] of [[{ amount: 0 }, 'amount'], [{ amount: -100 }, 'amount'], [{ amount: 100.5 }, 'amount'], [{ phone: '12' }, 'phone'], [{ wantsReceipt: true, pan: 'NOPE' }, 'pan']] as const) {
    const r = await call('POST', '/api/public/donations', { amount: 100, name: 'Test', phone: '9876543210', ...x })
    assert.equal(r.status, 400); assert.ok(r.body.fields[field], field)
  }
})

test('Razorpay: only correctly signed messages count, and only once', async () => {
  await q("insert into donations (ref, token, amount_paise, method, donor_name, razorpay_order_id) values ('AFRZP','t',50000,'razorpay','Card Donor','order_1')")
  const event = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', order_id: 'order_1' } } } })
  const hook = (sig: string) => fetch(base + '/api/webhooks/razorpay', { method: 'POST', body: event, headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sig } })
  assert.equal((await hook('forged')).status, 401)
  assert.equal((await call('POST', '/api/public/donations/verify', { orderId: 'order_1', paymentId: 'pay_1', signature: 'forged' })).status, 400)
  assert.equal((await q("select status from donations where ref = 'AFRZP'"))[0].status, 'pending')
  assert.equal((await hook(hmac('hook-secret', event))).status, 200)
  const [first] = await q("select status, confirmed_at from donations where ref = 'AFRZP'")
  assert.equal(first.status, 'confirmed')
  assert.equal((await call('POST', '/api/public/donations/verify', { orderId: 'order_1', paymentId: 'pay_1', signature: hmac('rzp-secret', 'order_1|pay_1') })).status, 200)
  assert.equal(String((await q("select confirmed_at from donations where ref = 'AFRZP'"))[0].confirmed_at), String(first.confirmed_at))
})


test('a gift can be given with nothing but an amount, and a used number gets a new one', async () => {
  const a = (await call('POST', '/api/public/donations', { amount: 1, ref: 'AF261225000002' })).body, b = (await call('POST', '/api/public/donations', { amount: 1, ref: 'AF261225000002' })).body
  assert.equal(a.ref, 'AF261225000002'); assert.match(b.ref, /^AF\d{12}$/); assert.notEqual(a.ref, b.ref)
  assert.equal((await call('POST', '/api/public/donations', { amount: 1, ref: "x' or 1=1" })).status, 400)
})

test('top supporters: confirmed only, one person added up, hidden names never linked', async () => {
  await q("delete from donations")
  const give = async (x: object, confirm = true) => {
    const { ref } = (await call('POST', '/api/public/donations', x)).body
    if (confirm) { const [d] = await q('select id from donations where ref = $1', [ref]); await call('PATCH', `/api/admin/donations/${d.id}`, { status: 'confirmed' }, owner) }
  }
  await give({ amount: 300, name: 'Asha', phone: '+91 98765 00001', occasion: 'Birthday', honouree: 'Meera' }); await give({ amount: 400, name: 'Asha R', phone: '9876500001' })
  await give({ amount: 9000, name: 'Secret Giver', phone: '9876500001', anonymous: true, occasion: 'Birthday', honouree: 'Hidden Child' }); await give({ amount: 50 }); await give({ amount: 99999, name: 'Never Paid' }, false)
  const c = await content()
  assert.deepEqual(c.topDonors, [{ name: '', amount: 9000, gifts: 1 }, { name: 'Asha R', amount: 700, gifts: 2 }, { name: '', amount: 50, gifts: 1 }])
  assert.doesNotMatch(JSON.stringify(c), /Secret Giver|Hidden Child|Never Paid|98765/)
  assert.ok(c.donors.some((d: any) => d.name === 'Asha' && d.occasion === 'Birthday' && d.honouree === 'Meera'))
  assert.equal((await call('POST', '/api/public/donations', { amount: 5, occasion: 'Buy cheap pills' })).status, 400)
})
