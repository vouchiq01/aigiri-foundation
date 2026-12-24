import { env } from './env.js'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** Optional email alert to the team (Resend). Never blocks or fails the visitor's request. */
export function notify(subject: string, lines: Record<string, unknown>) {
  if (!env.resendKey || !env.notifyFrom || !env.notifyTo) return
  const html = `<h2>${esc(subject)}</h2>` + Object.entries(lines).filter(([, v]) => v !== '' && v != null)
    .map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(String(v))}</p>`).join('') + `<p><a href="${env.siteUrl}/admin">Open the admin</a></p>`
  fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${env.resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.notifyFrom, to: env.notifyTo.split(',').map((s) => s.trim()), subject, html }), signal: AbortSignal.timeout(10_000),
  }).then((r) => { if (!r.ok) console.warn('email alert failed', r.status) }).catch((e) => console.warn('email alert failed', e.message))
}
