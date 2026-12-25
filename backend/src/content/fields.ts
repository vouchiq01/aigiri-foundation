import { z } from 'zod'

/**
 * One list of fields drives three things: validation here, the edit form in the admin,
 * and the shape the website reads. Add a field once and it shows up everywhere.
 */
export type FieldType =
  | 'text' | 'textarea' | 'richtext' | 'link' | 'email' | 'number' | 'boolean'
  | 'select' | 'date' | 'color' | 'image' | 'file' | 'lines' | 'list'

export interface Field {
  key: string
  label: string
  type: FieldType
  help?: string
  required?: boolean
  options?: { value: string; label: string }[]
  fields?: Field[]          // for 'list'
  itemLabel?: string        // for 'list'
  video?: true              // for 'link': must be a YouTube or Instagram video
  group?: string            // heading in the edit form
  default?: unknown
}

// Links and images are rendered as href/src, so only safe schemes are accepted (never javascript:).
const LINK = /^(https?:\/\/|mailto:|tel:|\/(?![/\\])|#)/i
const ASSET = /^(https?:\/\/|\/(?![/\\]))/i
// The website can only play a link that carries the code of one post. Keep in step with frontend/src/lib/video.ts.
const VIDEO = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))[\w-]{11}|instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/[\w-]{5,40}/
const MAX: Partial<Record<FieldType, number>> = { text: 300, textarea: 3000, richtext: 40_000, link: 1000, image: 1000, file: 1000, email: 200 }

function schemaFor(f: Field): z.ZodType {
  const str = z.string({ error: 'Please enter text' }).trim().max(MAX[f.type] ?? 300, 'This is too long')
  let s: z.ZodType
  switch (f.type) {
    case 'number': s = z.preprocess((v) => (v === '' || v === undefined ? null : v), z.coerce.number({ error: 'Please enter a number' }).min(0, 'Must be 0 or more').max(1e12).nullable()); break
    case 'boolean': s = z.boolean().default(Boolean(f.default)); break
    case 'select': s = z.enum((f.options ?? []).map((o) => o.value) as [string, ...string[]], { error: 'Please choose an option' }); break
    case 'date': s = str.regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Please choose a date'); break
    case 'color': s = str.regex(/^#[0-9a-f]{6}$/i, 'Please choose a colour'); break
    case 'email': s = z.union([z.literal(''), z.email('That does not look like an email address')]); break
    case 'link': s = str.refine((v) => !v || LINK.test(v), 'Start with https:// or / (for a page on this site)')
      if (f.video) s = s.refine((v) => !v || VIDEO.test(String(v)), 'Paste the link of one Instagram reel or post, or one YouTube video')
      break
    case 'image': case 'file': s = str.refine((v) => !v || ASSET.test(v), 'Please choose a file'); break
    case 'lines': s = z.array(z.string().trim().max(500)).max(60).transform((a) => a.filter(Boolean)); break
    case 'list': s = z.array(objectFor(f.fields ?? [])).max(100); break
    default: s = str
  }
  if (f.required && ['text', 'textarea', 'richtext', 'link', 'image', 'file', 'email', 'date'].includes(f.type)) {
    s = s.refine((v) => String(v ?? '').length > 0, `${f.label} is needed`)
  }
  const empty = emptyValue(f)
  return z.preprocess((v) => (v === undefined || (v === null && f.type !== 'number') ? empty : v), s)
}

export function emptyValue(f: Field): unknown {
  if (f.default !== undefined) return f.default
  if (f.type === 'number') return null
  if (f.type === 'boolean') return false
  if (f.type === 'lines' || f.type === 'list') return []
  if (f.type === 'select') return f.options?.[0]?.value
  return ''
}

export const objectFor = (fields: Field[]) => z.object(Object.fromEntries(fields.map((f) => [f.key, schemaFor(f)])))
export const emptyFor = (fields: Field[]) => Object.fromEntries(fields.map((f) => [f.key, emptyValue(f)]))

export function validate(fields: Field[], input: unknown): { ok: true; data: Record<string, any> } | { ok: false; errors: Record<string, string> } {
  const r = objectFor(fields).safeParse(input ?? {})
  if (r.success) return { ok: true, data: r.data as Record<string, any> }
  const errors: Record<string, string> = {}
  for (const i of r.error.issues) errors[i.path.join('.')] ??= i.message
  return { ok: false, errors }
}
