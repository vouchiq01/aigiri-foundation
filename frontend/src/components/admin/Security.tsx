'use client'
import NextImage from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Field } from '@/components/site/Field'
import { ApiError, api } from '@/lib/client'
import { btn } from './kit'

/** Scan, type one code, then keep the recovery codes. */
export function TwoStepSetup({ onDone }: { onDone: () => void }) {
  const [key, setKey] = useState<{ secret: string; qr: string } | null>(null)
  const [codes, setCodes] = useState<string[] | null>(null)
  const [saved, setSaved] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const once = useRef(false)
  const start = () => { setErr(''); api('POST', '/api/admin/two-step/start', {}).then(setKey).catch((e: ApiError) => setErr(e.message)) }
  useEffect(() => { if (!once.current) { once.current = true; start() } }, [])
  if (codes) return (
    <div className="space-y-4">
      <p>It is on. If you lose your phone, each of these codes lets you in once. <b>They are shown only now.</b> Print them or write them down, and keep them away from your phone.</p>
      <ol className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-xl bg-mist p-5 font-mono text-lg">{codes.map((c) => <li key={c}>{c}</li>)}</ol>
      <button type="button" className={btn.plain} onClick={() => navigator.clipboard?.writeText(codes.join('\n')).catch(() => {})}>Copy the codes</button>
      <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-leaf" checked={saved} onChange={(e) => setSaved(e.target.checked)} />I have kept these codes safely</label>
      <button type="button" className={btn.main} disabled={!saved} onClick={onDone}>Finish</button>
    </div>
  )
  if (!key) return err ? <div role="alert"><p className="font-medium text-[#b3261e]">{err}</p><button type="button" className={`${btn.plain} mt-3`} onClick={start}>Try again</button></div> : <p role="status" className="text-soft">One moment…</p>
  return (
    <form noValidate className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { setCodes((await api('POST', '/api/admin/two-step/enable', Object.fromEntries(new FormData(e.currentTarget)))).codes) } catch (x) { setErr((x as ApiError).message) } finally { setBusy(false) } }}>
      <ol className="list-decimal space-y-1.5 pl-6"><li>On your phone, install <b>Google Authenticator</b> or <b>Microsoft Authenticator</b>.</li><li>In the app, press + and scan this picture.</li><li>Type the 6-digit code the app shows.</li></ol>
      <div className="flex flex-wrap items-center gap-5"><NextImage unoptimized src={key.qr} alt="QR code for your authenticator app" width={180} height={180} className="rounded-lg ring-1 ring-line" /><p className="max-w-[24ch] text-base text-soft">Cannot scan? Type this key into the app: <span className="mt-1 block font-mono break-all text-ink">{key.secret.replace(/(.{4})(?=.)/g, '$1 ')}</span></p></div>
      <Field name="code" label="Code from the app" inputMode="numeric" autoComplete="one-time-code" error={err} />
      <button className={btn.main} disabled={busy}>{busy ? 'Checking…' : 'Turn on'}</button>
    </form>
  )
}

/** Shown before changes to payment details, people and other sensitive things. */
export function ConfirmDialog({ twoStep, onClose }: { twoStep: boolean; onClose: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const ok = useRef(false)
  const [err, setErr] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} onClose={() => onClose(ok.current)} aria-label="Confirm it is you" className="m-auto w-[min(460px,94vw)] rounded-2xl bg-white p-7 text-ink backdrop:bg-black/55">
      <form noValidate className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(null); try { await api('POST', '/api/admin/confirm', Object.fromEntries(new FormData(e.currentTarget))); ok.current = true; ref.current?.close() } catch (x) { setErr(x as ApiError) } finally { setBusy(false) } }}>
        <div><h2 className="text-[1.6rem]">Confirm it is you</h2><p className="mt-1 text-soft">Asked before changes to money, people or private details.</p></div>
        <Field name="password" label="Your password" type="password" autoComplete="current-password" autoFocus error={err?.fields.password} />
        {twoStep && <Field name="code" label="Code from your phone" inputMode="numeric" autoComplete="one-time-code" error={err?.fields.code} />}
        {err && <p role="alert" className="font-medium text-[#b3261e]">{err.message}</p>}
        <div className="flex gap-2"><button className={btn.main} disabled={busy}>{busy ? 'Checking…' : 'Confirm'}</button><button type="button" className={btn.quiet} onClick={() => ref.current?.close()}>Cancel</button></div>
      </form>
    </dialog>
  )
}
