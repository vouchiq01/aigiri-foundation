'use client'
import { useState } from 'react'
import { Field } from '@/components/site/Field'
import { ApiError, api } from '@/lib/client'
import { TwoStepSetup } from './Security'
import { Badge, Dialog, Loading, Title, btn, card, useAdmin, useApi, when } from './kit'

export function People() {
  const { me, toast } = useAdmin()
  const { data, error, reload } = useApi<any[]>('/api/admin/users')
  const [err, setErr] = useState<Record<string, string>>({})
  return (
    <>
      <Title help="Editors can change the website and answer messages. Owners can also see donations and change payment details, contact details, menus and this page.">People with access</Title>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {!data ? <Loading error={error} retry={reload} /> : <ul className={`${card} divide-y divide-line`}>{data.map((u) => <li key={u.id} className="flex items-center gap-3 px-5 py-3"><p className="min-w-0 flex-1"><b>{u.name}</b> <Badge>{u.role === 'owner' ? 'Owner' : 'Editor'}</Badge> {u.two_step ? <Badge tone="green">Two-step on</Badge> : <Badge tone="amber">Password only</Badge>}<span className="block truncate text-base text-soft">{u.email}{u.last_login_at && `, last here ${when(u.last_login_at)}`}</span></p>{u.id !== me.id && u.two_step && <button className={btn.quiet} onClick={async () => { if (!confirm(`Has ${u.name} lost their phone? Call them first to be sure it is really them. This signs them out and lets them set up a new phone with their password.`)) return; try { await api('POST', `/api/admin/users/${u.id}/reset-two-step`, {}); toast('Done. They can set up their new phone.'); reload() } catch (e) { toast((e as ApiError).message, true) } }}>Lost phone</button>}{u.id !== me.id && <button className={btn.danger} onClick={async () => { if (!confirm(`Remove access for ${u.name}?`)) return; try { await api('DELETE', `/api/admin/users/${u.id}`); toast('Removed'); reload() } catch (e) { toast((e as ApiError).message, true) } }}>Remove</button>}</li>)}</ul>}
        <form noValidate className={`${card} space-y-4 p-6`} onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; setErr({}); try { await api('POST', '/api/admin/users', Object.fromEntries(new FormData(f))); toast('Added'); f.reset(); reload() } catch (x) { const a = x as ApiError; setErr(a.fields); if (!Object.keys(a.fields).length) toast(a.message, true) } }}>
          <h2 className="text-[1.4rem]">Add someone</h2><Field name="name" label="Name" error={err.name} autoComplete="off" /><Field name="email" label="Email" type="email" error={err.email} autoComplete="off" /><Field name="password" label="First password" type="password" autoComplete="new-password" hint="At least 12 characters. Tell them by phone, not by message. They should change it after signing in." error={err.password} /><Field as="select" name="role" label="Can do"><option value="editor">Editor</option><option value="owner">Owner</option></Field><button className={btn.main}>Add</button>
        </form>
      </div>
    </>
  )
}
export function Account({ onChange }: { onChange: () => void }) {
  const { me, toast } = useAdmin()
  const [err, setErr] = useState<Record<string, string>>({})
  const [setup, setSetup] = useState(false)
  const { data, error, reload } = useApi<any[]>('/api/admin/sessions')
  return (
    <>
      <Title help={`Signed in as ${me.email}`}>My login and security</Title>
      <div className="grid max-w-5xl items-start gap-5 xl:grid-cols-2">
        <section className={`${card} p-6`}><h2 className="mb-2 flex flex-wrap items-center gap-3 text-[1.4rem]">Two-step sign-in {me.twoStep ? <Badge tone="green">On</Badge> : <Badge tone="amber">Off</Badge>}</h2>
          <p className="mb-4 text-soft">{me.twoStep ? 'Signing in needs your password and a code from your phone. A stolen password is not enough.' : 'Add a code from your phone to your password, so a stolen password is not enough to get in.'}</p>
          <button className={me.twoStep ? btn.plain : btn.main} onClick={() => setSetup(true)}>{me.twoStep ? 'Move to a new phone' : 'Turn it on'}</button></section>
        <section className={`${card} p-6`}><h2 className="mb-3 text-[1.4rem]">Where you are signed in</h2>
          {!data ? <Loading error={error} retry={reload} /> : <><ul className="divide-y divide-line">{data.map((s) => <li key={s.id} className="py-2.5"><b>{s.device}</b> {s.current && <Badge tone="green">This device</Badge>}<span className="block text-base text-soft">Active {when(s.seen_at)}, address {s.ip}</span></li>)}</ul>
            {data.length > 1 && <button className={`${btn.danger} mt-3`} onClick={async () => { try { await api('DELETE', '/api/admin/sessions'); toast('All other devices are signed out'); reload() } catch (e) { toast((e as ApiError).message, true) } }}>Sign out everywhere else</button>}</>}</section>
        <form noValidate className={`${card} space-y-4 p-6`} onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; setErr({}); try { await api('POST', '/api/admin/password', Object.fromEntries(new FormData(f))); toast('Password changed. Other devices are signed out.'); f.reset(); reload() } catch (x) { const a = x as ApiError; setErr(a.fields); if (!Object.keys(a.fields).length) toast(a.message, true) } }}>
          <h2 className="text-[1.4rem]">Change password</h2><Field name="current" label="Current password" type="password" autoComplete="current-password" error={err.current} /><Field name="password" label="New password" type="password" autoComplete="new-password" hint="At least 12 characters. Four unrelated words work well." error={err.password} /><button className={btn.main}>Change password</button></form>
      </div>
      {setup && <Dialog title="Two-step sign-in" onClose={() => setSetup(false)}><TwoStepSetup onDone={() => { setSetup(false); toast('Two-step sign-in is on'); onChange() }} /></Dialog>}
    </>
  )
}
