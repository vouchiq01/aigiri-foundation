'use client'
import { Check, CheckCircle2, Copy, Download } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ApiError, api } from '@/lib/client'
import { inr } from '@/lib/format'
import type { GiveData, GiveStart } from '@/lib/give'
import { hush } from '@/lib/nudge'
import { heads, people } from '@/lib/together'
import { Field } from './Field'
import { WhatsApp } from './icons'
import { Petals } from './Motion'
import { Qr, saveQr } from './Qr'

export const startFrom = (u: URLSearchParams): GiveStart => ({ amount: Number(u.get('amount')) || undefined, for: u.get('for'), occasion: u.get('occasion') })

const MAX = 500_000
const newRef = () => 'AF' + new Date(Date.now() + 19_800_000).toISOString().slice(2, 10).replace(/-/g, '') + String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0')
const upiLink = (id: string, name: string, rupees: number, note: string) => `upi://pay?pa=${encodeURIComponent(id).replace('%40', '@')}&pn=${encodeURIComponent(name)}&am=${rupees.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`
const loadRazorpay = () => new Promise<void>((ok, no) => {
  if ((window as any).Razorpay) return ok()
  const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'
  s.onload = () => ok(); s.onerror = () => no(new Error('The payment window could not open. Please check your connection.')); document.head.append(s)
})
const chip = 'cursor-pointer rounded-lg px-3 [.quick_&]:px-1 [.quick_&]:max-[359px]:text-[.95rem] text-center font-semibold ring-[1.5px] ring-line ring-inset transition-colors hover:ring-leaf/60 has-checked:bg-leaf has-checked:text-white has-checked:ring-leaf has-focus-visible:outline-3 grid place-items-center min-h-11 pt-1 leading-tight'

/** The QR code is there from the first moment. Name, reference and receipt come after paying, and only if wanted. */
export function GivePanel({ g, start = {}, className = '' }: { g: GiveData; start?: GiveStart; className?: string }) {
  const known = (f?: string | null) => g.missions.some((m) => m.slug === f)
  const [amount, setAmount] = useState(String(start.amount && start.amount <= MAX ? Math.round(start.amount) : g.amounts[1]?.value ?? g.amounts[0]?.value ?? 1000))
  const [target, setTarget] = useState(known(start.for) ? start.for! : start.for === 'general' || start.occasion ? '' : g.missions[0]?.slug ?? '')
  const [occasion, setOccasion] = useState(g.occasions.some((o) => o.name === start.occasion) ? start.occasion! : '')
  const [ref, setRef] = useState('')
  const [step, setStep] = useState<'pay' | 'details' | 'done'>('pay')
  const [receipt, setReceipt] = useState(false)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [err, setErr] = useState<{ message: string; fields: Record<string, string> } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const inApp = useRef(false)
  useEffect(() => setRef(newRef()), [])
  const go = (s: 'pay' | 'details' | 'done') => { setErr(null); setStep(s); if (s === 'done') hush('*', 30); requestAnimationFrame(() => { box.current?.focus({ preventScroll: true }); box.current?.scrollIntoView({ block: 'nearest' }) }) }
  // Back from the UPI app: go straight on to the last step.
  useEffect(() => {
    const back = () => { if (!document.hidden && inApp.current) { inApp.current = false; go('details') } }
    document.addEventListener('visibilitychange', back); return () => document.removeEventListener('visibilitychange', back)
  }, [])

  const n = Number(amount), ok = n >= 1 && n <= MAX, rupees = ok ? inr(n, true) : ''
  const aim = g.missions.find((m) => m.slug === target), mission = aim?.name, crowd = aim && ok ? heads(aim.missing, n) : 0, day = g.occasions.find((o) => o.name === occasion)
  const link = upiLink(g.upiId, g.upiName, ok ? n : 1, [ref, mission ?? 'General', occasion].filter(Boolean).join(' '))
  const fail = (x: unknown) => { const a = x as ApiError; setErr({ message: a.message, fields: a.fields ?? {} }) }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form), v = (k: string) => String(f.get(k) ?? '')
    setBusy(true); setErr(null)
    try {
      const r = await api('POST', '/api/public/donations', { ref, amount: n, campaign: target, occasion, honouree: v('honouree'), name: v('name'), phone: v('phone'), email: v('email'), message: v('message'), utr: v('utr'), anonymous: f.has('anonymous'), wantsReceipt: receipt, pan: v('pan'), address: v('address') })
      setRef(r.ref)
      if (r.mode === 'upi') { go('done'); return }
      await loadRazorpay()
      await new Promise<void>((resolve) => {
        new (window as any).Razorpay({
          key: r.keyId, order_id: r.orderId, amount: r.amount, currency: 'INR', name: g.siteName, image: new URL(g.logo, location.origin).href, description: r.ref,
          prefill: { name: v('name'), email: v('email'), contact: v('phone') }, theme: { color: getComputedStyle(document.documentElement).getPropertyValue('--leaf').trim() },
          handler: async (x: any) => { try { await api('POST', '/api/public/donations/verify', { orderId: x.razorpay_order_id, paymentId: x.razorpay_payment_id, signature: x.razorpay_signature }); go('done') } catch (e) { fail(e) } resolve() },
          modal: { ondismiss: () => resolve() },
        }).open()
      })
    } catch (x) { fail(x); requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()) } finally { setBusy(false) }
  }

  const about = (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label="Your name" optional={!receipt} autoComplete="name" error={err?.fields.name} hint="Shown with your gift on our wall of kindness" />
        {day ? <Field name="honouree" label={day.ask || 'In whose name?'} optional maxLength={80} error={err?.fields.honouree} /> : <Field name="message" label="A few kind words" optional maxLength={280} />}
        {!g.razorpay && <Field name="utr" label="UPI reference number" optional inputMode="numeric" autoComplete="off" maxLength={16} error={err?.fields.utr} hint="12 digits in your UPI app. It helps us confirm faster." className="sm:col-span-2" />}
      </div>
      <div className="mt-4 space-y-0.5">
        <label className="flex items-start gap-3 py-2"><input type="checkbox" name="anonymous" className="mt-1 size-5 shrink-0 accent-leaf" />Keep my name off the website</label>
        <label className="flex items-start gap-3 py-2"><input type="checkbox" checked={receipt} onChange={(e) => setReceipt(e.target.checked)} className="mt-1 size-5 shrink-0 accent-leaf" />I would like an 80G receipt</label>
        {receipt && (
          <div className="grid gap-4 rounded-xl bg-mist p-5 sm:grid-cols-2">
            <p className="text-base sm:col-span-2">{g.taxNote}</p>
            <Field name="phone" label="Phone" type="tel" autoComplete="tel" error={err?.fields.phone} /><Field name="email" label="Email" optional type="email" autoComplete="email" error={err?.fields.email} />
            <Field name="pan" label="PAN" autoComplete="off" maxLength={10} style={{ textTransform: 'uppercase' }} error={err?.fields.pan} hint="Stored encrypted. Used only for your receipt and tax reporting." className="sm:col-span-2" />
            <Field as="textarea" rows={2} name="address" label="Address" autoComplete="street-address" error={err?.fields.address} className="sm:col-span-2" />
          </div>
        )}
      </div>
      {err && <p role="alert" className="mt-4 font-medium text-[#b3261e]">{err.message}</p>}
    </>
  )
  const shell = `donate-form scroll-mt-28 bg-white p-4.5 text-ink outline-none sm:p-8 ${className}`

  if (step === 'done') {
    const words = `I just gave to ${g.siteName}${mission ? ` for ${mission}` : ''}${occasion ? ` (${occasion})` : ''}. You can too, it takes less than a minute.`
    return (
      <div key="done" ref={box} tabIndex={-1} role="status" className={`${shell} relative`}>
        <Petals />
        <CheckCircle2 className="stamp size-12 text-leaf" aria-hidden />
        <h2 className="h-lg mt-3">Thank you, from all of us</h2>
        {day?.thanks && <p className="h-md mt-3 max-w-[30ch] font-[600] text-ribbon">{day.thanks}</p>}
        <p className="lead mt-3 max-w-[48ch]">{g.razorpay ? 'Your gift has reached us.' : 'We will match your gift with our bank statement. Once confirmed, it appears on our wall of kindness.'}</p>
        <p className="mt-2 text-soft">Your donation number is <b className="text-ink">{ref}</b>.</p>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${words}\n${g.siteUrl}/donate`)}`} target="_blank" rel="noopener noreferrer" className="btn btn-wa mt-6"><WhatsApp className="size-6 text-[#25d366]" />Ask a friend to give too</a>
      </div>
    )
  }
  if (step === 'details') return (
    <div key="details" ref={box} tabIndex={-1} className={`${shell} swap`}>
      <h2 className="h-md">Thank you for giving {rupees}</h2>
      <p className="mt-1 mb-5 text-soft">Everything here is optional. Press Finish so we can look out for your gift.</p>
      <form onSubmit={send} noValidate>{about}
        <div className="mt-6 flex flex-wrap gap-3"><button className="btn btn-give min-w-40 max-sm:w-full" disabled={busy}>{busy ? 'One moment…' : 'Finish'}</button><button type="button" onClick={() => go('pay')} className="btn hover:underline max-sm:w-full">I have not paid yet</button></div>
      </form>
    </div>
  )

  const choose = (
    <div className="min-w-0">
      <fieldset>
        <legend className="sr-only">Amount</legend>
        <div className="quick grid grid-cols-4 gap-2 max-[359px]:gap-1.5">{g.amounts.slice(0, 4).map((a) => <label key={a.value} className={chip}><input type="radio" name="preset" checked={amount === String(a.value)} onChange={() => setAmount(String(a.value))} className="sr-only" /><span>{inr(a.value, true)}{a.note && <span className="block text-sm font-normal opacity-80">{a.note}</span>}</span></label>)}</div>
        <div className="relative mt-2"><span className="h-md pointer-events-none absolute top-1/2 left-4 -translate-y-[45%] font-[640]" aria-hidden>₹</span>
          <input aria-label="Any amount, in rupees" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 7))} className="field !min-h-14 !pl-11 !text-[1.6rem] font-[640]" /></div>
        {n > MAX ? <p className="mt-2 font-medium text-[#b3261e]">For more than ₹5 lakh, please contact us directly.</p> : n > 100_000 && <p className="mt-2 text-base text-soft">Most UPI apps stop at ₹1 lakh a day. For a bigger gift, please call us.</p>}
      </fieldset>
      {crowd > 1 && <p className="mt-3 rounded-lg bg-mist px-4 pt-2.5 pb-2 text-base leading-snug">If <b>{people(crowd)} people</b> give {rupees} each, {mission}&rsquo;s treatment is fully paid for. Be one of them.</p>}
      {g.missions.length > 0 && (
        <fieldset className="mt-3.5 sm:mt-5"><legend className="mb-1.5 font-semibold">For</legend>
          <div className="flex flex-wrap gap-2">{[...g.missions.map((m) => ({ v: m.slug, l: m.name })), { v: '', l: 'Where it is needed most' }].map((o) => <label key={o.v} className={chip}><input type="radio" name="target" checked={target === o.v} onChange={() => setTarget(o.v)} className="sr-only" />{o.l}</label>)}</div>
        </fieldset>
      )}
      {g.occasions.length > 0 && <div className="mt-4"><label className="mb-1.5 block font-semibold">Is it a special day?<select value={occasion} onChange={(e) => setOccasion(e.target.value)} className="field mt-1.5 font-normal"><option value="">Just giving</option>{g.occasions.map((o) => <option key={o.name}>{o.name}</option>)}</select></label></div>}
    </div>
  )
  if (g.razorpay) return (
    <div ref={box} tabIndex={-1} className={shell}><form onSubmit={send} noValidate className="grid gap-8 md:grid-cols-2">{choose}<div>{about}<button className="btn btn-give mt-5 w-full text-xl" disabled={busy || !ok}>{busy ? 'One moment…' : `Pay ${rupees}`}</button></div></form></div>
  )
  if (!g.upiId) return <div className={shell}><h2 className="h-md">Online giving opens soon</h2><p className="mt-2">Please message us on WhatsApp, and we will help you give today.</p></div>
  return (
    <div ref={box} tabIndex={-1} className={shell}>
      <div className="grid gap-4 sm:gap-6 md:grid-cols-[1fr_17.5rem] md:gap-9">
        {choose}
        <div className="text-center">
          {/* On a phone the app opens directly; the code is there for a second person to scan. */}
          <a href={ok ? link : undefined} aria-disabled={!ok} onClick={() => { inApp.current = true }} className="btn btn-give mb-4 w-full text-xl sm:mb-5 aria-disabled:opacity-50 md:hidden">Pay {rupees} with a UPI app</a>
          <div className={`mx-auto max-w-[17.5rem] max-sm:max-w-[13rem] rounded-2xl p-1 ring-[1.5px] ring-line transition-opacity ${ok ? '' : 'pointer-events-none opacity-15'}`}><Qr text={link} logo={g.logo} label={`QR code to pay ${rupees} to ${g.upiName}`} className="block w-full" /></div>
          <p className="mt-3 leading-snug"><b key={rupees} className="bump h-md block font-[650]">{rupees || 'Enter an amount'}</b><span className="text-soft">to {g.upiName}</span></p>
          <div className="mt-1.5 flex justify-center gap-1 text-base">
            <button type="button" onClick={async () => { await navigator.clipboard.writeText(g.upiId).then(() => setCopied(true), () => window.prompt('Copy this UPI ID', g.upiId)) }} className="link inline-flex min-h-11 items-center gap-1.5 px-2">{copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}<span aria-live="polite">{copied ? 'Copied' : 'Copy UPI ID'}</span></button>
            <button type="button" disabled={!ok} onClick={() => saveQr(link, g.logo, g.upiName, rupees, `aigiri-${ref || 'qr'}.png`)} className="link inline-flex min-h-11 items-center gap-1.5 px-2"><Download className="size-4" aria-hidden />Save QR</button>
          </div>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-5">
        <p className="flex-1 basis-64 text-base text-soft">Scan with PhonePe, Google Pay, Paytm or any UPI app. Check that it shows <b className="text-ink">{g.upiName}</b>.</p>
        <button type="button" disabled={!ok} onClick={() => go('details')} className="btn btn-leaf max-sm:w-full">I have paid</button>
      </div>
    </div>
  )
}
