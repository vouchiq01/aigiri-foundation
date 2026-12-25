import { ArrowRight } from 'lucide-react'
import NextImage, { getImageProps } from 'next/image'
import Link from 'next/link'
import Markdown from 'react-markdown'
import { inr } from '@/lib/format'
import type { Campaign } from '@/lib/types'
import { CountUp, Fill } from './Motion'

/** Fills its (relative, sized) parent. Renders nothing when no photo is set, so an empty field never breaks a page. */
export function Pic({ src, alt = '', sizes = '100vw', className = '', eager = false, only }: { src?: string; alt?: string; sizes?: string; className?: string; eager?: boolean; only?: 'phone' | 'wide' }) {
  if (!src) return null
  // A photo from an address we do not host is shown as it is, rather than failing.
  const foreign = /^https?:/.test(src) && !/\.supabase\.co\//.test(src)
  // One of two first photos: the screen it is not meant for gets an empty picture and downloads nothing.
  if (only) {
    const { props } = getImageProps({ src, alt, unoptimized: foreign, fill: true, sizes, loading: 'eager', fetchPriority: 'high', className: `object-cover ${className}` })
    return <picture><source media={only === 'phone' ? '(min-width: 640px)' : '(max-width: 639.98px)'} srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" /><img {...props} alt={alt} /></picture>
  }
  return <NextImage src={src} alt={alt} unoptimized={foreign} fill sizes={sizes} className={`object-cover ${className}`} {...(eager ? { preload: true, fetchPriority: 'high' as const } : {})} />
}
/** Internal links navigate instantly; outside links open safely in a new tab. */
export function To({ href, children, ...rest }: { href: string; children: React.ReactNode } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  if (href.startsWith('/') || href.startsWith('#')) return <Link href={href} {...rest}>{children}</Link>
  return <a href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>{children}</a>
}
export function More({ href, children, className = '' }: { href: string; children: React.ReactNode; className?: string }) {
  if (!href || !children) return null
  return <To href={href} className={`link group inline-flex items-center gap-1.5 ${className}`}>{children}<ArrowRight className="size-[1.05em] transition-transform group-hover:translate-x-1" aria-hidden /></To>
}
export const Rich = ({ children, className = '' }: { children: string; className?: string }) => (
  <div className={`rich ${className}`}><Markdown components={{ a: ({ href, children }) => <To href={href ?? '#'}>{children}</To>, img: () => null }}>{children}</Markdown></div>
)
export const Paras = ({ children, className = '' }: { children?: string; className?: string }) => (
  <>{(children ?? '').split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i} className={className}>{p}</p>)}</>
)
export function Progress({ c, dark = false }: { c: Campaign; dark?: boolean }) {
  if (!c.goal) return null
  const soft = dark ? 'text-white/75' : 'text-soft'
  if (c.raised == null) return <p className={soft}><b className={`h-md block font-[650] ${dark ? 'text-white' : 'text-ink'}`} style={{ fontStretch: '88%' }}>{inr(c.goal)}</b> needed for treatment</p>
  const pct = Math.min(100, (c.raised / c.goal) * 100)
  return (
    <div>
      <p className={soft}><b className={`h-md font-[650] ${dark ? 'text-white' : 'text-ink'}`} style={{ fontStretch: '88%' }}><CountUp text={inr(c.raised)} /></b> raised of {inr(c.goal)}</p>
      <div className={`mt-2 h-2.5 overflow-hidden rounded-full ${dark ? 'bg-white/20' : 'bg-line'}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`${pct < 1 ? 'Less than 1' : Math.round(pct)} percent of the goal raised`}>
        <Fill pct={pct} />
      </div>
    </div>
  )
}
