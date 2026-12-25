import type { Metadata, Viewport } from 'next'
import { Anek_Kannada, Anek_Latin } from 'next/font/google'
import { getContent } from '@/lib/content'
import { shareImage, siteUrl } from '@/lib/format'
import './globals.css'

const latin = Anek_Latin({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--font-anek', display: 'swap' })
const kannada = Anek_Kannada({ subsets: ['kannada'], variable: '--font-anek-kannada', display: 'swap', preload: false })

export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent()
  return {
    metadataBase: new URL(siteUrl),
    title: { default: site.seoTitle || site.name, template: `%s | ${site.name}` },
    description: site.seoText,
    openGraph: { siteName: site.name, type: 'website', locale: 'en_IN', images: site.shareImage ? [shareImage(site.shareImage)] : [] },
    twitter: { card: 'summary_large_image' },
  }
}
export const viewport: Viewport = { themeColor: '#12382b' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { theme } = await getContent()
  const vars = { '--leaf': theme.leaf, '--marigold': theme.marigold, '--help': theme.help, '--ribbon': theme.ribbon, '--mist': theme.mist } as React.CSSProperties
  return (
    <html lang="en-IN" className={`${latin.variable} ${kannada.variable}`} style={vars}>
      <body>{children}</body>
    </html>
  )
}
