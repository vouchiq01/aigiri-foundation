import { XMLParser } from 'fast-xml-parser'
import type { FetchedPost } from './instagram.js'

const get = (url: string) => fetch(url, { headers: { 'Accept-Language': 'en', 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15_000) })

export function youtubeId(url: string): string | null {
  return url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)?.[1] ?? null
}

/** Accepts @name, a channel link or a channel id. Only ever contacts youtube.com. */
export async function resolveChannel(input: string): Promise<{ id: string; handle: string }> {
  const s = input.trim()
  const direct = s.match(/(UC[\w-]{22})/)?.[1]
  if (direct) return { id: direct, handle: direct }
  const handle = s.match(/@([\w.\-\u00B7]+)/)?.[1] ?? (/^[\w.-]+$/.test(s) ? s : '')
  if (!handle) throw new Error('Paste the channel link, for example https://www.youtube.com/@name')
  const r = await get(`https://www.youtube.com/@${encodeURIComponent(handle)}`)
  if (r.status === 404) throw new Error(`YouTube has no channel called @${handle}. Open the channel in your browser and copy its link.`)
  const html = await r.text()
  const id = html.match(/"externalId":"(UC[\w-]{22})"/)?.[1] ?? html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/)?.[1]
  if (!id) throw new Error('YouTube did not answer as expected. Please try again in a few minutes.')
  return { id, handle: '@' + handle }
}

/** The channel's public feed: no API key, no quota, the 15 newest videos including Shorts. */
export async function youtubeVideos(channelId: string): Promise<FetchedPost[]> {
  const r = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`)
  if (!r.ok) throw new Error(`YouTube's video feed answered with error ${r.status}`)
  return parseFeed(await r.text())
}
export function parseFeed(xml: string): FetchedPost[] {
  const feed = new XMLParser({ ignoreAttributes: false, isArray: (n) => n === 'entry' }).parse(xml).feed
  return (feed?.entry ?? []).map((e: any) => ({
    externalId: String(e['yt:videoId']), kind: 'video', caption: String(e.title), permalink: `https://www.youtube.com/watch?v=${e['yt:videoId']}`,
    thumbSource: `https://i.ytimg.com/vi/${e['yt:videoId']}/hqdefault.jpg`, publishedAt: e.published }))
}
