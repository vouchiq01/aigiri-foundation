import { youtubeId } from './format'

export interface Video { provider: 'youtube' | 'instagram'; id: string; tall: boolean; href: string; embed: string; thumb: string }

/** Turns a pasted YouTube or Instagram link into something that plays on the page. Only the code in the link is used, never the link itself. */
export function video(url = ''): Video | null {
  const yt = youtubeId(url)
  if (yt) {
    const tall = /\/shorts\//.test(url)
    return { provider: 'youtube', id: yt, tall, href: tall ? `https://www.youtube.com/shorts/${yt}` : `https://www.youtube.com/watch?v=${yt}`, embed: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1`, thumb: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` }
  }
  const ig = url.match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]{5,40})/)
  if (!ig) return null
  const kind = ig[1] === 'p' ? 'p' : ig[1] === 'tv' ? 'tv' : 'reel', href = `https://www.instagram.com/${kind}/${ig[2]}/`
  return { provider: 'instagram', id: ig[2], tall: true, href, embed: href + 'embed/', thumb: '' }
}
