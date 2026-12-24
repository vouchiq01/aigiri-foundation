import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { env } from './env.js'

const key = createHash('sha256').update('data:' + env.secret).digest()

/** AES-256-GCM, for donor PAN numbers and social tokens at rest. */
export function encrypt(text: string): string {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key, iv)
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64')
}
export function decrypt(blob: string): string {
  const b = Buffer.from(blob, 'base64')
  const d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12))
  d.setAuthTag(b.subarray(12, 28))
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')
}
export const hmac = (secret: string, body: string | Buffer) => createHmac('sha256', secret).update(body).digest('hex')
export function safeEqual(a: string, b: string) {
  const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest()
  return timingSafeEqual(x, y)
}
export const randomToken = (bytes = 24) => randomBytes(bytes).toString('base64url')
