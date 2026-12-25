import { siteUrl } from './format'
import { left } from './together'
import type { Content, Donor } from './types'
import { wishFor } from './wish'

export interface GiveData {
  amounts: { value: number; note: string }[]; missions: { slug: string; name: string; missing: number }[]; occasions: { name: string; ask: string; thanks: string }[]
  upiId: string; upiName: string; siteName: string; siteUrl: string; logo: string; taxNote: string; razorpay: boolean
}
export interface GiveStart { amount?: number; for?: string | null; occasion?: string | null }

/** Only what the donation panel needs, taken from the page content. */
export const giveData = (c: Content): GiveData => ({
  amounts: c.donate.amounts.filter((a: any) => a.value), missions: c.campaigns.filter((k) => k.status === 'active').map((k) => ({ slug: k.slug, name: k.name, missing: c.site.togetherOn ? left(k) : 0 })),
  occasions: c.celebrate.occasions.map((o: any) => ({ name: o.name, ask: o.ask, thanks: o.thanks })), upiId: c.donate.upiId, upiName: c.donate.upiName,
  siteName: c.site.name, siteUrl, logo: c.site.logo, taxNote: c.donate.taxNote, razorpay: c.payments.razorpay,
})
/** The latest gifts, each special day with its wish. */
export const gifts = (c: Content): Donor[] => c.donors.map((d) => ({ ...d, wish: wishFor(d, c.celebrate.occasions) }))
export const wallData = (c: Content) => ({ title: c.donate.topTitle, text: c.donate.topText, empty: c.donate.topEmpty, top: c.topDonors, latest: gifts(c) })
