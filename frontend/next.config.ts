import type { NextConfig } from 'next'

const api = (process.env.API_URL || 'http://localhost:4100').replace(/\/$/, '')

const config: NextConfig = {
  devIndicators: false,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' }, { protocol: 'https', hostname: 'i.ytimg.com' }],
    qualities: [75],
  },
  // The browser only ever talks to this site; API calls are passed on to the backend. Keeps the admin cookie first-party.
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }, { source: '/uploads/:path*', destination: `${api}/uploads/:path*` }],
  // Addresses from the previous website keep working, so Google results and shared links are not lost.
  redirects: async () => Object.entries({
    '/our-programmes': '/programmes', '/gallery': '/media', '/contact-us': '/contact', '/privacy-policies': '/privacy',
    '/fund-raising-campaign': '/children', '/healthcare-and-medical-support': '/programmes/healthcare', '/free-health-and-blood-donation-camp': '/programmes/health-and-blood-camps',
    '/elderly-and-vulnerable-people': '/programmes/elder-care', '/education-and-child-development': '/programmes/education', '/environmental-protection': '/programmes/environment',
    '/yoga-and-bhagavad-gita-shibiras': '/programmes/yoga-and-gita', '/animal-welfare': '/programmes/animal-welfare',
  }).map(([source, destination]) => ({ source, destination, permanent: true })),
  headers: async () => [{ source: '/:path*', headers: [
    { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }] }],
}
export default config
