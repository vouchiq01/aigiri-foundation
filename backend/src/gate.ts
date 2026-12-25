import type { NextFunction, Request, Response } from 'express'
import { ipKeyGenerator } from 'express-rate-limit'
import { hmac, safeEqual } from './crypto.js'
import { env } from './env.js'
import { HttpError } from './http.js'

declare global { namespace Express { interface Request { clientIp: string } } }

/** Sent by the website's own server (frontend/src/proxy.ts) with every API call it passes on. */
export const proxyProof = () => hmac(env.revalidateSecret, 'aigiri-proxy')

// Reachable without the website: health checks, public photos, public content, the live stream, signed payment messages,
// and photo uploads (too big for the website's proxy; they still need a signed-in session).
const OPEN = [/^\/health$/, /^\/uploads\//, /^\/api\/public\/(content|live)$/, /^\/api\/webhooks\/razorpay\/?$/, /^\/api\/admin\/media$/]

/**
 * On the live site the login, forms and donations answer only to the website itself, never to
 * someone calling the Render address directly. This also makes the visitor's IP address trustworthy,
 * which every attempt limit depends on.
 */
export function gate(req: Request, _res: Response, next: NextFunction) {
  const proven = Boolean(env.revalidateSecret) && safeEqual(req.get('x-aigiri-proxy') ?? '', proxyProof())
  req.clientIp = (proven && req.get('x-aigiri-ip')) || req.ip || 'unknown'
  if (env.strict && !proven && !OPEN.some((p) => p.test(req.path))) throw new HttpError(403, 'Please use the website')
  next()
}
export const byIp = (req: Request) => ipKeyGenerator(req.clientIp)
