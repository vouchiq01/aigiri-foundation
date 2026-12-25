'use client'
import { CheckCircle2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { ApiError, api } from '@/lib/client'
import type { FormField } from '@/lib/forms'
import { Field } from './Field'

export function SiteForm({ type, fields, button, done }: { type: string; fields: FormField[]; button: string; done: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [err, setErr] = useState<{ message: string; fields: Record<string, string> } | null>(null)
  const ok = useRef<HTMLDivElement>(null)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form)
    const body: Record<string, unknown> = Object.fromEntries(f)
    for (const x of fields) if (x.as === 'checks') body[x.name] = f.getAll(x.name)
    setState('busy'); setErr(null)
    try { await api('POST', `/api/public/forms/${type}`, body); setState('done'); requestAnimationFrame(() => ok.current?.focus()) }
    catch (x) {
      const a = x as ApiError; setErr({ message: a.message, fields: a.fields ?? {} }); setState('idle')
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus())
    }
  }
  if (state === 'done') return (
    <div ref={ok} tabIndex={-1} role="status" className="rounded-2xl bg-mist p-5 sm:p-8 outline-none">
      <CheckCircle2 className="size-10 text-leaf" aria-hidden /><p className="h-md mt-3 font-[640]" style={{ fontStretch: '88%' }}>Thank you</p><p className="mt-2">{done}</p>
    </div>
  )
  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5 max-sm:gap-3.5 sm:grid-cols-2">
      {fields.map((f) => f.as === 'checks' ? (
        <fieldset key={f.name} className="sm:col-span-2">
          <legend className="mb-2 font-semibold">{f.label}</legend>
          <div className="flex flex-wrap gap-2">{f.options!.map((o) => <label key={o} className="cursor-pointer rounded-lg bg-white px-4 pt-2.5 pb-1.5 max-sm:px-3.5 ring-[1.5px] ring-leaf/25 ring-inset has-checked:bg-leaf has-checked:text-white has-focus-visible:outline-3"><input type="checkbox" name={f.name} value={o} className="sr-only" />{o}</label>)}</div>
        </fieldset>
      ) : f.as === 'select' ? (
        <Field key={f.name} as="select" name={f.name} label={f.label} optional={f.optional} error={err?.fields[f.name]} hint={f.hint} defaultValue="" className={f.half ? '' : 'sm:col-span-2'}><option value="" disabled>Choose</option>{f.options!.map((o) => <option key={o}>{o}</option>)}</Field>
      ) : f.as === 'textarea' ? (
        <Field key={f.name} as="textarea" rows={5} name={f.name} label={f.label} optional={f.optional} error={err?.fields[f.name]} hint={f.hint} className="sm:col-span-2" />
      ) : (
        <Field key={f.name} name={f.name} type={f.type ?? 'text'} label={f.label} optional={f.optional} error={err?.fields[f.name]} hint={f.hint} autoComplete={f.autoComplete} inputMode={f.inputMode} className={f.half ? '' : 'sm:col-span-2'} />
      ))}
      <div className="absolute -left-[9999px]" aria-hidden><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="sm:col-span-2">
        {err && <p role="alert" className="mb-3 font-medium text-[#b3261e]">{err.message}</p>}
        <button className="btn btn-leaf w-full sm:w-auto" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : button}</button>
      </div>
    </form>
  )
}
