import { env } from '../env.js'

const G = 'https://graph.instagram.com'
export interface FetchedPost { externalId: string; kind: string; caption: string; permalink: string; thumbSource: string; publishedAt: string }

async function api(url: string, init?: RequestInit) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) })
  const j: any = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error('Instagram said: ' + (j?.error?.message || j?.error_message || `error ${r.status}`))
  return j
}
const redirectUri = () => `${env.siteUrl}/admin/connections`

export const instagramLoginUrl = (state: string) => 'https://www.instagram.com/oauth/authorize?' + new URLSearchParams({
  client_id: env.instagramAppId, redirect_uri: redirectUri(), response_type: 'code', scope: 'instagram_business_basic', state })

export async function instagramExchange(code: string) {
  const short = await api('https://api.instagram.com/oauth/access_token', { method: 'POST', body: new URLSearchParams({
    client_id: env.instagramAppId, client_secret: env.instagramAppSecret, grant_type: 'authorization_code', redirect_uri: redirectUri(), code }) })
  const token = short.access_token ?? short.data?.[0]?.access_token
  const long = await api(`${G}/access_token?` + new URLSearchParams({ grant_type: 'ig_exchange_token', client_secret: env.instagramAppSecret, access_token: token }))
  return { token: long.access_token as string, expiresIn: Number(long.expires_in) }
}
/** Long-lived tokens last 60 days; refreshing them early means nobody ever has to reconnect. */
export async function instagramRefresh(token: string) {
  const r = await api(`${G}/refresh_access_token?` + new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: token }))
  return { token: r.access_token as string, expiresIn: Number(r.expires_in) }
}
export async function instagramProfile(token: string) {
  const r = await api(`${G}/me?` + new URLSearchParams({ fields: 'user_id,username', access_token: token }))
  return { id: String(r.user_id ?? r.id), username: String(r.username) }
}
export async function instagramPosts(token: string): Promise<FetchedPost[]> {
  const r = await api(`${G}/me/media?` + new URLSearchParams({ fields: 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp', limit: '24', access_token: token }))
  return (r.data ?? []).filter((m: any) => /^https:\/\/(www\.)?instagram\.com\//.test(m.permalink)).map((m: any) => ({
    externalId: String(m.id), kind: m.media_type === 'VIDEO' ? 'video' : 'image', caption: m.caption ?? '',
    permalink: m.permalink, thumbSource: m.thumbnail_url || (m.media_type === 'VIDEO' ? '' : m.media_url) || '', publishedAt: m.timestamp }))
}
