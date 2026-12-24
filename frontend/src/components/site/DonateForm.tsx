'use client'
import { CheckCircle2, Copy, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ApiError, api } from '@/lib/client'
import { inr } from '@/lib/format'
import { Field } from './Field'

interface Props { amounts: { value: number; note: string }[]; campaigns: { slug: string; name: string }[]; upiName: string; siteName: string; logo: string; whatsapp: string; taxNote: string }
type Pending = { mode: 'upi'; ref: string; token: string; link: string; qr: string; upiId: string; amount: number }

const loadRazorpay = () => new Promise<void>((ok, no) => {
  if ((window as any).Razorpay) return ok()
  const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'
  s.onload = () => ok(); s.onerror = () => no(new Error('The payment window could not open. Please check your connection.')); document.head.append(s)
})

export function DonateForm(p: Props) {
  const [amount, setAmount] = useState(String(p.amounts[1]?.value ?? 1000))
  const [target, setTarget] = useState(p.campaigns[0]?.slug ?? '')
  const [receipt, setReceipt] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<{ message: string; fields: Record<string, string> } | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [done, setDone] = useState<'paid' | 'told' | null>(null)
  const [copied, setCopied] = useState(false)
  const top = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const u = new URLSearchParams(location.search), a = Number(u.get('amount')), f = u.get('for')
    if (a >= 10) setAmount(String(Math.round(a)))
    if (f === 'general') setTarget(''); else if (f && p.campaigns.some((c) => c.slug === f)) setTarget(f)
  // Only on arrival: later choices belong to the donor.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const show = () => requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: 'start' }) })
  const fail = (x: unknown) => { const a = x as ApiError; setErr({ message: a.message, fields: a.fields ?? {} }) }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form)
    const v = (k: string) => String(f.get(k) ?? '')
    setBusy(true); setErr(null)
    try {
      const r = await api('POST', '/api/public/donations', { amount: Number(amount), campaign: target, name: v('name'), phone: v('phone'), email: v('email'), message: v('message'), anonymous: f.has('anonymous'), wantsReceipt: receipt, pan: v('pan'), address: v('address') })
      if (r.mode === 'upi') { setPending({ ...r, amount: Number(amount) }); show(); return }
      await loadRazorpay()
      await new Promise<void>((resolve) => {
        const rz = new (window as any).Razorpay({
          key: r.keyId, order_id: r.orderId, amount: r.amount, currency: 'INR', name: p.siteName, image: new URL(p.logo, location.origin).href, description: r.ref,
          prefill: { name: v('name'), email: v('email'), contact: v('phone') }, theme: { color: getComputedStyle(document.documentElement).getPropertyValue('--leaf').trim() },
          handler: async (x: any) => { try { await api('POST', '/api/public/donations/verify', { orderId: x.razorpay_order_id, paymentId: x.razorpay_payment_id, signature: x.razorpay_signature }); setDone('paid'); show() } catch (e) { fail(e) } resolve() },
          modal: { ondismiss: () => resolve() },
        })
        rz.open()
      })
    } catch (x) { fail(x); requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()) } finally { setBusy(false) }
  }
  async function paid(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!pending) return
    setBusy(true); setErr(null)
    try { await api('POST', `/api/public/donations/${pending.ref}/paid`, { token: pending.token, utr: new FormData(e.currentTarget).get('utr') }); setDone('told'); show() } catch (x) { fail(x) } finally { setBusy(false) }
  }

  const box = 'donate-form scroll-mt-28 rounded-2xl bg-white p-6 text-ink shadow-[0_24px_60px_-24px_rgb(0_0_0/.45)] outline-none sm:p-9'
  if (done) return (
    <div ref={top} tabIndex={-1} role="status" className={box}>
      <CheckCircle2 className="size-12 text-leaf" aria-hidden />
      <h2 className="h-lg mt-4">Thank you, from all of us</h2>
      <p className="lead mt-3">{done === 'paid' ? 'Your donation has reached us.' : 'We have your payment reference. Someone from our team will check it against our bank statement and confirm it.'}</p>
      {pending && <p className="mt-3 text-soft">Your donation number is <b className="text-ink">{pending.ref}</b>. Please keep it with your payment receipt.</p>}
    </div>
  )
  if (pending) return (
    <div ref={top} tabIndex={-1} className={box}>
      <h2 className="h-md">Pay {inr(pending.amount, true)} by UPI</h2>
      <a href={pending.link} className="btn btn-give mt-5 w-full md:hidden">Open my UPI app</a>
      <div className="mt-5 grid items-center gap-6 sm:grid-cols-[13rem_1fr]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pending.qr} alt={`QR code to pay ${inr(pending.amount, true)} to ${p.upiName}`} width={208} height={208} className="mx-auto rounded-lg ring-1 ring-line" />
        <div>
          <p>Scan with PhonePe, Google Pay, Paytm or any UPI app.</p>
          <p className="mt-3">Before you pay, check that the name shown is <b>{p.upiName}</b>.</p>
          <button type="button" onClick={async () => { await navigator.clipboard.writeText(pending.upiId).catch(() => {}); setCopied(true) }} className="link mt-3 inline-flex items-start gap-2 text-left text-base break-all"><Copy className="mt-0.5 size-4 shrink-0" aria-hidden />{copied ? 'UPI ID copied' : pending.upiId}</button>
        </div>
      </div>
      <form onSubmit={paid} noValidate className="mt-7 border-t border-line pt-6">
        <Field name="utr" label="After paying, enter the 12-digit UPI reference number" hint="Your UPI app shows it as UTR or UPI transaction ID." inputMode="numeric" autoComplete="off" maxLength={16} error={err?.fields.utr} />
        {err && !err.fields.utr && <p role="alert" className="mt-3 font-medium text-[#b3261e]">{err.message}</p>}
        <button className="btn btn-leaf mt-4 w-full" disabled={busy}>{busy ? 'Sending…' : 'I have paid'}</button>
        <button type="button" onClick={() => { setPending(null); setErr(null) }} className="mt-3 min-h-11 w-full text-soft hover:underline">Change the amount or details</button>
      </form>
    </div>
  )
  return (
    <div ref={top} tabIndex={-1} className={box}>
      <form onSubmit={submit} noValidate className="space-y-7">
        {p.campaigns.length > 0 && (
          <fieldset>
            <legend className="mb-2 font-semibold">Who is it for?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {[...p.campaigns.map((c) => ({ v: c.slug, l: `${c.name}'s treatment` })), { v: '', l: 'Where it is needed most' }].map((o) => (
                <label key={o.v} className="flex min-h-13 cursor-pointer items-center rounded-lg px-4 pt-1 font-medium ring-[1.5px] ring-line ring-inset has-checked:bg-mist has-checked:ring-[3px] has-checked:ring-leaf has-focus-visible:outline-3"><input type="radio" name="target" checked={target === o.v} onChange={() => setTarget(o.v)} className="sr-only" />{o.l}</label>
              ))}
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend className="mb-2 font-semibold">How much would you like to give?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {p.amounts.filter((a) => a.value).map((a) => (
              <label key={a.value} className="grid min-h-13 cursor-pointer place-items-center rounded-lg px-2 pt-1 text-center leading-tight font-semibold ring-[1.5px] ring-line ring-inset has-checked:bg-mist has-checked:ring-[3px] has-checked:ring-leaf has-focus-visible:outline-3"><input type="radio" name="preset" checked={amount === String(a.value)} onChange={() => setAmount(String(a.value))} className="sr-only" /><span>{inr(a.value, true)}{a.note && <span className="block pb-1 text-sm font-normal text-soft">{a.note}</span>}</span></label>
            ))}
          </div>
          <Field name="amount" label="Or type any amount, in rupees" inputMode="numeric" value={amount} onChange={(e: any) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 7))} error={err?.fields.amount} className="mt-4" />
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="name" label="Your name" autoComplete="name" error={err?.fields.name} className="sm:col-span-2" />
          <Field name="phone" label="Phone" type="tel" autoComplete="tel" error={err?.fields.phone} />
          <Field name="email" label="Email" optional type="email" autoComplete="email" error={err?.fields.email} />
          <Field name="message" label="A few words for the family" optional maxLength={280} className="sm:col-span-2" />
        </div>
        <div className="space-y-3">
          <label className="flex items-start gap-3"><input type="checkbox" name="anonymous" className="mt-1 size-5 shrink-0 accent-leaf" />Keep my name off the website</label>
          <label className="flex items-start gap-3"><input type="checkbox" checked={receipt} onChange={(e) => setReceipt(e.target.checked)} className="mt-1 size-5 shrink-0 accent-leaf" />I would like an 80G receipt</label>
          {receipt && (
            <div className="grid gap-5 rounded-xl bg-mist p-5">
              <p className="text-base">{p.taxNote}</p>
              <Field name="pan" label="PAN" autoComplete="off" maxLength={10} style={{ textTransform: 'uppercase' }} error={err?.fields.pan} hint="Stored encrypted. Used only for your receipt and tax reporting." />
              <Field as="textarea" rows={2} name="address" label="Address" autoComplete="street-address" error={err?.fields.address} />
            </div>
          )}
        </div>
        {err && <p role="alert" className="font-medium text-[#b3261e]">{err.message}</p>}
        <button className="btn btn-give w-full text-xl" disabled={busy}>{busy ? 'One moment…' : `Donate ${Number(amount) ? inr(Number(amount), true) : ''}`}</button>
        <p className="flex items-start gap-2 text-base text-soft"><ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />You pay inside your own UPI or bank app. We never see your PIN or card number.</p>
      </form>
    </div>
  )
}
