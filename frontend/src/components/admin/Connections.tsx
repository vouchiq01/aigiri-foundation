'use client'
import NextImage from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Field } from '@/components/site/Field'
import { Instagram, YouTube } from '@/components/site/icons'
import { ApiError, api } from '@/lib/client'
import { Badge, Loading, Title, btn, card, useAdmin, useApi, when } from './kit'

export function Connections() {
  const { me, toast } = useAdmin()
  const router = useRouter()
  const { data, error, reload } = useApi<any>('/api/admin/social')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState<Record<string, string>>({})
  const once = useRef(false)
  const owner = me.role === 'owner'
  const run = async (key: string, fn: () => Promise<any>, ok: (r: any) => string) => { setBusy(key); setErr({}); try { toast(ok(await fn())); reload() } catch (e) { setErr({ [key]: (e as ApiError).message }) } finally { setBusy('') } }
  // Instagram sends the owner back here with a one-time code.
  useEffect(() => {
    const u = new URLSearchParams(location.search), code = u.get('code')
    if (once.current || (!code && !u.get('error'))) return
    once.current = true; router.replace('/admin/connections')
    if (code) run('instagram', () => api('POST', '/api/admin/social/instagram', { code, state: u.get('state') ?? '' }), (r) => `Instagram connected. ${r.added} posts added.`)
    else setErr({ instagram: 'Instagram was not connected, because access was not allowed.' })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!data) return <><Title>Instagram and YouTube</Title><Loading error={error} retry={reload} /></>
  const acc = (p: string) => data.accounts.find((a: any) => a.provider === p)
  const Connected = ({ a, name }: { a: any; name: string }) => (
    <div><p><Badge tone={a.last_error ? 'red' : 'green'}>{a.last_error ? 'Needs attention' : 'Connected'}</Badge> <b className="ml-1">{a.handle}</b></p>{a.last_error ? <p className="mt-2 text-[#a3211a]">{a.last_error}</p> : <p className="mt-2 text-soft">Checked {when(a.last_sync_at) || 'just now'}. New posts are picked up every 30 minutes.</p>}
      <div className="mt-4 flex flex-wrap gap-2"><button className={btn.plain} disabled={!!busy} onClick={() => run(a.provider, () => api('POST', `/api/admin/social/${a.provider}/sync`), (r) => (r.added ? `${r.added} new posts added` : 'Already up to date'))}>{busy === a.provider ? 'Checking…' : 'Check now'}</button>{owner && <button className={btn.danger} onClick={() => { if (confirm(`Disconnect ${name}? Its posts are removed from the website. Nothing changes on ${name}.`)) run(a.provider, () => api('DELETE', `/api/admin/social/${a.provider}`), () => 'Disconnected') }}>Disconnect</button>}</div></div>
  )
  const ig = acc('instagram'), yt = acc('youtube')
  const Err = ({ k }: { k: string }) => err[k] ? <p role="alert" className="mt-3 font-medium text-[#b3261e]">{err[k]}</p> : null
  const flip = async (p: any, patch: object) => { try { await api('PATCH', `/api/admin/social/posts/${p.id}`, patch); reload() } catch (e) { toast((e as ApiError).message, true) } }
  return (
    <>
      <Title help="Connect once. After that, whatever you post there appears on the website by itself.">Instagram and YouTube</Title>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className={`${card} p-6`}><h2 className="mb-4 flex items-center gap-2.5 text-[1.4rem]"><Instagram className="-mt-1 size-7 text-ribbon" />Instagram</h2>
          {ig ? <Connected a={ig} name="Instagram" /> : !owner ? <p className="text-soft">An owner can connect this.</p> : (
            <>
              {data.instagramLogin && <button className={btn.main} disabled={!!busy} onClick={() => run('instagram', async () => { location.href = (await api('GET', '/api/admin/social/instagram/login')).url; return {} }, () => 'Opening Instagram')}>Log in with Instagram</button>}
              <details open={!data.instagramLogin} className="mt-2"><summary className="min-h-11 py-2 font-semibold">{data.instagramLogin ? 'Or paste an access token' : 'How to connect'}</summary>
                <ol className="mb-4 list-decimal space-y-1.5 pl-6 text-soft"><li>In the Instagram app, switch the account to a Professional account (free).</li><li>Open <a className="link" href="https://developers.facebook.com/apps" target="_blank" rel="noreferrer">Meta for Developers</a>, create an app and add the Instagram product.</li><li>Under &ldquo;API setup with Instagram login&rdquo;, add the account and press Generate token.</li><li>Paste the token here. It is stored encrypted and renews itself.</li></ol>
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const token = String(new FormData(e.currentTarget).get('token')); run('instagram', () => api('POST', '/api/admin/social/instagram', { token }), (r) => `Instagram connected. ${r.added} posts added.`) }}><Field name="token" label="Access token" type="password" autoComplete="off" /><button className={btn.main} disabled={!!busy}>{busy === 'instagram' ? 'Connecting…' : 'Connect Instagram'}</button></form></details>
            </>
          )}<Err k="instagram" /></section>
        <section className={`${card} p-6`}><h2 className="mb-4 flex items-center gap-2.5 text-[1.4rem]"><YouTube className="-mt-1 size-7 text-[#c4302b]" />YouTube</h2>
          {yt ? <Connected a={yt} name="YouTube" /> : !owner ? <p className="text-soft">An owner can connect this.</p> : <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const channel = String(new FormData(e.currentTarget).get('channel')); run('youtube', () => api('POST', '/api/admin/social/youtube', { channel }), (r) => `YouTube connected. ${r.added} videos added.`) }}><Field name="channel" label="Link to your channel" placeholder="https://www.youtube.com/@yourchannel" hint="No login needed. Only public videos are used." /><button className={btn.main} disabled={!!busy}>{busy === 'youtube' ? 'Connecting…' : 'Connect YouTube'}</button></form>}<Err k="youtube" /></section>
      </div>
      {data.posts.length > 0 && <section className="mt-9"><h2 className="mb-4 text-[1.4rem]">Posts on the website</h2><ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">{data.posts.map((p: any) => (
        <li key={p.id} className={`${card} overflow-hidden ${p.hidden ? 'opacity-55' : ''}`}><a href={p.permalink} target="_blank" rel="noreferrer" className="relative block aspect-square bg-mist">{p.thumb_url && <NextImage src={p.thumb_url} alt="" fill sizes="260px" className="object-cover" />}<span className="sr-only">Open the original</span></a>
          <p className="line-clamp-2 min-h-[2.9em] px-3 pt-2 text-base leading-snug">{p.caption}</p><div className="flex p-1"><button className={btn.quiet} onClick={() => flip(p, { hidden: !p.hidden })}>{p.hidden ? 'Show' : 'Hide'}</button><button className={btn.quiet} aria-pressed={p.pinned} onClick={() => flip(p, { pinned: !p.pinned })}>{p.pinned ? 'Unpin' : 'Pin first'}</button></div></li>
      ))}</ul></section>}
    </>
  )
}
