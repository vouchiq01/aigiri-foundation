import { Router, type RequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'
import multer from 'multer'
import { z } from 'zod'
import QRCode from 'qrcode'
import { audit, checkLogin, checkSecondStep, endSession, hashPassword, knownDevice, mustSecure, newRecoveryCodes, recoveryHash, requireAdmin, requireFresh, requireOwner, requireSecured, startSession, weakPassword } from '../auth.js'
import { emptyFor, validate } from '../content/fields.js'
import { collections, findCollection, findSingleton, forms, singletons } from '../content/schema.js'
import { decrypt, encrypt, hmac, randomToken, safeEqual } from '../crypto.js'
import { q, tx } from '../db.js'
import { env } from '../env.js'
import { byIp } from '../gate.js'
import { HttpError, bad, notFound } from '../http.js'
import { contentChanged } from '../live.js'
import { notify } from '../notify.js'
import { matchStep, newSecret, otpauth } from '../totp.js'
import { instagramExchange, instagramLoginUrl, instagramProfile } from '../social/instagram.js'
import { syncNow } from '../social/sync.js'
import { resolveChannel } from '../social/youtube.js'
import { removeFile, saveUpload } from '../storage.js'
import { newRef } from './donations.js'

export const adminRoutes = Router()
const r = adminRoutes
const uuid = (v: unknown) => { const p = z.uuid().safeParse(v); if (!p.success) throw notFound(); return p.data }
const parse = <T>(s: z.ZodType<T>, body: unknown): T => {
  const p = s.safeParse(body)
  if (!p.success) throw bad('Please check the highlighted fields', Object.fromEntries(p.error.issues.map((i) => [i.path.join('.'), i.message])))
  return p.data
}
const account = z.object({
  name: z.string({ error: 'Enter a name' }).trim().min(2, 'Enter a name').max(80),
  email: z.email('That does not look like an email address').transform((v) => v.toLowerCase()),
  password: z.string({ error: 'Choose a password' }).min(12, 'Use at least 12 characters').max(200),
})
const strong = (password: string, ...personal: string[]) => { const why = weakPassword(password, ...personal); if (why) throw bad(why, { password: why }) }

/* ---------- signing in ---------- */
const slow = { windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true, message: { error: 'Too many attempts. Please wait 15 minutes.' } }
const who = (req: any) => String(req.admin?.email ?? req.body?.email ?? '').trim().toLowerCase().slice(0, 200)
// One limit per visitor, and one per account so guesses from many computers add up. The real person's own
// browser skips the second, so nobody can lock them out by guessing on purpose.
const loginLimit: RequestHandler[] = [
  rateLimit({ ...slow, keyGenerator: byIp }),
  rateLimit({ ...slow, keyGenerator: (req) => 'account:' + who(req), skip: (req) => !who(req) || knownDevice(req, who(req)) }),
]
const noAdmins = async () => (await q<{ n: number }>('select count(*)::int as n from admin_users'))[0].n === 0

r.get('/status', async (_req, res) => { res.json({ needsSetup: await noAdmins(), needsKey: env.isProd }) })

r.post('/setup', ...loginLimit, async (req, res) => {
  if (env.isProd && !(env.setupKey && safeEqual(env.setupKey, String(req.body?.setupKey ?? '')))) throw bad('That setup key is not right', { setupKey: 'Copy ADMIN_SETUP_KEY from Render' })
  const a = parse(account, req.body); strong(a.password, a.name, a.email)
  const hash = await hashPassword(a.password)
  const [u] = await q("insert into admin_users (email, name, password_hash, role) select $1,$2,$3,'owner' where not exists (select 1 from admin_users) returning *", [a.email, a.name, hash])
  if (!u) throw new HttpError(409, 'The admin is already set up. Please sign in.')
  await startSession(req, res, u)
  res.status(201).json({ ok: true })
})
r.post('/login', ...loginLimit, async (req, res) => {
  const u = await checkLogin(String(req.body?.email ?? ''), String(req.body?.password ?? ''))
  if (!u) throw new HttpError(401, 'That email and password do not match')
  if (u.totp_secret) {
    const code = String(req.body?.code ?? '')
    if (!code) { res.json({ needsCode: true }); return }
    if (!await checkSecondStep(u, code)) {
      await q('insert into audit_log (actor, action) values ($1,$2)', [u.name, 'entered a wrong sign-in code'])
      notify('Someone knows an admin password', { Person: u.name, 'What happened': 'The right password was entered with a wrong code.', 'IP address': req.clientIp, 'Not you?': 'Change your password now. They did not get in.' })
      throw new HttpError(401, 'That code is not right, or was already used. Wait for the next one.', { code: 'Not right' })
    }
  }
  await startSession(req, res, u)
  res.json({ ok: true })
})
r.post('/logout', async (req, res) => { await endSession(req, res); res.json({ ok: true }) })

r.use(requireAdmin)
r.get('/me', (req, res) => { const a = req.admin!; res.json({ id: a.id, name: a.name, email: a.email, role: a.role, twoStep: a.twoStep, mustSecure: mustSecure(a) }) })
r.post('/password', ...loginLimit, async (req, res) => {
  const { current, password } = parse(z.object({ current: z.string(), password: account.shape.password }), req.body)
  const u = await checkLogin(req.admin!.email, current)
  if (!u) throw bad('Your current password is not right', { current: 'Not right' })
  strong(password, u.name, u.email)
  await q('update admin_users set password_hash = $2 where id = $1', [u.id, await hashPassword(password)])
  await q('delete from admin_sessions where user_id = $1 and id <> $2', [u.id, req.admin!.session])
  await audit(req, 'changed their password'); notify('An admin password was changed', { Person: u.name })
  res.json({ ok: true })
})
/** "Confirm it is you": opens sensitive actions for ten minutes. */
r.post('/confirm', ...loginLimit, async (req, res) => {
  const u = await checkLogin(req.admin!.email, String(req.body?.password ?? ''))
  if (!u) throw bad('That password is not right', { password: 'Not right' })
  if (u.totp_secret && !await checkSecondStep(u, String(req.body?.code ?? ''))) throw bad('That code is not right, or was already used. Wait for the next one.', { code: 'Not right' })
  await q('update admin_sessions set confirmed_at = now() where id = $1', [req.admin!.session])
  res.json({ ok: true })
})
r.post('/two-step/start', requireFresh, async (req, res) => {
  const secret = newSecret()
  await q('update admin_users set totp_pending = $2 where id = $1', [req.admin!.id, encrypt(secret)])
  res.json({ secret, qr: await QRCode.toDataURL(otpauth(secret, req.admin!.email), { width: 400, margin: 1 }) })
})
r.post('/two-step/enable', ...loginLimit, requireFresh, async (req, res) => {
  const [u] = await q('select totp_pending from admin_users where id = $1', [req.admin!.id])
  if (!u?.totp_pending) throw bad('Please start again')
  const step = matchStep(decrypt(u.totp_pending), String(req.body?.code ?? '').replace(/\s/g, ''))
  if (step === null) throw bad('That code does not match. Type the newest code from the app.', { code: 'Does not match' })
  const codes = newRecoveryCodes()
  await q('update admin_users set totp_secret = totp_pending, totp_pending = null, totp_step = $2, recovery_codes = $3 where id = $1', [req.admin!.id, step, JSON.stringify(codes.map(recoveryHash))])
  await q('delete from admin_sessions where user_id = $1 and id <> $2', [req.admin!.id, req.admin!.session])
  await audit(req, 'turned on two-step sign-in'); notify('Two-step sign-in was set up', { Person: req.admin!.name })
  res.json({ codes })
})
r.get('/sessions', async (req, res) => {
  const rows = await q("select id, ip, device, created_at, seen_at from admin_sessions where user_id = $1 and expires_at > now() and seen_at > now() - interval '3 hours' order by seen_at desc", [req.admin!.id])
  res.json(rows.map((s) => ({ ...s, current: s.id === req.admin!.session })))
})
r.delete('/sessions', async (req, res) => {
  await q('delete from admin_sessions where user_id = $1 and id <> $2', [req.admin!.id, req.admin!.session])
  await audit(req, 'signed out their other devices')
  res.json({ ok: true })
})
r.use(requireSecured) // everything below needs two-step sign-in on the live site

/* ---------- overview ---------- */
r.get('/schema', (_req, res) => { res.json({ singletons, collections, forms: Object.fromEntries(Object.entries(forms).map(([k, f]) => [k, { label: f.label, fields: f.fields }])) }) })
r.get('/overview', async (req, res) => {
  const owner = req.admin!.role === 'owner'
  const [subs, dons, counts, log, social] = await Promise.all([
    q("select type, count(*)::int as n from submissions where status = 'new' group by type"),
    q("select status, count(*)::int as n, coalesce(sum(amount_paise),0) as paise from donations group by status"),
    q('select collection, count(*)::int as n, count(*) filter (where published)::int as live from entries group by collection'),
    q('select actor, action, target, created_at from audit_log where $1 or actor = $2 order by id desc limit 12', [owner, req.admin!.name]),
    q('select provider, handle, last_sync_at, last_error from social_accounts'),
  ])
  res.json({ submissions: subs, donations: owner ? dons : [], counts, log, social })
})

/* ---------- content ---------- */
const keepRevision = (query: typeof q, target: string, data: unknown, by: string) => query('insert into revisions (target, data, saved_by) values ($1,$2,$3)', [target, JSON.stringify(data), by])
const guardOwner = (req: any, key: string) => { if (findSingleton(key)?.ownerOnly && req.admin.role !== 'owner') throw new HttpError(403, 'Only an owner can change this') }

r.get('/singletons/:key', async (req, res) => {
  const s = findSingleton(req.params.key); if (!s) throw notFound()
  const [row] = await q('select data, updated_at from singletons where key = $1', [s.key])
  res.json({ data: { ...emptyFor(s.fields), ...row?.data }, updatedAt: row?.updated_at ?? null })
})
r.put('/singletons/:key', async (req, res) => {
  const s = findSingleton(req.params.key); if (!s) throw notFound()
  guardOwner(req, s.key)
  if (s.key === 'donate') requireFresh(req, res, () => {}) // where the money goes
  const v = validate(s.fields, req.body?.data); if (!v.ok) throw bad('Please check the highlighted fields', v.errors)
  await tx(async (t) => {
    const [old] = await t('select data from singletons where key = $1 for update', [s.key])
    if (old) await keepRevision(t, `singleton:${s.key}`, old.data, req.admin!.name)
    await t('insert into singletons (key, data) values ($1,$2) on conflict (key) do update set data = excluded.data, updated_at = now()', [s.key, JSON.stringify(v.data)])
  })
  if (s.key === 'donate') notify('Payment details were saved', { By: req.admin!.name, 'UPI ID is now': v.data.upiId, 'Account number is now': v.data.accountNumber, 'Not expected?': 'Check the donate page now.' })
  await audit(req, 'updated', s.label); contentChanged()
  res.json({ data: v.data })
})

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item'
async function freeSlug(collection: string, wanted: string, except = '00000000-0000-0000-0000-000000000000') {
  const taken = new Set((await q('select slug from entries where collection = $1 and id <> $2', [collection, except])).map((x) => x.slug))
  let s = wanted, i = 2
  while (taken.has(s)) s = `${wanted}-${i++}`
  return s
}
r.get('/entries/:collection', async (req, res) => {
  const c = findCollection(req.params.collection); if (!c) throw notFound()
  res.json(await q('select id, slug, data, position, published, updated_at from entries where collection = $1 order by position, created_at desc', [c.key]))
})
r.get('/entries/:collection/:id', async (req, res) => {
  const c = findCollection(req.params.collection); if (!c) throw notFound()
  const [e] = await q('select id, slug, data, published, updated_at from entries where collection = $1 and id = $2', [c.key, uuid(req.params.id)])
  if (!e) throw notFound('This item was deleted')
  res.json({ ...e, data: { ...emptyFor(c.fields), ...e.data } })
})
r.post('/entries/:collection', async (req, res) => {
  const c = findCollection(req.params.collection); if (!c) throw notFound()
  const v = validate(c.fields, req.body?.data); if (!v.ok) throw bad('Please check the highlighted fields', v.errors)
  const title = String(v.data[c.titleField] || c.singular)
  const slug = await freeSlug(c.key, slugify(req.body?.slug || title))
  const [e] = await q('insert into entries (collection, slug, data, published, position) values ($1,$2,$3,$4,(select coalesce(min(position),0)-1 from entries where collection = $1)) returning id, slug, data, published', [c.key, slug, JSON.stringify(v.data), req.body?.published !== false])
  await audit(req, `added a ${c.singular}`, title); contentChanged()
  res.status(201).json(e)
})
r.put('/entries/:collection/order', async (req, res) => {
  const c = findCollection(req.params.collection); if (!c) throw notFound()
  const ids = parse(z.object({ ids: z.array(z.uuid()).max(1000) }), req.body).ids
  await tx(async (t) => { for (const [i, id] of ids.entries()) await t('update entries set position = $1 where id = $2 and collection = $3', [i, id, c.key]) })
  await audit(req, 'reordered', c.label); contentChanged()
  res.json({ ok: true })
})
r.put('/entries/:collection/:id', async (req, res) => {
  const c = findCollection(req.params.collection); if (!c) throw notFound()
  const id = uuid(req.params.id)
  const v = validate(c.fields, req.body?.data); if (!v.ok) throw bad('Please check the highlighted fields', v.errors)
  const slug = req.body?.slug ? await freeSlug(c.key, slugify(String(req.body.slug)), id) : null
  const e = await tx(async (t) => {
    const [old] = await t('select data from entries where id = $1 and collection = $2 for update', [id, c.key])
    if (!old) throw notFound('This item was deleted')
    await keepRevision(t, `entry:${id}`, old.data, req.admin!.name)
    return (await t('update entries set data = $1, published = $2, slug = coalesce($3, slug), updated_at = now() where id = $4 returning id, slug, data, published', [JSON.stringify(v.data), req.body?.published !== false, slug, id]))[0]
  })
  await audit(req, `updated a ${c.singular}`, String(v.data[c.titleField] ?? '')); contentChanged()
  res.json(e)
})
r.patch('/entries/:collection/:id/published', async (req, res) => {
  const c = findCollection(req.params.collection); if (!c) throw notFound()
  const [e] = await q('update entries set published = $1, updated_at = now() where id = $2 and collection = $3 returning data', [req.body?.published === true, uuid(req.params.id), c.key])
  if (!e) throw notFound()
  await audit(req, req.body?.published ? 'published' : 'hid', String(e.data[c.titleField] ?? c.singular)); contentChanged()
  res.json({ ok: true })
})
r.delete('/entries/:collection/:id', async (req, res) => {
  const c = findCollection(req.params.collection); if (!c) throw notFound()
  const id = uuid(req.params.id)
  const [e] = await q('with gone as (delete from entries where id = $1 and collection = $2 returning id, collection, slug, data) insert into deleted_entries (id, collection, slug, data, deleted_by) select id, collection, slug, data, $3 from gone returning data', [id, c.key, req.admin!.name])
  if (!e) throw notFound()
  await audit(req, `deleted a ${c.singular}`, String(e.data[c.titleField] ?? '')); contentChanged()
  res.json({ ok: true })
})
r.get('/deleted/:collection', async (req, res) => {
  const c = findCollection(req.params.collection); if (!c) throw notFound()
  res.json((await q('select id, data, deleted_by, deleted_at from deleted_entries where collection = $1 order by deleted_at desc limit 100', [c.key])).map((d) => ({ id: d.id, title: String(d.data[c.titleField] || c.singular), by: d.deleted_by, at: d.deleted_at })))
})
r.post('/deleted/:collection/:id/restore', async (req, res) => {
  const c = findCollection(req.params.collection); if (!c) throw notFound()
  const id = uuid(req.params.id)
  const [d] = await q('select slug, data from deleted_entries where id = $1 and collection = $2', [id, c.key])
  if (!d) throw notFound('This item is already back')
  const slug = await freeSlug(c.key, d.slug)
  await tx(async (t) => {
    if (!(await t('delete from deleted_entries where id = $1 returning id', [id])).length) throw notFound('This item is already back')
    await t('insert into entries (id, collection, slug, data, published) values ($1,$2,$3,$4,false)', [id, c.key, slug, JSON.stringify(d.data)]) // hidden until someone has looked at it
  })
  await audit(req, `brought back a ${c.singular}`, String(d.data[c.titleField] ?? ''))
  res.json({ ok: true })
})
const target = z.string().regex(/^(singleton:[a-z]+|entry:[0-9a-f-]{36})$/)
r.get('/revisions', async (req, res) => {
  const t = parse(target, req.query.target)
  guardOwner(req, t.replace('singleton:', ''))
  res.json(await q('select id, data, saved_by, created_at from revisions where target = $1 order by id desc limit 20', [t]))
})

/* ---------- photos and files ---------- */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 } }) // one at a time: files are held in memory
r.get('/media', async (_req, res) => { res.json(await q('select id, url, alt, width, height, bytes, mime, storage_key is not null as removable from media order by created_at desc, id limit 1000')) })
r.post('/media', upload.array('files', 1), async (req, res) => {
  const files = (req.files as Express.Multer.File[]) ?? []
  if (!files.length) throw bad('Choose at least one file')
  const out = []
  for (const f of files) out.push(await saveUpload(f))
  await audit(req, `uploaded ${out.length} file${out.length > 1 ? 's' : ''}`)
  res.status(201).json(out)
})
r.patch('/media/:id', async (req, res) => {
  await q('update media set alt = $1 where id = $2', [String(req.body?.alt ?? '').slice(0, 300), uuid(req.params.id)])
  res.json({ ok: true })
})
r.delete('/media/:id', async (req, res) => {
  const [m] = await q('select * from media where id = $1', [uuid(req.params.id)])
  if (!m) throw notFound()
  if (!m.storage_key) throw bad('This photo came with the website and cannot be deleted')
  const [used] = await q("select 1 from (select data::text as d from singletons union all select data::text from entries) x where position($1 in d) > 0 limit 1", [m.url])
  if (used) throw new HttpError(409, 'This photo is still used on the website. Replace it there first.')
  await q('delete from media where id = $1', [m.id])
  await removeFile(m.storage_key)
  await audit(req, 'deleted a photo')
  res.json({ ok: true })
})

/* ---------- messages ---------- */
r.get('/submissions', async (_req, res) => { res.json(await q('select * from submissions order by created_at desc limit 1000')) })
r.patch('/submissions/:id', async (req, res) => {
  const b = parse(z.object({ status: z.enum(['new', 'in_progress', 'done', 'archived']).optional(), notes: z.string().max(5000).optional() }), req.body)
  await q('update submissions set status = coalesce($1, status), notes = coalesce($2, notes) where id = $3', [b.status ?? null, b.notes ?? null, uuid(req.params.id)])
  res.json({ ok: true })
})
r.post('/submissions/:id/publish-review', async (req, res) => {
  const [s] = await q("select * from submissions where id = $1 and type = 'review'", [uuid(req.params.id)])
  if (!s) throw notFound()
  if (s.status === 'done') throw new HttpError(409, 'This review is already published')
  const c = findCollection('reviews')!
  const data = { ...emptyFor(c.fields), name: s.data.name, role: s.data.role, text: s.data.text }
  const slug = await freeSlug('reviews', slugify(s.data.name))
  await tx(async (t) => {
    await t("insert into entries (collection, slug, data, position) values ('reviews',$1,$2,(select coalesce(min(position),0)-1 from entries where collection = 'reviews'))", [slug, JSON.stringify(data)])
    await t("update submissions set status = 'done' where id = $1", [s.id])
  })
  await audit(req, 'published a review', s.data.name); contentChanged()
  res.json({ ok: true })
})
r.delete('/submissions/:id', requireOwner, async (req, res) => {
  await q('delete from submissions where id = $1', [uuid(req.params.id)])
  await audit(req, 'deleted a message')
  res.json({ ok: true })
})

/* ---------- donations (owner only) ---------- */
r.use('/donations', requireOwner)
r.get('/donations', async (_req, res) => {
  const rows = await q("select d.id, d.ref, d.amount_paise, d.method, d.status, d.donor_name, d.donor_email, d.donor_phone, d.donor_address, d.message, d.anonymous, d.occasion, d.honouree, d.utr, d.razorpay_payment_id, d.confirmed_at, d.created_at, d.pan_encrypted is not null as has_pan, (select count(*)::int from donations x where x.utr = d.utr and x.id <> d.id) as same_utr, e.data->>'name' as campaign from donations d left join entries e on e.id = d.campaign_id order by d.created_at desc limit 2000")
  res.json(rows.map((d) => ({ ...d, amount: Number(d.amount_paise) / 100 })))
})
r.get('/donations/:id/pan', requireFresh, async (req, res) => {
  const [d] = await q('select ref, pan_encrypted from donations where id = $1', [uuid(req.params.id)])
  if (!d?.pan_encrypted) throw notFound('No PAN was given')
  await audit(req, 'viewed the PAN of donation', d.ref)
  res.set('Cache-Control', 'no-store').json({ pan: decrypt(d.pan_encrypted) })
})
r.post('/donations', async (req, res) => {
  const b = parse(z.object({ name: z.string().trim().min(2, 'Enter a name').max(120), amount: z.coerce.number().int('Whole rupees only').min(1, 'Enter an amount').max(1e10), campaignId: z.union([z.literal(''), z.uuid()]).default(''), phone: z.string().max(20).default(''), email: z.string().max(200).default(''), anonymous: z.boolean().default(false), note: z.string().max(280).default('') }), req.body)
  const ref = newRef()
  await q("insert into donations (ref, token, amount_paise, method, status, campaign_id, donor_name, donor_phone, donor_email, message, anonymous, confirmed_at) values ($1,$2,$3,'manual','confirmed',$4,$5,$6,$7,$8,$9,now())", [ref, randomToken(), b.amount * 100, b.campaignId || null, b.name, b.phone, b.email, b.note, b.anonymous])
  await audit(req, 'recorded a donation', ref); contentChanged()
  res.status(201).json({ ref })
})
r.patch('/donations/:id', async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['pending', 'submitted', 'confirmed', 'rejected']) }), req.body)
  const [d] = await q("update donations set status = $1, confirmed_at = case when $1 = 'confirmed' then coalesce(confirmed_at, now()) else null end where id = $2 and method <> 'razorpay' returning ref", [status, uuid(req.params.id)])
  if (!d) throw bad('Card and gateway payments are confirmed by Razorpay and cannot be changed here')
  await audit(req, `marked donation ${status}`, d.ref); contentChanged()
  res.json({ ok: true })
})

/* ---------- Instagram and YouTube ---------- */
r.get('/social', async (_req, res) => {
  const [accounts, posts] = await Promise.all([
    q('select provider, handle, last_sync_at, last_error, token_expires_at from social_accounts'),
    q('select id, provider, kind, caption, permalink, thumb_url, hidden, pinned, published_at from social_posts order by published_at desc limit 200'),
  ])
  res.json({ accounts, posts, instagramLogin: Boolean(env.instagramAppId && env.instagramAppSecret), callback: `${env.siteUrl}/admin/connections` })
})
r.patch('/social/posts/:id', async (req, res) => {
  const b = parse(z.object({ hidden: z.boolean().optional(), pinned: z.boolean().optional() }), req.body)
  await q('update social_posts set hidden = coalesce($1, hidden), pinned = coalesce($2, pinned) where id = $3', [b.hidden ?? null, b.pinned ?? null, uuid(req.params.id)])
  contentChanged(); res.json({ ok: true })
})
const states = (adminId: string) => hmac(env.secret, 'instagram:' + adminId)
r.get('/social/instagram/login', requireOwner, (req, res) => {
  if (!env.instagramAppId) throw bad('Add INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET on Render first')
  res.json({ url: instagramLoginUrl(states(req.admin!.id)) })
})
r.post('/social/instagram', requireOwner, async (req, res) => {
  const b = parse(z.object({ token: z.string().trim().max(2000).optional(), code: z.string().max(2000).optional(), state: z.string().optional() }), req.body)
  let token = b.token ?? '', expiresIn = 60 * 86400
  try {
    if (b.code) {
      if (!safeEqual(states(req.admin!.id), b.state ?? '')) throw new Error('This link has expired. Please connect again.')
      ;({ token, expiresIn } = await instagramExchange(b.code))
    }
    if (!token) throw new Error('Paste the access token')
    const me = await instagramProfile(token)
    await tx(async (t) => {
      const [old] = await t("select external_id from social_accounts where provider = 'instagram'")
      if (old && old.external_id !== me.id) await t("delete from social_posts where provider = 'instagram'")
      await t("insert into social_accounts (provider, handle, external_id, token_encrypted, token_expires_at) values ('instagram',$1,$2,$3, now() + make_interval(secs => $4)) on conflict (provider) do update set handle = excluded.handle, external_id = excluded.external_id, token_encrypted = excluded.token_encrypted, token_expires_at = excluded.token_expires_at, last_error = null", ['@' + me.username, me.id, encrypt(token), expiresIn])
    })
  } catch (e) { throw bad((e as Error).message) }
  await audit(req, 'connected Instagram')
  res.json({ added: await syncNow('instagram').catch(() => 0) })
})
r.post('/social/youtube', requireOwner, async (req, res) => {
  const ch = await resolveChannel(String(req.body?.channel ?? '')).catch((e) => { throw bad(e.message) })
  await tx(async (t) => {
    const [old] = await t("select external_id from social_accounts where provider = 'youtube'")
    if (old && old.external_id !== ch.id) await t("delete from social_posts where provider = 'youtube'")
    await t("insert into social_accounts (provider, handle, external_id) values ('youtube',$1,$2) on conflict (provider) do update set handle = excluded.handle, external_id = excluded.external_id, last_error = null", [ch.handle, ch.id])
  })
  await audit(req, 'connected YouTube', ch.handle)
  res.json({ added: await syncNow('youtube').catch((e) => { throw bad(e.message) }) })
})
r.post('/social/:provider/sync', async (req, res) => {
  const added = await syncNow(String(req.params.provider)).catch((e) => { throw bad(e.message) })
  res.json({ added })
})
r.delete('/social/:provider', requireOwner, async (req, res) => {
  await tx(async (t) => { await t('delete from social_accounts where provider = $1', [req.params.provider]); await t('delete from social_posts where provider = $1', [req.params.provider]) })
  await audit(req, 'disconnected', String(req.params.provider)); contentChanged()
  res.json({ ok: true })
})

/* ---------- people ---------- */
r.use('/users', requireOwner)
r.get('/users', async (_req, res) => { res.json(await q('select id, name, email, role, last_login_at, created_at, totp_secret is not null as two_step from admin_users order by created_at')) })
r.post('/users', requireFresh, async (req, res) => {
  const a = parse(account.extend({ role: z.enum(['owner', 'editor']) }), req.body); strong(a.password, a.name, a.email)
  const [u] = await q('insert into admin_users (email, name, password_hash, role) values ($1,$2,$3,$4) on conflict (email) do nothing returning id', [a.email, a.name, await hashPassword(a.password), a.role])
  if (!u) throw bad('Someone with this email already has access', { email: 'Already added' })
  await audit(req, `added ${a.role}`, a.name); notify('Someone was given access to the admin', { Person: a.name, Email: a.email, Role: a.role, By: req.admin!.name })
  res.status(201).json(u)
})
/** Lost phone and no recovery codes: another owner clears it, and the person sets it up again. */
r.post('/users/:id/reset-two-step', requireFresh, async (req, res) => {
  const id = uuid(req.params.id)
  if (id === req.admin!.id) throw bad('Another owner has to do this for you')
  const [u] = await q("update admin_users set totp_secret = null, totp_pending = null, recovery_codes = '[]' where id = $1 returning name", [id])
  if (!u) throw notFound()
  await q('delete from admin_sessions where user_id = $1', [id])
  await audit(req, 'reset two-step sign-in for', u.name); notify('Two-step sign-in was reset', { Person: u.name, By: req.admin!.name })
  res.json({ ok: true })
})
r.delete('/users/:id', requireFresh, async (req, res) => {
  const id = uuid(req.params.id)
  if (id === req.admin!.id) throw bad('You cannot remove yourself')
  const [u] = await q('delete from admin_users where id = $1 returning name', [id])
  if (!u) throw notFound()
  await audit(req, 'removed access for', u.name); notify('Someone lost access to the admin', { Person: u.name, By: req.admin!.name })
  res.json({ ok: true })
})
