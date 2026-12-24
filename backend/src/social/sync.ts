import { decrypt, encrypt } from '../crypto.js'
import { q } from '../db.js'
import { contentChanged } from '../live.js'
import { putFile, toWebp } from '../storage.js'
import { instagramPosts, instagramRefresh, type FetchedPost } from './instagram.js'
import { youtubeVideos } from './youtube.js'

const EVERY = 30 * 60_000
const running = new Map<string, Promise<number>>()

/** Social networks expire their image links, so each picture is copied into our own storage once. */
async function copyThumb(url: string) {
  if (!url) return ''
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) })
  if (!r.ok) return ''
  const { data } = await toWebp(Buffer.from(await r.arrayBuffer()), 1080)
  return (await putFile('social', data, 'webp', 'image/webp')).url
}

export async function savePosts(provider: string, posts: FetchedPost[]) {
  const known = new Map((await q('select external_id, thumb_url from social_posts where provider = $1', [provider])).map((r) => [r.external_id, r.thumb_url]))
  let added = 0
  for (const p of posts) {
    const thumb = known.get(p.externalId) || await copyThumb(p.thumbSource).catch(() => '')
    if (!known.has(p.externalId)) added++
    await q(`insert into social_posts (provider, external_id, kind, caption, permalink, thumb_url, published_at) values ($1,$2,$3,$4,$5,$6,$7)
      on conflict (provider, external_id) do update set caption = excluded.caption, permalink = excluded.permalink, thumb_url = excluded.thumb_url`,
      [provider, p.externalId, p.kind, p.caption.slice(0, 2200), p.permalink, thumb, p.publishedAt])
  }
  return added
}

async function run(provider: string): Promise<number> {
  const [a] = await q('select * from social_accounts where provider = $1', [provider])
  if (!a) throw new Error('Not connected')
  try {
    let posts: FetchedPost[]
    if (provider === 'youtube') posts = await youtubeVideos(a.external_id)
    else {
      let token = decrypt(a.token_encrypted)
      const left = a.token_expires_at ? new Date(a.token_expires_at).getTime() - Date.now() : 0
      if (left < 30 * 86400_000) {
        const fresh = await instagramRefresh(token).catch(() => null) // tokens younger than a day cannot be refreshed yet
        if (fresh) {
          token = fresh.token
          await q("update social_accounts set token_encrypted = $1, token_expires_at = now() + make_interval(secs => $2) where provider = 'instagram'", [encrypt(token), fresh.expiresIn])
        }
      }
      posts = await instagramPosts(token)
    }
    const added = await savePosts(provider, posts)
    await q('update social_accounts set last_sync_at = now(), last_error = null where provider = $1', [provider])
    if (added) contentChanged()
    return added
  } catch (err) {
    await q('update social_accounts set last_sync_at = now(), last_error = $2 where provider = $1', [provider, (err as Error).message.slice(0, 500)])
    throw err
  }
}
export function syncNow(provider: string) {
  const p = running.get(provider) ?? run(provider).finally(() => running.delete(provider))
  running.set(provider, p)
  return p
}
/** Called on a timer and whenever the site asks for content, so it also catches up after Render has been asleep. */
export async function syncIfDue() {
  for (const a of await q('select provider, last_sync_at from social_accounts')) {
    if (a.last_sync_at && Date.now() - new Date(a.last_sync_at).getTime() < EVERY) continue
    syncNow(a.provider).catch((e) => console.warn(`${a.provider} sync failed:`, e.message))
  }
}
export function startSocialTimer() { setInterval(() => syncIfDue().catch(() => {}), EVERY / 6).unref() }
