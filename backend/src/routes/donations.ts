import { randomInt } from 'node:crypto'
import express, { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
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
  amount: z.coerce.number({ error: 'Enter an amount' }).int('Enter whole rupees').min(1, 'Enter an amount').max(500_000, 'For more than ₹5 lakh, please contact us directly'),
  // The number the donor's page put in the payment note, so it can be found on the bank statement.
  ref: z.union([z.literal(''), z.string().regex(/^AF\d{12}$/)]).default(''),
  utr: z.string().transform((v) => v.replace(/\s/g, '')).pipe(z.string().regex(/^(\d{12})?$/, 'The UPI reference (UTR) has 12 digits')).default(''),
  name: z.string().trim().max(120).default(''),
  phone: z.string().trim().max(20).refine((v) => !v || v.replace(/\D/g, '').length >= 10, 'Please enter a 10-digit phone number').default(''),
  occasion: z.string().trim().max(60).default(''),
  honouree: z.string().trim().max(80).default(''),
  email: z.union([z.literal(''), z.email('That does not look like an email address')]).default(''),
  campaign: z.string().max(100).default(''),
  message: z.string().trim().max(280).default(''),
  anonymous: z.boolean().default(false),
  wantsReceipt: z.boolean().default(false),
  pan: z.string().trim().toUpperCase().max(10).default(''),
  address: z.string().trim().max(500).default(''),
}).superRefine((d, ctx) => {
  if (!d.wantsReceipt) return
  if (d.name.length < 2) ctx.addIssue({ code: 'custom', path: ['name'], message: 'Your name is needed on the 80G receipt' })
  if (!d.phone) ctx.addIssue({ code: 'custom', path: ['phone'], message: 'We need a phone number to send your receipt' })
  if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(d.pan)) ctx.addIssue({ code: 'custom', path: ['pan'], message: 'A PAN looks like ABCDE1234F' })
  if (d.address.length < 8) ctx.addIssue({ code: 'custom', path: ['address'], message: 'Your address is needed on the 80G receipt' })
})

export const newRef = () => 'AF' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + String(randomInt(0, 1_000_000)).padStart(6, '0')

/** Marks a donation paid exactly once, however many times the gateway tells us. */
export async function confirmDonation(where: string, value: string, paymentId: string | null) {
  const rows = await q(`update donations set status = 'confirmed', confirmed_at = now(), razorpay_payment_id = coalesce($2, razorpay_payment_id) where ${where} = $1 and status <> 'confirmed' returning *`, [value, paymentId])
  if (rows[0]) { contentChanged(); notify('Donation received', { Reference: rows[0].ref, Amount: `₹${Number(rows[0].amount_paise) / 100}` }) }
  return rows[0]
}

/**
 * With Razorpay: opens an order, confirmed by the gateway once paid.
 * Without it: the donor has already paid by the QR code on the website and tells us so. Nothing counts until an owner
 * finds the money on the bank statement and confirms it.
 */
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
  if (d.occasion) {
    const [c] = await q("select data->'occasions' as list from singletons where key = 'celebrate'")
    if (!(c?.list ?? []).some((o: any) => o.name === d.occasion)) throw bad('Please choose the occasion again', { occasion: 'Please choose from the list' })
  }
  const token = randomToken(), paise = d.amount * 100
  const useRazorpay = Boolean(env.razorpayKeyId && env.razorpayKeySecret)
  let ref = !useRazorpay && d.ref ? d.ref : newRef()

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
  const pan = d.wantsReceipt ? encrypt(d.pan) : null
  const save = () => q(`insert into donations (ref, token, amount_paise, method, status, campaign_id, donor_name, donor_email, donor_phone, donor_address, pan_encrypted, message, anonymous, razorpay_order_id, utr, occasion, honouree)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) on conflict (ref) do nothing returning ref`,
    [ref, token, paise, useRazorpay ? 'razorpay' : 'upi', useRazorpay ? 'pending' : 'submitted', campaignId, d.name, d.email, d.phone, d.wantsReceipt ? d.address : '', pan, d.message, d.anonymous, orderId, useRazorpay ? null : d.utr || null, d.occasion, d.occasion ? d.honouree : ''])
  if (!(await save())[0]) { ref = newRef(); if (!(await save())[0]) throw new HttpError(503, 'Please try once more') } // that number was already used

  if (useRazorpay) { res.status(201).json({ mode: 'razorpay', ref, token, orderId, keyId: env.razorpayKeyId, amount: paise }); return }
  notify('UPI donation to confirm', { Reference: ref, Amount: `₹${d.amount}`, UTR: d.utr || 'not given' })
  res.status(201).json({ mode: 'upi', ref })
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
