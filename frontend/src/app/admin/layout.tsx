import type { Metadata } from 'next'
export const metadata: Metadata = { title: { absolute: 'Admin' }, robots: { index: false, follow: false } }
export default function AdminLayout({ children }: { children: React.ReactNode }) { return <div className="min-h-dvh text-[1.0625rem] leading-normal">{children}</div> }
