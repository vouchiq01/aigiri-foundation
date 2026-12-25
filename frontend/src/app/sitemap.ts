import type { MetadataRoute } from 'next'
import { getContent } from '@/lib/content'
import { siteUrl } from '@/lib/format'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const c = await getContent()
  return ['', '/missions', '/programmes', '/celebrate', '/about', '/media', '/stories', '/get-involved', '/blood-donors', '/ask-for-help', '/donate', '/reviews', '/transparency', '/contact',
    ...c.campaigns.map((x) => `/missions/${x.slug}`), ...c.programmes.map((x) => `/programmes/${x.slug}`), ...[...c.news, ...c.events].map((x) => `/stories/${x.slug}`), ...c.legal.map((x) => `/${x.slug}`)].map((p) => ({ url: siteUrl + p }))
}
