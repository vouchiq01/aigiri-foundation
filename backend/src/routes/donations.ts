import { randomInt } from 'node:crypto'
import express, { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import QRCode from 'qrcode'
import { z } from 'zod'
import { encrypt, hmac, randomToken, safeEqual } from '../crypto.js'
import { q } from '../db.js'
import { env } from '../env.js'
import { byIp } from '../gate.js'
import { HttpError, bad, notFound } from '../http.js'
import { contentChanged } from '../live.js'
import { notify } from '../notify.js'

export const donationRoutes = Router()
export const razorpayWebhook = Router()
const limit = rateLimit({ keyGenerator: byIp, windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Please wait a few minutes.' } })

const donation = z.object({
  amount: z.coerce.number({ error: 'Enter an amount' }).int('Enter whole rupees').min(10, 'The smallest donation is ₹10').max(500_000, 'For more than ₹5 lakh, please contact us directly'),
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  phone: z.string().trim().max(20).refine((v) => v.replace(/\D/g, '').length >= 10, 'Please enter a 10-digit phone number'),
  email: z.union([z.literal(''), z.email('That does not look like an email address')]).default(''),
  campaign: z.string().max(100).default(''),
  message: z.string().trim().max(280).default(''),
  anonymous: z.boolean().default(false),
  wantsReceipt: z.boolean().default(false),
  pan: z.string().trim().toUpperCase().max(10).default(''),
  address: z.string().trim().max(500).default(''),
}).superRefine((d, ctx) => {
  if (!d.wantsReceipt) return
  if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(d.pan)) ctx.addIssue({ code: 'custom', path: ['pan'], message: 'A PAN looks like ABCDE1234F' })
  if (d.address.length < 8) ctx.addIssue({ code: 'custom', path: ['address'], message: 'Your address is needed on the 80G receipt' })
})

export const newRef = () => 'AF' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + String(randomInt(0, 1_000_000)).padStart(6, '0')

export function upiLink(id: string, name: string, rupees: number, ref: string) {
  return `upi://pay?pa=${encodeURIComponent(id).replace('%40', '@')}&pn=${encodeURIComponent(name)}&am=${rupees.toFixed(2)}&cu=INR&tn=${encodeURIComponent(ref)}`
}

/** Marks a donation paid exactly once, however many times the gateway tells us. */
export async function confirmDonation(where: string, value: string, paymentId: string | null) {
  const rows = await q(`update donations set status = 'confirmed', confirmed_at = now(), razorpay_payment_id = coalesce($2, razorpay_payment_id) where ${where} = $1 and status <> 'confirmed' returning *`, [value, paymentId])
  if (rows[0]) { contentChanged(); notify('Donation received', { Reference: rows[0].ref, Amount: `₹${Number(rows[0].amount_paise) / 100}` }) }
  return rows[0]
}

donationRoutes.post('/', limit, async (req, res) => {
  const r = donation.safeParse(req.body)
  if (!r.success) throw bad('Please check the highlighted fields', Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])))
  const d = r.data
  let campaignId: string | null = null
  if (d.campaign) {
    const [c] = await q("select id from entries where collection = 'campaigns' and slug = $1 and published", [d.campaign])
    if (!c) throw bad('That campaign is no longer open')
    campaignId = c.id
  }
  const ref = newRef(), token = randomToken(), paise = d.amount * 100
  const [settings] = await q("select data from singletons where key = 'donate'")
  const useRazorpay = Boolean(env.razorpayKeyId && env.razorpayKeySecret)
  if (!useRazorpay && !settings?.data?.upiId) throw new HttpError(503, 'Online donations are not set up yet. Please contact us on WhatsApp.')

  let orderId: string | null = null
  if (useRazorpay) {
    const o = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST', signal: AbortSignal.timeout(15_000),
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64') },
      body: JSON.stringify({ amount: paise, currency: 'INR', receipt: ref }),
    }).catch(() => null)
    if (!o?.ok) throw new HttpError(502, 'The payment service is not answering. Please try again in a minute.')
    orderId = ((await o.json()) as any).id
  }
  await q(`insert into donations (ref, token, amount_paise, method, campaign_id, donor_name, donor_email, donor_phone, donor_address, pan_encrypted, message, anonymous, razorpay_order_id)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [ref, token, paise, useRazorpay ? 'razorpay' : 'upi', campaignId, d.name, d.email, d.phone, d.wantsReceipt ? d.address : '', d.wantsReceipt ? encrypt(d.pan) : null, d.message, d.anonymous, orderId])

  if (useRazorpay) { res.status(201).json({ mode: 'razorpay', ref, token, orderId, keyId: env.razorpayKeyId, amount: paise }); return }
  const link = upiLink(settings.data.upiId, settings.data.upiName, d.amount, ref)
  res.status(201).json({ mode: 'upi', ref, token, link, qr: await QRCode.toDataURL(link, { width: 480, margin: 1 }), upiId: settings.data.upiId })
})

/** UPI: the donor tells us the bank reference; a person at the foundation confirms it against the statement. */
donationRoutes.post('/:ref/paid', limit, async (req, res) => {
  const utr = String(req.body?.utr ?? '').replace(/\s/g, '')
  if (!/^\d{12}$/.test(utr)) throw bad('Please check the number', { utr: 'The UPI reference (UTR) has 12 digits' })
  const [d] = await q("select id, token, status, ref, amount_paise from donations where ref = $1 and method = 'upi'", [req.params.ref])
  if (!d || !safeEqual(d.token, String(req.body?.token ?? ''))) throw notFound('Donation not found')
  if (d.status === 'pending' || d.status === 'submitted') {
    await q("update donations set status = 'submitted', utr = $2 where id = $1", [d.id, utr])
    if (d.status === 'pending') notify('UPI donation to confirm', { Reference: d.ref, Amount: `₹${Number(d.amount_paise) / 100}`, UTR: utr })
  }
  res.json({ ok: true })
})

donationRoutes.post('/verify', limit, async (req, res) => {
  const { orderId = '', paymentId = '', signature = '' } = req.body ?? {}
  if (!env.razorpayKeySecret || !safeEqual(hmac(env.razorpayKeySecret, `${orderId}|${paymentId}`), String(signature))) throw bad('We could not confirm this payment. If money left your account, please contact us.')
  await confirmDonation('razorpay_order_id', String(orderId), String(paymentId))
  res.json({ ok: true })
})

razorpayWebhook.post('/', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
  if (!env.razorpayWebhookSecret || !safeEqual(hmac(env.razorpayWebhookSecret, req.body), req.get('x-razorpay-signature') ?? '')) throw new HttpError(401, 'Bad signature')
  const event = JSON.parse(req.body.toString('utf8'))
  const p = event.payload?.payment?.entity
  if (event.event === 'payment.captured' && p?.order_id) await confirmDonation('razorpay_order_id', p.order_id, p.id)
  res.json({ ok: true })
})
