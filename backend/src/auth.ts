import bcrypt from 'bcryptjs'
import type { NextFunction, Request, Response } from 'express'
import { SignJWT, jwtVerify } from 'jose'
import { q } from './db.js'
import { env } from './env.js'
import { HttpError } from './http.js'

const COOKIE = 'aigiri_admin'
const HOURS = 12
const key = new TextEncoder().encode('session:' + env.secret)
const DUMMY = bcrypt.hashSync('not-a-real-password', 11)

export interface Admin { id: string; email: string; name: string; role: 'owner' | 'editor' }
declare global { namespace Express { interface Request { admin?: Admin } } }

export const hashPassword = (p: string) => bcrypt.hash(p, 11)

export async function checkLogin(email: string, password: string) {
  const [u] = await q('select * from admin_users where email = $1', [email.trim().toLowerCase()])
  // Compare against a dummy hash when the user is unknown, so timing does not reveal which emails exist.
  const ok = await bcrypt.compare(password, u?.password_hash ?? DUMMY)
  return u && ok ? u : null
}

export async function startSession(res: Response, u: any) {
  const token = await new SignJWT({ v: u.token_version }).setProtectedHeader({ alg: 'HS256' })
    .setSubject(u.id).setIssuedAt().setExpirationTime(`${HOURS}h`).sign(key)
  res.cookie(COOKIE, token, { httpOnly: true, secure: env.isProd, sameSite: 'strict', path: '/', maxAge: HOURS * 3600_000 })
  await q('update admin_users set last_login_at = now() where id = $1', [u.id])
}
export const endSession = (res: Response) => res.clearCookie(COOKIE, { path: '/' })

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  // A custom header cannot be sent cross-site without CORS approval: second CSRF layer beside SameSite=Strict.
  if (req.method !== 'GET' && req.get('x-aigiri-admin') !== '1') throw new HttpError(403, 'Request blocked')
  const token = req.cookies?.[COOKIE]
  if (!token) throw new HttpError(401, 'Please sign in')
  let sub = '', v = -1
  try { const { payload } = await jwtVerify(token, key); sub = payload.sub!; v = payload.v as number } catch { throw new HttpError(401, 'Your session has ended. Please sign in again.') }
  const [u] = await q('select id, email, name, role, token_version from admin_users where id = $1', [sub])
  if (!u || u.token_version !== v) throw new HttpError(401, 'Your session has ended. Please sign in again.')
  req.admin = { id: u.id, email: u.email, name: u.name, role: u.role }
  next()
}
export function requireOwner(req: Request, _res: Response, next: NextFunction) {
  if (req.admin?.role !== 'owner') throw new HttpError(403, 'Only an owner can do this')
  next()
}
export const audit = (req: Request, action: string, target = '') =>
  q('insert into audit_log (actor, action, target) values ($1,$2,$3)', [req.admin?.name ?? 'system', action, target])
