'use client'
import { ExternalLink, LogOut, Menu } from 'lucide-react'
import NextImage from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Field } from '@/components/site/Field'
import { ApiError, api, confirmIdentity } from '@/lib/client'
import { AdminContext, btn, iconBtn, type Me, type Schema } from './kit'
import { CollectionList } from './CollectionList'
import { Connections } from './Connections'
import { Donations } from './Donations'
import { EntryEditor, SingletonEditor } from './Editor'
import { MediaPage } from './Media'
import { Messages } from './Messages'
import { Overview } from './Overview'
import { Account, People } from './People'
import { ConfirmDialog, TwoStepSetup } from './Security'

export function AdminApp({ path }: { path: string[] }) {
  const [state, setState] = useState<'loading' | 'setup' | 'login' | 'secure' | 'in' | 'down'>('loading')
  const [needsKey, setNeedsKey] = useState(false)
  const [me, setMe] = useState<Me | null>(null)
  const [schema, setSchema] = useState<Schema | null>(null)
  const boot = useCallback(async () => {
    try {
      const s = await api('GET', '/api/admin/status'); setNeedsKey(s.needsKey)
      if (s.needsSetup) return setState('setup')
      const m = await api<Me>('GET', '/api/admin/me'); setMe(m)
      if (m.mustSecure) return setState('secure')
      setSchema(await api<Schema>('GET', '/api/admin/schema')); setState('in')
    } catch (e) { setState((e as ApiError).status === 401 ? 'login' : 'down') }
  }, [])
  useEffect(() => { boot() }, [boot])
  const out = useCallback(() => setState('login'), [])
  if (state === 'loading') return <p className="grid min-h-dvh place-items-center text-soft" role="status">Opening the admin…</p>
  if (state === 'down') return <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center"><h1 className="text-3xl">The admin is waking up</h1><p className="text-soft">This can take up to a minute after a quiet period.</p><button className={btn.main} onClick={() => { setState('loading'); boot() }}>Try again</button></main>
  if (state === 'secure') return <main className="grid min-h-dvh place-items-center bg-mist p-5"><div className="w-full max-w-xl rounded-2xl bg-white p-8 ring-1 ring-line"><h1 className="mb-2 text-[2rem]">Protect your login</h1><TwoStepSetup onDone={boot} /></div></main>
  if (state !== 'in' || !me || !schema) return <SignIn setup={state === 'setup'} needsKey={needsKey} onDone={boot} />
  return <Shell me={me} schema={schema} path={path} onOut={out} reload={boot} />
}

function SignIn({ setup, needsKey, onDone }: { setup: boolean; needsKey: boolean; onDone: () => void }) {
  const [err, setErr] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState(false)
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr(null)
    try { const r = await api('POST', `/api/admin/${setup ? 'setup' : 'login'}`, Object.fromEntries(new FormData(e.currentTarget))); if (r.needsCode) setCode(true); else onDone() } catch (x) { setErr(x as ApiError) } finally { setBusy(false) }
  }
  return (
    <main className="grid min-h-dvh place-items-center bg-mist p-5">
      <form onSubmit={go} noValidate className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8 ring-1 ring-line">
        <NextImage src="/images/emblem.webp" alt="" width={72} height={72} />
        <div><h1 className="text-[2rem]">{setup ? 'Create your admin login' : 'Sign in'}</h1>{setup && <p className="mt-2 text-soft">This is asked only once. You will be the owner and can add other people later.</p>}</div>
        {setup && <Field name="name" label="Your name" autoComplete="name" error={err?.fields.name} />}
        <Field name="email" label="Email" type="email" autoComplete="username" error={err?.fields.email} />
        <Field name="password" label="Password" type="password" autoComplete={setup ? 'new-password' : 'current-password'} hint={setup ? 'At least 12 characters. Four unrelated words work well.' : undefined} error={err?.fields.password} />
        {code && <Field name="code" label="Code from your phone" autoComplete="one-time-code" autoFocus hint="Open your authenticator app. No phone? Use a recovery code." error={err?.fields.code} />}
        {setup && needsKey && <Field name="setupKey" label="Setup key" autoComplete="off" hint="The ADMIN_SETUP_KEY value from Render" error={err?.fields.setupKey} />}
        {err && <p role="alert" className="font-medium text-[#b3261e]">{err.message}</p>}
        <button className={`${btn.main} w-full`} disabled={busy}>{busy ? 'One moment…' : setup ? 'Create login' : 'Sign in'}</button>
      </form>
    </main>
  )
}

function Shell({ me, schema, path, onOut, reload }: { me: Me; schema: Schema; path: string[]; onOut: () => void; reload: () => void }) {
  const [menu, setMenu] = useState(false)
  const [note, setNote] = useState<{ m: string; bad?: boolean; id: number } | null>(null)
  const [counts, setCounts] = useState({ messages: 0, donations: 0 })
  const owner = me.role === 'owner'
  const here = '/' + ['admin', ...path].join('/')
  const toast = useCallback((m: string, bad?: boolean) => setNote({ m, bad, id: Date.now() }), [])
  const [asking, setAsking] = useState<((ok: boolean) => void) | null>(null)
  useEffect(() => { confirmIdentity.ask = () => new Promise<boolean>((done) => setAsking(() => done)); return () => { confirmIdentity.ask = null } }, [])
  const refreshCounts = useCallback(() => { api('GET', '/api/admin/overview').then((o) => setCounts({ messages: o.submissions.reduce((a: number, s: any) => a + s.n, 0), donations: o.donations.find((d: any) => d.status === 'submitted')?.n ?? 0 })).catch((e: ApiError) => { if (e.status === 401) onOut() }) }, [onOut])
  useEffect(() => { refreshCounts(); const t = setInterval(refreshCounts, 60_000); return () => clearInterval(t) }, [refreshCounts])
  useEffect(() => { setMenu(false); window.scrollTo(0, 0) }, [here])
  useEffect(() => { if (!note || note.bad) return; const t = setTimeout(() => setNote(null), 3500); return () => clearTimeout(t) }, [note])
  const ctx = useMemo(() => ({ me, schema, toast, refreshCounts }), [me, schema, toast, refreshCounts])

  const one = (k: string): [string, string] => [`/admin/page/${k}`, schema.singletons.find((s) => s.key === k)!.label]
  const many = (k: string): [string, string] => [`/admin/list/${k}`, schema.collections.find((s) => s.key === k)!.label]
  const nav: [string, ([string, string, number?] | false)[]][] = [
    ['', [['/admin', 'Overview'], ['/admin/messages', 'Messages', counts.messages], owner && ['/admin/donations', 'Donations', counts.donations]]],
    ['Missions and work', [many('campaigns'), many('programmes')]],
    ['Pages', [one('home'), one('about'), one('celebrate'), one('pages'), many('news'), many('events'), many('reviews'), many('press'), many('faqs'), many('team'), many('partners'), many('documents'), many('legal')]],
    ['Photos and videos', [many('gallery'), many('videos'), ['/admin/connections', 'Instagram and YouTube'], ['/admin/media', 'All files']]],
    ['Settings', [owner && one('donate'), owner && one('site'), owner && one('menu'), one('theme'), owner && ['/admin/people', 'People with access'], ['/admin/account', 'My login and security']]],
  ]
  const [a, b, c] = path
  const single = a === 'page' && schema.singletons.find((s) => s.key === b)
  const coll = a === 'list' && schema.collections.find((s) => s.key === b)
  return (
    <AdminContext value={ctx}>
      <div className="bg-[#f6f8f5] lg:grid lg:grid-cols-[17.5rem_1fr]">
        <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-white px-3 lg:hidden"><button className={iconBtn} aria-expanded={menu} aria-label="Menu" onClick={() => setMenu(!menu)}><Menu aria-hidden /></button><b>Aigiri admin</b></div>
        <aside className={`${menu ? '' : 'max-lg:hidden'} z-20 flex flex-col border-r border-line bg-white max-lg:fixed max-lg:inset-x-0 max-lg:top-14 max-lg:bottom-0 lg:sticky lg:top-0 lg:h-dvh`}>
          <div className="flex items-center gap-3 px-5 pt-5 pb-3 max-lg:hidden"><NextImage src="/images/emblem.webp" alt="" width={44} height={44} /><b className="pt-1 text-xl leading-none">Aigiri admin</b></div>
          <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 pb-4">
            {nav.map(([group, items]) => (
              <div key={group} className="mt-3">{group && <p className="px-3 pb-1 text-sm font-semibold text-soft">{group}</p>}
                {items.filter((i) => !!i).map(([href, label, n]) => { const on = href === '/admin' ? here === href : here === href || here.startsWith(href + '/'); return (
                  <Link key={href} href={href} aria-current={on ? 'page' : undefined} className="flex min-h-10 items-center justify-between rounded-lg px-3 pt-0.5 hover:bg-mist aria-[current=page]:bg-leaf aria-[current=page]:font-semibold aria-[current=page]:text-white">{label}{!!n && <span className="rounded-full bg-marigold px-2 pt-0.5 text-sm font-bold text-[#1c1503]">{n}<span className="sr-only"> new</span></span>}</Link>
                ) })}
              </div>
            ))}
          </nav>
          <div className="flex items-center gap-1 border-t border-line p-3"><p className="mr-auto min-w-0 px-2 leading-tight"><b className="block truncate">{me.name}</b><span className="text-sm text-soft">{owner ? 'Owner' : 'Editor'}</span></p>
            <a href="/" target="_blank" className={iconBtn} aria-label="Open the website" title="Open the website"><ExternalLink className="size-5" aria-hidden /></a>
            <button className={iconBtn} aria-label="Sign out" title="Sign out" onClick={async () => { await api('POST', '/api/admin/logout').catch(() => {}); onOut() }}><LogOut className="size-5" aria-hidden /></button></div>
        </aside>
        <main className="min-w-0 px-4 py-7 sm:px-8 lg:px-10 lg:py-9">
          {!me.twoStep && a !== 'account' && <p className="mb-6 rounded-xl bg-[#fde9c3] px-5 pt-4 pb-3.5 text-[#4d3000]"><b>Your login is protected only by a password.</b> <Link className="font-semibold underline" href="/admin/account">Turn on two-step sign-in</Link>. It takes two minutes, and is required on the live site.</p>}
          {!a ? <Overview /> : single ? <SingletonEditor key={b} s={single} /> : coll ? (c ? <EntryEditor key={b + c} c={coll} id={c} /> : <CollectionList key={b} c={coll} />)
            : a === 'media' ? <MediaPage /> : a === 'messages' ? <Messages /> : a === 'connections' ? <Connections /> : a === 'account' ? <Account onChange={reload} />
            : a === 'donations' && owner ? <Donations /> : a === 'people' && owner ? <People /> : <div><h1 className="text-3xl">Nothing here</h1><Link className="link" href="/admin">Back to the overview</Link></div>}
        </main>
      </div>
      {asking && <ConfirmDialog twoStep={me.twoStep} onClose={(ok) => { asking(ok); setAsking(null) }} />}
      <div aria-live="polite" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2">{note && <button key={note.id} onClick={() => setNote(null)} className={`rounded-lg px-5 pt-3 pb-2.5 font-semibold text-white shadow-xl ${note.bad ? 'bg-[#a3211a]' : 'bg-leaf'}`}>{note.m}</button>}</div>
    </AdminContext>
  )
}
