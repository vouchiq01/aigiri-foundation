import type { FeedItem } from '@/components/site/Feed'
import { youtubeId } from './format'
import type { Content } from './types'

/** Synced posts and hand-picked videos in one list, without showing the same video twice. */
export function feedItems(c: Content, homeOnly = false): FeedItem[] {
  const synced: FeedItem[] = c.social.map((p) => ({ id: p.id, provider: p.provider, videoId: p.provider === 'youtube' ? p.externalId : undefined, title: p.caption, href: p.permalink, thumb: p.thumb, at: p.publishedAt, isVideo: p.kind === 'video' }))
  const seen = new Set(synced.map((s) => s.videoId))
  const picked: FeedItem[] = c.videos.filter((v) => !homeOnly || v.featured).flatMap((v) => {
    const id = youtubeId(v.url)
    return !id || seen.has(id) ? [] : [{ id: v.id, provider: 'youtube' as const, videoId: id, title: v.title, credit: v.credit, href: v.url, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, isVideo: true }]
  })
  return [...synced, ...picked]
}
