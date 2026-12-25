'use client' // In a server part, the first photo of every page linked to would be downloaded along with this page.
import NextImage from 'next/image'
import list from '@/lib/photos.json'

const READY = list as unknown as Record<string, [hash: string, widths: number[], dots: string]>

/** The prepared sizes of a bundled photo (see scripts/photos.mjs). Null for one uploaded in the admin. */
export function ready(src: string) {
  const p = READY[src]
  if (!p) return null
  const at = (w: number) => `/photos/${src.slice(8).replace(/\.\w+$/, '')}-${p[0]}-${w}.webp`
  return { near: (w: number) => at(p[1].find((x) => x >= w) ?? p[1].at(-1)!), srcSet: p[1].map((w) => `${at(w)} ${w}w`).join(', '), dots: p[2] }
}

type P = { src: string; alt: string; className?: string; sizes?: string; width?: number; height?: number; fill?: boolean; eager?: boolean; plain?: boolean }
/** Every photo on the website. Bundled ones come straight from their prepared files, the others are resized when asked for. `plain`: nothing stands in while it loads. */
export function Img({ src, alt, className, sizes, width, height, fill, eager = false, plain = false }: P) {
  const p = ready(src)
  // A photo from an address we do not host is shown as it is, rather than failing.
  if (!p) return <NextImage src={src} alt={alt} className={className} sizes={sizes} width={width} height={height} fill={fill} unoptimized={/^https?:/.test(src) && !/\.supabase\.co\/|\/\/i\.ytimg\.com\//.test(src)} {...(eager ? { preload: true, fetchPriority: 'high' as const } : {})} />
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} width={width} height={height} decoding="async" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} className={className}
      sizes={sizes ?? (width ? `${width}px` : '100vw')} srcSet={p.srcSet} src={p.near(1080)}
      style={{ color: 'transparent', ...(fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%' } : {}), ...(p.dots && !plain ? { background: `url(data:image/webp;base64,${p.dots}) center / cover` } : {}) }} />
  )
}
