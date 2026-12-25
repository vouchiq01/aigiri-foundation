import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after } from 'node:test'
import http from 'node:http'
import type { AddressInfo } from 'node:net'

// A throwaway database and a stand-in for the website, so tests never touch real data or services.
const dir = mkdtempSync(path.join(tmpdir(), 'aigiri-test-'))
export const site_ = { refreshes: 0 }
const site = http.createServer((req, res) => { if (req.url === '/api/revalidate' && req.headers['x-revalidate-secret'] === 'rv') site_.refreshes++; res.end('{}') })
await new Promise<void>((r) => site.listen(0, r))
Object.assign(process.env, { DATA_DIR: dir, NODE_ENV: 'test', MEMORY_DB: '1', DATABASE_URL: '', SUPABASE_URL: '', RAZORPAY_KEY_ID: '', RAZORPAY_KEY_SECRET: 'rzp-secret', RAZORPAY_WEBHOOK_SECRET: 'hook-secret', RESEND_API_KEY: '', REVALIDATE_SECRET: 'rv', STRICT: process.env.STRICT ?? '', SITE_URL: `http://localhost:${(site.address() as AddressInfo).port}` })

const { proxyProof } = await import('../src/gate.js')
const { createApp } = await import('../src/app.js')
const { initDb, closeDb, q, tx } = await import('../src/db.js')
const { seedIfEmpty } = await import('../src/content/seed.js')
const { upgradeContent } = await import('../src/content/upgrade.js')
const { initStorage } = await import('../src/storage.js')

export const pw = 'copper lantern seven rivers'
export async function call(method: string, url: string, body?: unknown, cookie = '', headers: Record<string, string> = {}) {
  const form = body instanceof FormData
  const r = await fetch(base + url, { method, body: body === undefined ? undefined : form ? body : JSON.stringify(body), headers: { ...(form || body === undefined ? {} : { 'Content-Type': 'application/json' }), 'x-aigiri-admin': '1', 'x-aigiri-proxy': proxyProof(), 'x-aigiri-ip': '203.0.113.7', cookie, ...headers } })
  const text = await r.text()
  return { status: r.status, body: text.startsWith('{') || text.startsWith('[') ? JSON.parse(text) : text, cookie: r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; '), raw: text }
}
export const content = async () => (await call('GET', '/api/public/content')).body

await initDb(); await tx((t) => seedIfEmpty(t)); await tx(upgradeContent); await initStorage()
const server = createApp().listen(0)
await new Promise((r) => server.once('listening', r))
export const base = `http://localhost:${(server.address() as AddressInfo).port}`
export const owner = (await call('POST', '/api/admin/setup', { name: 'Owner', email: 'Owner@Example.org', password: pw })).cookie
await call('POST', '/api/admin/users', { name: 'Editor', email: 'editor@example.org', password: pw, role: 'editor' }, owner)
export const editor = (await call('POST', '/api/admin/login', { email: 'editor@example.org', password: pw })).cookie
export { q }
after(async () => { server.closeAllConnections(); server.close(); site.closeAllConnections(); site.close(); await closeDb(); rmSync(dir, { recursive: true, force: true }) })

