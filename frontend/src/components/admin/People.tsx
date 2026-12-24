'use client'
import { useState } from 'react'
import { Field } from '@/components/site/Field'
import { ApiError, api } from '@/lib/client'
import { Badge, Loading, Title, btn, card, useAdmin, useApi, when } from './kit'

export function People() {
  const { me, toast } = useAdmin()
  const { data, error, reload } = useApi<any[]>('/api/admin/users')
  const [err, setErr] = useState<Record<string, string>>({})
  return (
    <>
      <Title help="Editors can change the website and answer messages. Owners can also see donations, payment details and this page.">People with access</Title>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {!data ? <Loading error={error} retry={reload} /> : <ul className={`${card} divide-y divide-line`}>{data.map((u) => <li key={u.id} className="flex items-center gap-3 px-5 py-3"><p className="min-w-0 flex-1"><b>{u.name}</b> <Badge>{u.role === 'owner' ? 'Owner' : 'Editor'}</Badge><span className="block truncate text-base text-soft">{u.email}{u.last_login_at && `, last here ${when(u.last_login_at)}`}</span></p>{u.id !== me.id && <button className={btn.danger} onClick={async () => { if (!confirm(`Remove access for ${u.name}?`)) return; try { await api('DELETE', `/api/admin/users/${u.id}`); toast('Removed'); reload() } catch (e) { toast((e as ApiError).message, true) } }}>Remove</button>}</li>)}</ul>}
        <form noValidate className={`${card} space-y-4 p-6`} onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; setErr({}); try { await api('POST', '/api/admin/users', Object.fromEntries(new FormData(f))); toast('Added'); f.reset(); reload() } catch (x) { const a = x as ApiError; setErr(a.fields); if (!Object.keys(a.fields).length) toast(a.message, true) } }}>
          <h2 className="text-[1.4rem]">Add someone</h2><Field name="name" label="Name" error={err.name} autoComplete="off" /><Field name="email" label="Email" type="email" error={err.email} autoComplete="off" /><Field name="password" label="First password" type="password" autoComplete="new-password" hint="At least 10 characters. They can change it after signing in." error={err.password} /><Field as="select" name="role" label="Can do"><option value="editor">Editor</option><option value="owner">Owner</option></Field><button className={btn.main}>Add</button>
        </form>
      </div>
    </>
  )
}
export function Account() {
  const { me, toast } = useAdmin()
  const [err, setErr] = useState<Record<string, string>>({})
  return <><Title help={`Signed in as ${me.email}`}>My password</Title><form noValidate className={`${card} max-w-md space-y-4 p-6`} onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; setErr({}); try { await api('POST', '/api/admin/password', Object.fromEntries(new FormData(f))); toast('Password changed. Other devices are signed out.'); f.reset() } catch (x) { const a = x as ApiError; setErr(a.fields); if (!Object.keys(a.fields).length) toast(a.message, true) } }}><Field name="current" label="Current password" type="password" autoComplete="current-password" error={err.current} /><Field name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters" error={err.password} /><button className={btn.main}>Change password</button></form></>
}
