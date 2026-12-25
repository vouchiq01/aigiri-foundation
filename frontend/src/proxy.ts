import { createHmac, randomBytes } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'

const api = (process.env.API_URL || 'http://localhost:4100').replace(/\/$/, '')
const secret = process.env.REVALIDATE_SECRET || (process.env.VERCEL ? '' : 'local-revalidate')
const proof = secret ? createHmac('sha256', secret).update('aigiri-proxy').digest('hex') : ''
const dev = process.env.NODE_ENV === 'development'

export function proxy(req: NextRequest) {
  const headers = new Headers(req.headers)
  const { pathname, search } = req.nextUrl

  if (pathname.startsWith('/api/')) {
    // Pass the call to the backend, signed, with the visitor's real address. Vercel sets x-real-ip itself, so it cannot be faked.
    headers.set('x-aigiri-proxy', proof)
    headers.set('x-aigiri-ip', req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '')
    return NextResponse.rewrite(new URL(pathname + search, api), { request: { headers } })
  }

  // The admin runs only scripts carrying this page view's one-time number, so injected code cannot run there.
  const nonce = randomBytes(16).toString('base64')
  const csp = [`default-src 'self'`, `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob: https:`, `connect-src 'self'${dev ? ' ws:' : ''}`,
    `frame-src 'self'`, `frame-ancestors 'none'`, `form-action 'self'`, `base-uri 'none'`, `object-src 'none'`].join('; ')
  headers.set('Content-Security-Policy', csp)
  const res = NextResponse.next({ request: { headers } })
  res.headers.set('Content-Security-Policy', csp)
  return res
}
// Photo uploads skip this (a proxy may only hold small requests) and go through the rewrite in next.config.ts.
export const config = { matcher: ['/admin/:path*', '/api/((?!revalidate$|admin/media$).*)'] }
