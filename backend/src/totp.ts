import { createHmac, randomBytes } from 'node:crypto'

// RFC 6238 codes, as used by Google Authenticator, Microsoft Authenticator and others.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const STEP = 30_000

export function base32(buf: Buffer) {
  let bits = '', out = ''
  for (const b of buf) bits += b.toString(2).padStart(8, '0')
  for (let i = 0; i < bits.length; i += 5) out += ABC[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)]
  return out
}
function unbase32(s: string) {
  const bits = [...s].map((c) => ABC.indexOf(c).toString(2).padStart(5, '0')).join('')
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)))
}
export const newSecret = () => base32(randomBytes(20))
export const stepNow = (now = Date.now()) => Math.floor(now / STEP)

export function codeAt(secret: string, step: number) {
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(step))
  const h = createHmac('sha1', unbase32(secret)).update(counter).digest(), o = h[19] & 15
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}
/** The time step a code belongs to, or null. One step either side allows for clocks that are slightly off. */
export function matchStep(secret: string, code: string, now = Date.now()): number | null {
  const s = stepNow(now)
  return [s, s - 1, s + 1].find((x) => codeAt(secret, x) === code) ?? null
}
export const otpauth = (secret: string, email: string) => `otpauth://totp/${encodeURIComponent('Aigiri Foundation')}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent('Aigiri Foundation')}`
