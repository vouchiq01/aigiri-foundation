'use client'
import { ready } from './Img'
import QRCode from 'qrcode'
import { useMemo } from 'react'

const QUIET = 4 // empty border every scanner expects, in squares
/** Level H still reads with 30% covered; the logo covers about 6%. */
const make = (text: string) => { const { size, data } = QRCode.create(text, { errorCorrectionLevel: 'H' }).modules; return { size, data, full: size + QUIET * 2, logo: Math.round(size * 0.25) } }
const small = (logo: string) => ready(logo)?.near(256) ?? `/_next/image?url=${encodeURIComponent(logo)}&w=256&q=75`

export function Qr({ text, logo, label, className = '' }: { text: string; logo: string; label: string; className?: string }) {
  const { q, path } = useMemo(() => {
    const q = make(text); let path = ''
    for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.data[y * q.size + x]) { let w = 1; while (x + w < q.size && q.data[y * q.size + x + w]) w++; path += `M${x + QUIET} ${y + QUIET}h${w}v1h-${w}z`; x += w }
    return { q, path }
  }, [text])
  const at = (q.full - q.logo) / 2
  return (
    <svg viewBox={`0 0 ${q.full} ${q.full}`} role="img" aria-label={label} className={className} shapeRendering="crispEdges">
      <rect width={q.full} height={q.full} fill="#fff" /><path d={path} fill="#0b231b" />
      {logo && <><rect x={at} y={at} width={q.logo} height={q.logo} rx={q.logo * 0.2} fill="#fff" shapeRendering="auto" /><image href={small(logo)} x={at + 0.4} y={at + 0.4} width={q.logo - 0.8} height={q.logo - 0.8} /></>}
    </svg>
  )
}

/** A picture of the code with the payee and amount, for phones that cannot scan their own screen. */
export async function saveQr(text: string, logo: string, title: string, amount: string, file: string) {
  const q = make(text), W = 1080, H = 1350, px = Math.floor(940 / q.full), side = px * q.full, left = (W - side) / 2, top = 210
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#0b231b'
  for (let i = 0; i < q.data.length; i++) if (q.data[i]) g.fillRect(left + ((i % q.size) + QUIET) * px, top + (Math.floor(i / q.size) + QUIET) * px, px, px)
  if (logo) {
    const img = new Image(); img.src = small(logo)
    if (await img.decode().then(() => true, () => false)) { const s = q.logo * px, a = left + (side - s) / 2, b = top + (side - s) / 2; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(a, b, s, s, s * 0.2); g.fill(); g.drawImage(img, a + 4, b + 4, s - 8, s - 8) }
  }
  const font = getComputedStyle(document.body).fontFamily
  g.fillStyle = '#0b231b'; g.textAlign = 'center'; g.font = `650 58px ${font}`; g.fillText(title, W / 2, 130, W - 80); g.font = `650 84px ${font}`; g.fillText(amount, W / 2, 1255)
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = file; a.click()
}
