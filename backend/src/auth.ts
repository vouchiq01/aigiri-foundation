import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import type { NextFunction, Request, Response } from 'express'
import { decrypt, hmac, randomToken, safeEqual } from './crypto.js'
import { q } from './db.js'
import { env } from './env.js'
import { HttpError } from './http.js'
import { notify } from './notify.js'
import { base32, matchStep } from './totp.js'

// The __Host- prefix makes browsers refuse the cookie unless it is HTTPS-only and set by this exact site.
const pre = env.isProd ? '__Host-' : ''
const COOKIE = pre + 'aigiri_admin', DEVICE = pre + 'aigiri_device'
const HOURS = 12 // signed out after this, whatever happens
const IDLE_HOURS = 3 // or after this long without the admin being open
const FRESH_MINUTES = 10 // how long a password check counts for sensitive changes
const DUMMY = bcrypt.hashSync('not-a-real-password', 12)

export interface Admin { id: string; email: string; name: string; role: 'owner' | 'editor'; twoStep: boolean; session: string; confirmedAt: number }
declare global { namespace Express { interface Request { admin?: Admin } } }

export const sha = (s: string) => createHash('sha256').update(s).digest('hex')
export const hashPassword = (p: string) => bcrypt.hash(p, 12)

/* ---------- passwords ---------- */
const COMMON = /^(.)\1+$|password|passw0rd|qwerty|asdfgh|letmein|welcome|iloveyou|admin|aigiri|foundation|123456|abcdef|987654/i
/** Length matters most; this only stops passwords that attackers try first. */
export function weakPassword(p: string, ...personal: string[]): string | null {
  if (Buffer.byteLength(p) > 72) return 'Use at most 72 characters' // bcrypt ignores anything longer
  if (COMMON.test(p) && p.replace(new RegExp(COMMON.source, 'gi'), '').length < 10) return 'That is too easy to guess. Try four unrelated words.'
  if (personal.flatMap((x) => x.toLowerCase().split(/[^\p{L}\p{N}]+/u)).some((w) => w.length > 3 && p.toLowerCase().includes(w) && p.length - w.length < 10)) return 'Do not use your name or email in the password'
  return null
}
export async function checkLogin(email: string, password: string) {
  const [u] = await q('select * from admin_users where email = $1', [email.trim().toLowerCase()])
  // Compare against a dummy hash when the user is unknown, so timing does not reveal which emails exist.
  const ok = await bcrypt.compare(password.slice(0, 200), u?.password_hash ?? DUMMY)
  return u && ok ? u : null
}

/* ---------- two-step codes ---------- */
export const newRecoveryCodes = () => Array.from({ length: 8 }, () => base32(randomBytes(10)).slice(0, 12).replace(/(.{4})(?=.)/g, '$1-'))
const tidy = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')
export const recoveryHash = (code: string) => sha('recovery:' + tidy(code))

/** Accepts an app code or a recovery code. Each works once: the database update decides, so two simultaneous tries cannot both pass. */
export async function checkSecondStep(u: any, raw: string): Promise<boolean> {
  const code = tidy(raw)
  if (/^\d{6}$/.test(code)) {
    const step = matchStep(decrypt(u.totp_secret), code)
    return step !== null && (await q('update admin_users set totp_step = $2 where id = $1 and totp_step < $2 returning id', [u.id, step])).length > 0
  }
  if (code.length !== 12) return false
  const used = await q('update admin_users set recovery_codes = recovery_codes - $2::text where id = $1 and jsonb_exists(recovery_codes, $2::text) returning recovery_codes', [u.id, recoveryHash(code)])
  if (used[0]) notify('A recovery code was used to sign in', { Person: u.name, 'Codes left': used[0].recovery_codes.length })
  return used.length > 0
}

/* ---------- sessions ---------- */
const cookie = { httpOnly: true, secure: env.isProd, sameSite: 'strict', path: '/' } as const
const deviceMark = (email: string) => hmac(env.secret, 'device:' + email.trim().toLowerCase())
/** True when this browser has signed in to this account before. Lets the real person in while a stranger's guesses are being blocked. */
export const knownDevice = (req: Request, email: string) => safeEqual(String(req.cookies?.[DEVICE] ?? ''), deviceMark(email))
const deviceName = (ua = '') => {
  const os = /iPhone|iPad/.test(ua) ? 'iPhone or iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Unknown device'
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : ''
  return br ? `${br} on ${os}` : os
}
export async function startSession(req: Request, res: Response, u: any) {
  // Only a hash is stored: someone reading the database cannot sign in with it.
  const token = randomToken(32), device = deviceName(req.get('user-agent'))
  await q("delete from admin_sessions where expires_at < now() or seen_at < now() - make_interval(hours => $1)", [IDLE_HOURS])
  await q('insert into admin_sessions (token_hash, user_id, ip, device, expires_at) values ($1,$2,$3,$4, now() + make_interval(hours => $5))', [sha(token), u.id, req.clientIp, device, HOURS])
  if (!knownDevice(req, u.email)) notify('New sign-in to the Aigiri admin', { Person: u.name, Device: device, 'IP address': req.clientIp, 'Not you?': 'Change your password and use "Sign out everywhere" in My account.' })
  res.cookie(COOKIE, token, { ...cookie, maxAge: HOURS * 3600_000 })
  res.cookie(DEVICE, deviceMark(u.email), { ...cookie, maxAge: 180 * 86400_000 })
  await q('update admin_users set last_login_at = now() where id = $1', [u.id])
}
export async function endSession(req: Request, res: Response) {
  const token = req.cookies?.[COOKIE]
  if (token) await q('delete from admin_sessions where token_hash = $1', [sha(String(token))])
  res.clearCookie(COOKIE, cookie)
}

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  // A custom header cannot be sent cross-site without CORS approval: second CSRF layer beside SameSite=Strict.
  if (req.method !== 'GET' && req.get('x-aigiri-admin') !== '1') throw new HttpError(403, 'Request blocked')
  const token = req.cookies?.[COOKIE]
  if (!token) throw new HttpError(401, 'Please sign in')
  const [u] = await q(`select u.id, u.email, u.name, u.role, u.totp_secret is not null as two_step, s.id as session, s.confirmed_at, s.seen_at < now() - interval '1 minute' as stale
    from admin_sessions s join admin_users u on u.id = s.user_id
    where s.token_hash = $1 and s.expires_at > now() and s.seen_at > now() - make_interval(hours => $2)`, [sha(String(token)), IDLE_HOURS])
  if (!u) throw new HttpError(401, 'Your session has ended. Please sign in again.')
  if (u.stale) await q('update admin_sessions set seen_at = now() where id = $1', [u.session])
  req.admin = { id: u.id, email: u.email, name: u.name, role: u.role, twoStep: u.two_step, session: u.session, confirmedAt: new Date(u.confirmed_at).getTime() }
  next()
}
/** On the live site nothing opens until the person has turned on two-step sign-in. */
export const mustSecure = (a: Admin) => env.strict && !a.twoStep
export function requireSecured(req: Request, _res: Response, next: NextFunction) {
  if (mustSecure(req.admin!)) throw new HttpError(403, 'Turn on two-step sign-in first', undefined, 'secure')
  next()
}
export function requireOwner(req: Request, _res: Response, next: NextFunction) {
  if (req.admin?.role !== 'owner') throw new HttpError(403, 'Only an owner can do this')
  next()
}
/** For changes that move money or access: the password (and code) must have been entered in the last few minutes. */
export function requireFresh(req: Request, _res: Response, next: NextFunction) {
  if (Date.now() - req.admin!.confirmedAt > FRESH_MINUTES * 60_000) throw new HttpError(403, 'Please confirm it is you', undefined, 'confirm')
  next()
}
export const audit = (req: Request, action: string, target = '') =>
  q('insert into audit_log (actor, action, target) values ($1,$2,$3)', [req.admin?.name ?? 'system', action, target])
