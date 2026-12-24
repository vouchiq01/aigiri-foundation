import { createHash, timingSafeEqual } from 'node:crypto'
import { revalidateTag } from 'next/cache'

const secret = process.env.REVALIDATE_SECRET || (process.env.NODE_ENV === 'production' && process.env.VERCEL ? '' : 'local-revalidate')
const h = (s: string) => createHash('sha256').update(s).digest()

export async function POST(req: Request) {
  if (!secret || !timingSafeEqual(h(req.headers.get('x-revalidate-secret') ?? ''), h(secret))) return Response.json({ error: 'Not allowed' }, { status: 401 })
  revalidateTag('content', { expire: 0 })
  return Response.json({ ok: true })
}
