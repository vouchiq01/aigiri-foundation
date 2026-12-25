/** ₹11 crore, ₹1.8 crore, ₹2.5 lakh, ₹1,500: the way amounts are said in India. */
export function inr(n: number, exact = false): string {
  const trim = (x: number) => String(Math.floor(x * 100) / 100)
  if (!exact && n >= 1e7) return `₹${trim(n / 1e7)} crore`
  if (!exact && n >= 1e5) return `₹${trim(n / 1e5)} lakh`
  return '₹' + Math.round(n).toLocaleString('en-IN')
}
export function day(d: string): string {
  if (!d) return ''
  return new Date(d.length === 10 ? d + 'T00:00:00+05:30' : d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
}
/** A phone number the way WhatsApp links want it, or nothing when it cannot be one. */
export function waNumber(phone: string): string {
  const d = (phone || '').replace(/\D/g, '').replace(/^0+/, '')
  return d.length === 10 ? `91${d}` : d.length > 10 && d.length <= 15 ? d : ''
}
export const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
export function youtubeId(url: string): string | null {
  return url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)?.[1] ?? null
}
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100').replace(/\/$/, '')
export const absolute = (u: string) => (u.startsWith('/') ? siteUrl + u : u)
/** Link previews in WhatsApp want a JPEG of moderate size; Next's image service makes one from any photo. */
export const shareImage = (src: string) => `${siteUrl}/_next/image?url=${encodeURIComponent(src)}&w=1200&q=75`
