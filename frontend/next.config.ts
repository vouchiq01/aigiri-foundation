import type { NextConfig } from 'next'

const api = (process.env.API_URL || 'http://localhost:4100').replace(/\/$/, '')

const live = (process.env.NEXT_PUBLIC_API_URL || api).replace(/\/$/, '')
const dev = process.env.NODE_ENV === 'development'
const photos = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).hostname : '*.supabase.co'

// What public pages may load. Even if bad code got into a page, it could not send data to anyone else.
const csp = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://${photos} https://i.ytimg.com https://*.razorpay.com`, `connect-src 'self' ${live} https://*.razorpay.com${dev ? ' ws:' : ''}`,
  "frame-src https://www.youtube-nocookie.com https://www.instagram.com https://*.razorpay.com", "frame-ancestors 'self'", "form-action 'self' https://*.razorpay.com", "base-uri 'self'", "object-src 'none'",
].join('; ')

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: photos, pathname: '/storage/v1/object/public/**' }, { protocol: 'https', hostname: 'i.ytimg.com' }],
    qualities: [75],
    minimumCacheTTL: 2678400, // a month: every upload gets its own address, so a photo never changes under it
  },
  // The browser only ever talks to this site; API calls are passed on to the backend. Keeps the admin cookie first-party.
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }, { source: '/uploads/:path*', destination: `${api}/uploads/:path*` }],
  // Addresses from the previous website keep working, so Google results and shared links are not lost.
  redirects: async () => Object.entries({
    '/our-programmes': '/programmes', '/gallery': '/media', '/contact-us': '/contact', '/privacy-policies': '/privacy',
    '/fund-raising-campaign': '/missions', '/children': '/missions', '/children/:slug': '/missions/:slug', '/what-we-do': '/programmes', '/healthcare-and-medical-support': '/programmes/healthcare', '/free-health-and-blood-donation-camp': '/programmes/health-and-blood-camps',
    '/elderly-and-vulnerable-people': '/programmes/elder-care', '/education-and-child-development': '/programmes/education', '/environmental-protection': '/programmes/environment',
    '/yoga-and-bhagavad-gita-shibiras': '/programmes/yoga-and-gita', '/animal-welfare': '/programmes/animal-welfare',
  }).map(([source, destination]) => ({ source, destination, permanent: true })),
  headers: async () => [
    // Prepared photos are named after their content (scripts/photos.mjs), so a phone keeps them and does not ask again on every page.
    { source: '/photos/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    { source: '/_next/image', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }] },
    { source: '/:path*', headers: [
    { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }, { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }, { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' }] },
    { source: '/((?!admin).*)', headers: [{ key: 'Content-Security-Policy', value: csp }] }],
}
export default config
