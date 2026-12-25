type Rec = Record<string, any>
export interface Entry { id: string; slug: string }
export interface Photo { image: string; imageAlt: string }
export interface Campaign extends Entry, Photo {
  name: string; headline: string; summary: string; status: 'active' | 'paused' | 'completed' | 'past'
  age: string; condition: string; treatment: string; place: string; goal: number | null; raised: number | null; raisedAsOf: string; onlineDonors: number
  story: string; updates: { date: string; title: string; text: string; image: string }[]; documents: { label: string; file: string }[]
  videos?: { url: string; title: string; cover: string }[]
}
export interface Programme extends Entry, Photo { title: string; summary: string; focus: string; body: string; initiatives: string[]; quote: string; photos: Photo[]; ctaLabel: string; ctaLink: string }
export interface SocialPost { id: string; provider: 'instagram' | 'youtube'; externalId: string; kind: string; caption: string; permalink: string; thumb: string; publishedAt: string }
export interface Donor { name: string; amount: number; message: string; at: string; mission: string; occasion: string; honouree: string; wish?: string }
export interface TopDonor { name: string; amount: number; gifts: number }
export interface Content {
  builtAt: number
  site: Rec; menu: Rec; theme: Rec; home: Rec; about: Rec; pages: Rec; donate: Rec; celebrate: Rec
  campaigns: Campaign[]; programmes: Programme[]
  gallery: (Entry & Photo & { caption: string; category: string; featured: boolean })[]
  videos: (Entry & { title: string; url: string; credit: string; featured: boolean })[]
  reviews: (Entry & { name: string; role: string; text: string; photo: string; link: string })[]
  events: (Entry & Photo & { title: string; date: string; time: string; place: string; summary: string; body: string; ctaLabel: string; ctaLink: string })[]
  news: (Entry & Photo & { title: string; date: string; summary: string; body: string })[]
  press: (Entry & Photo & { title: string; outlet: string; date: string; summary: string; link: string })[]
  team: (Entry & { name: string; role: string; bio: string; photo: string })[]
  partners: (Entry & { name: string; logo: string; link: string })[]
  faqs: (Entry & { question: string; answer: string })[]
  documents: (Entry & { title: string; year: string; file: string })[]
  legal: (Entry & { title: string; body: string })[]
  social: SocialPost[]; donors: Donor[]; topDonors: TopDonor[]; photoSizes: Record<string, [number, number]>; payments: { razorpay: boolean }
}
