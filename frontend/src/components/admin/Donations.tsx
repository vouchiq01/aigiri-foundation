'use client'
import { Download, Plus, Printer } from 'lucide-react'
import NextImage from 'next/image'
import { useState } from 'react'
import { Field } from '@/components/site/Field'
import { ApiError, api } from '@/lib/client'
import { day, inr } from '@/lib/format'
import { Badge, Dialog, Empty, Loading, Title, btn, card, downloadCsv, useAdmin, useApi, when } from './kit'

const STATUS: Record<string, [string, 'amber' | 'green' | 'grey' | 'red']> = { submitted: ['Please check', 'amber'], confirmed: ['Confirmed', 'green'], pending: ['Not paid yet', 'grey'], rejected: ['Not received', 'red'] }
export function Donations() {
  const { toast, refreshCounts } = useAdmin()
  const { data, error, reload } = useApi<any[]>('/api/admin/donations')
  const { data: kids } = useApi<any[]>('/api/admin/entries/campaigns')
  const { data: site } = useApi<any>('/api/admin/singletons/site')
  const [status, setStatus] = useState('')
  const [add, setAdd] = useState(false)
  const [paper, setPaper] = useState<any>(null)
  const [pan, setPan] = useState<Record<string, string>>({})
  const [err, setErr] = useState<Record<string, string>>({})
  const mark = async (id: string, s: string) => { try { await api('PATCH', `/api/admin/donations/${id}`, { status: s }); toast(s === 'confirmed' ? 'Confirmed and counted on the website' : 'Saved'); reload(); refreshCounts() } catch (e) { toast((e as ApiError).message, true) } }
  const rows = data?.filter((d) => (status ? d.status === status : d.status !== 'pending'))
  return (
    <>
      <Title help="When someone pays by UPI, find it on your bank statement by the 12-digit reference, or by the AF number in the payment note, then press Confirm. Only confirmed donations are counted and shown on the website."
        actions={<>{rows && rows.length > 0 && <button className={btn.plain} onClick={() => downloadCsv('donations', rows.map((d) => ({ Number: d.ref, Date: when(d.created_at), Status: STATUS[d.status][0], Amount: d.amount, For: d.campaign ?? 'General', Name: d.donor_name || 'Not given', Phone: d.donor_phone, Email: d.donor_email, Address: d.donor_address, 'UPI reference': d.utr ?? d.razorpay_payment_id, Method: d.method, 'Wants 80G receipt': d.has_pan ? 'Yes' : '', Occasion: d.occasion, 'In the name of': d.honouree, Message: d.message })))}><Download className="size-5" aria-hidden />Download for Excel</button>}<button className={btn.main} onClick={() => { setErr({}); setAdd(true) }}><Plus className="size-5" aria-hidden />Record a donation</button></>}>Donations</Title>
      <div className="mb-4 flex flex-wrap gap-2">{['', 'submitted', 'confirmed', 'pending', 'rejected'].map((k) => <button key={k} aria-pressed={status === k} onClick={() => setStatus(k)} className="min-h-10 rounded-lg bg-white px-3.5 pt-0.5 ring-1 ring-line ring-inset hover:bg-mist aria-pressed:bg-leaf aria-pressed:text-white">{k ? STATUS[k][0] : 'All received'}{k === 'submitted' && data?.some((d) => d.status === k) ? ` (${data.filter((d) => d.status === k).length})` : ''}</button>)}</div>
      {!rows ? <Loading error={error} retry={reload} /> : !rows.length ? <Empty>No donations here yet.</Empty> : <ul className="space-y-2">{rows.map((d) => { const [label, tone] = STATUS[d.status]; return (
        <li key={d.id} className={`${card} p-5`}>
          <div className="flex flex-wrap items-start gap-x-6 gap-y-2"><p className="text-[1.6rem] leading-none font-[650]" style={{ fontStretch: '88%' }}>{inr(d.amount, true)}</p><div className="min-w-52 flex-1 leading-snug"><b>{d.donor_name || 'Name not given'}</b>{d.anonymous && <span className="text-soft"> (name hidden on website)</span>}<span className="block text-soft">{d.campaign ? `For ${d.campaign}` : 'Where it is needed most'}{d.occasion && `, ${d.occasion}`}, {when(d.created_at)}</span></div><Badge tone={tone}>{label}</Badge></div>
          {d.same_utr > 0 && <p className="mt-3 rounded-lg bg-[#fbdad7] px-4 pt-2.5 pb-2 font-medium text-[#8c1d18]">Another donation used this same UPI reference. One payment can be confirmed only once, so check your bank statement.</p>}
          <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1">{[['UPI reference', d.utr ?? d.razorpay_payment_id], ['Number', d.ref], ['Phone', d.donor_phone], ['Email', d.donor_email], ['Address', d.donor_address], ['In the name of', d.honouree], ['Message', d.message], ['PAN', pan[d.id]]].filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="text-soft">{k}</dt><dd className="font-medium break-all">{v}</dd></div>)}</dl>
          <div className="mt-4 flex flex-wrap gap-2">
            {d.method !== 'razorpay' && d.status !== 'confirmed' && <button className={btn.main} onClick={() => { if (d.utr || confirm(`This person did not give a UPI reference. Look for ${inr(d.amount, true)} with the note ${d.ref} on your bank statement. Confirm only if the money is there.`)) mark(d.id, 'confirmed') }}>Confirm</button>}
            {d.status === 'submitted' && <button className={btn.plain} onClick={() => mark(d.id, 'rejected')}>Not received</button>}
            {d.status === 'confirmed' && <button className={btn.plain} onClick={() => setPaper(d)}><Printer className="size-5" aria-hidden />Thank-you letter</button>}
            {d.status === 'confirmed' && d.method !== 'razorpay' && <button className={btn.quiet} onClick={() => mark(d.id, d.utr ? 'submitted' : 'rejected')}>Undo confirm</button>}
            {d.has_pan && !pan[d.id] && <button className={btn.quiet} onClick={async () => { try { const r = await api('GET', `/api/admin/donations/${d.id}/pan`); setPan({ ...pan, [d.id]: r.pan }) } catch (e) { toast((e as ApiError).message, true) } }}>Show PAN</button>}
          </div>
        </li>
      ) })}</ul>}
      {add && <Dialog title="Record a donation" onClose={() => setAdd(false)}><form noValidate className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); try { await api('POST', '/api/admin/donations', { ...Object.fromEntries(f), anonymous: f.has('anonymous') }); toast('Recorded'); setAdd(false); reload() } catch (x) { const a = x as ApiError; setErr(a.fields); if (!Object.keys(a.fields).length) toast(a.message, true) } }}>
        <p className="text-soft">For cash, cheque or direct bank transfers.</p>
        <Field name="name" label="Donor's name" error={err.name} /><Field name="amount" label="Amount in rupees" inputMode="numeric" error={err.amount} />
        <Field as="select" name="campaignId" label="For"><option value="">Where it is needed most</option>{kids?.map((k) => <option key={k.id} value={k.id}>{k.data.name}</option>)}</Field>
        <Field name="phone" label="Phone" optional /><Field name="email" label="Email" optional error={err.email} /><Field name="note" label="Message" optional hint="Shown on the website next to the donation" />
        <label className="flex items-center gap-3"><input type="checkbox" name="anonymous" className="size-5 accent-leaf" />Keep the name off the website</label>
        <p className="text-base text-soft">This is added to the raised total. If you already counted it in the campaign&rsquo;s &ldquo;raised so far&rdquo; amount, do not record it again.</p><button className={btn.main}>Record it</button>
      </form></Dialog>}
      {paper && site && <Dialog title="Thank-you letter" onClose={() => setPaper(null)} className="letter">
        <div className="space-y-5 p-2"><div className="flex items-center gap-4">{site.data.logo && <NextImage src={site.data.logo} alt="" width={72} height={72} />}<p className="leading-tight"><b className="text-xl">{site.data.name}</b><span className="block text-base text-soft">{site.data.address}</span><span className="block text-base text-soft">{site.data.phone}, {site.data.email}</span></p></div>
          <p>{day(paper.confirmed_at)}</p><p>Dear {paper.donor_name || 'friend'},</p>
          <p>Thank you for your donation of <b>{inr(paper.amount, true)}</b>{paper.campaign ? <> towards {paper.campaign}&rsquo;s treatment</> : ''}. We have received it, and we are grateful to have you with us.</p>
          <dl className="grid grid-cols-[9rem_1fr] gap-y-1 border-y border-line py-3">{[['Donation number', paper.ref], ['Received on', day(paper.confirmed_at)], ['Payment reference', paper.utr ?? paper.razorpay_payment_id]].filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>)}</dl>
          <p>With gratitude,<br /><b>{site.data.name}</b></p><p className="text-base text-soft">This letter confirms the payment. It is not a certificate for tax deduction (Form 10BE), which is issued separately.</p></div>
        <button className={`${btn.main} mt-4 print:hidden`} onClick={() => print()}><Printer className="size-5" aria-hidden />Print or save as PDF</button>
      </Dialog>}
    </>
  )
}
