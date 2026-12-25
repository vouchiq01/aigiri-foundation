import { day, inr } from './format'
import { wishFor } from './wish'

/** The thank-you letter in words: shown in the admin, printed, saved as a PDF and sent on WhatsApp. */
export interface Letter { org: string; address: string; contact: string; logo: string; date: string; dear: string; wish: string; text: string; rows: [string, string][]; note: string }

export function letterFor(d: Record<string, any>, site: Record<string, any>, occasions: { name: string; wish?: string }[]): Letter {
  const rows: [string, string][] = [['Donation number', d.ref], ['Received on', day(d.confirmed_at)], ['Payment reference', d.utr ?? d.razorpay_payment_id ?? '']]
  return {
    org: site.name, address: site.address ?? '', contact: [site.phone, site.email].filter(Boolean).join(', '), logo: site.logo ? `/_next/image?url=${encodeURIComponent(site.logo)}&w=256&q=75` : '',
    date: day(d.confirmed_at), dear: `Dear ${d.donor_name || 'friend'},`, wish: wishFor({ occasion: d.occasion ?? '', honouree: d.honouree ?? '' }, occasions),
    text: `Thank you for your donation of ${inr(d.amount, true)}${d.campaign ? ` towards ${d.campaign}’s treatment` : ''}. We have received it, and we are grateful to have you with us.`,
    rows: rows.filter(([, v]) => v), note: 'This letter confirms the payment. It is not a certificate for tax deduction (Form 10BE), which is issued separately.',
  }
}
export const letterMessage = (l: Letter) => [l.dear, l.wish && `*${l.wish}*`, l.text, l.rows.map(([k, v]) => `${k}: ${v}`).join('\n'), `With gratitude,\n${l.org}`].filter(Boolean).join('\n\n')

const W = 1654, H = 2339, M = 190 // an A4 page at 200 dots per inch
/** Drawn by the browser itself, so Kannada names and the rupee sign come out right, then wrapped as a one-page PDF. */
export async function letterPdf(l: Letter): Promise<Blob> {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!
  canvas.width = W; canvas.height = H
  const css = getComputedStyle(document.documentElement), leaf = css.getPropertyValue('--leaf').trim(), gold = css.getPropertyValue('--marigold').trim(), soft = '#5b675f', ink = '#16211b'
  const family = getComputedStyle(document.body).fontFamily
  const font = (size: number, weight = 400) => { c.font = `${weight} ${size}px ${family}` }
  await Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 40px ${family}`, `₹${l.dear}`))).catch(() => {})
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic'

  /** Writes wrapped text and answers where the next line begins. */
  const write = (text: string, x: number, y: number, size: number, { weight = 400, colour = ink, width = W - M - x, lead = 1.5 } = {}) => {
    font(size, weight); c.fillStyle = colour
    for (const para of text.split('\n')) {
      let line = ''
      for (let word of para.split(/\s+/)) {
        if (line && c.measureText(`${line} ${word}`).width > width) { c.fillText(line, x, y); y += size * lead; line = '' }
        while (c.measureText(word).width > width) { let n = word.length; while (n > 1 && c.measureText(word.slice(0, n)).width > width) n--; c.fillText(word.slice(0, n), x, y); y += size * lead; word = word.slice(n) }
        line = line ? `${line} ${word}` : word
      }
      c.fillText(line, x, y); y += size * lead
    }
    return y
  }

  let x = M, y = 215
  if (l.logo) try { const img = new Image(); img.src = l.logo; await img.decode(); const h = 210, w = (img.naturalWidth / img.naturalHeight) * h; c.drawImage(img, M, 150, w, h); x = M + w + 45 } catch {}
  y = write(l.org, x, y, 58, { weight: 700, colour: leaf, lead: 1.15 }); y = write(l.address, x, y, 32, { colour: soft, lead: 1.4 }); y = write(l.contact, x, y, 32, { colour: soft, lead: 1.4 })
  y = Math.max(y, 400) + 10; c.fillStyle = gold; c.fillRect(M, y, W - 2 * M, 6)
  y = write(l.date, M, y + 110, 38, { colour: soft }) + 30
  y = write(l.dear, M, y, 42) + 20
  if (l.wish) y = write(l.wish, M, y + 15, 56, { weight: 700, colour: leaf, lead: 1.25 }) + 20
  y = write(l.text, M, y, 42, { lead: 1.6 }) + 20
  const rule = () => { c.fillStyle = '#d5ddd8'; c.fillRect(M, y, W - 2 * M, 2) }
  rule(); y += 70
  for (const [k, v] of l.rows) { write(k, M, y, 38, { colour: soft }); y = write(v, M + 430, y, 38, { weight: 600 }) + 8 }
  y -= 15; rule()
  y = write('With gratitude,', M, y + 110, 42); write(l.org, M, y, 46, { weight: 700, colour: leaf })
  write(l.note, M, H - 230, 30, { colour: soft })

  const jpeg = new Uint8Array(await (await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('The letter could not be made'))), 'image/jpeg', 0.92))).arrayBuffer())
  return pdf(jpeg)
}

/** The smallest valid PDF: one A4 page holding one picture. */
function pdf(jpeg: Uint8Array): Blob {
  const parts: BlobPart[] = [], at: number[] = [], enc = new TextEncoder()
  let size = 0
  const put = (s: string | Uint8Array) => { const b = typeof s === 'string' ? enc.encode(s) : s; parts.push(b as BlobPart); size += b.length }
  const obj = (n: number, ...body: (string | Uint8Array)[]) => { at[n] = size; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n') }
  const page = 'q 595.28 0 0 841.89 0 0 cm /I Do Q'
  put('%PDF-1.4\n')
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /I 4 0 R >> >> /Contents 5 0 R >>')
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream')
  obj(5, `<< /Length ${page.length} >>\nstream\n${page}\nendstream`)
  const start = size
  put(`xref\n0 6\n0000000000 65535 f \n${at.slice(1).map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
  return new Blob(parts, { type: 'application/pdf' })
}
