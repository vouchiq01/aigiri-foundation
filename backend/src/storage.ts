import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import sharp from 'sharp'
import { randomToken } from './crypto.js'
import { q } from './db.js'
import { env } from './env.js'
import { bad } from './http.js'

const BUCKET = 'media'
export const uploadsDir = path.join(env.dataDir, 'uploads')
let sb: SupabaseClient | undefined

export async function initStorage() {
  if (!env.supabaseUrl) { await mkdir(uploadsDir, { recursive: true }); return }
  sb = createClient(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: false } })
  const { data } = await sb.storage.getBucket(BUCKET)
  if (!data) {
    const { error } = await sb.storage.createBucket(BUCKET, { public: true })
    if (error) throw new Error('Could not create the Supabase media bucket: ' + error.message)
  }
}

export async function putFile(folder: string, body: Buffer, ext: string, mime: string) {
  const key = `${folder}/${randomToken(12)}.${ext}`
  if (sb) {
    const { error } = await sb.storage.from(BUCKET).upload(key, body, { contentType: mime, cacheControl: '31536000' })
    if (error) throw new Error('Upload failed: ' + error.message)
    return { key, url: sb.storage.from(BUCKET).getPublicUrl(key).data.publicUrl }
  }
  const file = path.join(uploadsDir, key)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, body)
  return { key, url: `/uploads/${key}` }
}
export async function removeFile(key: string) {
  if (sb) await sb.storage.from(BUCKET).remove([key])
  else await unlink(path.join(uploadsDir, key)).catch(() => {})
}

/** Re-encodes every picture: strips GPS/EXIF, fixes rotation, caps the size, and rejects anything that is not an image. */
export async function toWebp(input: Buffer, max = 2000) {
  try {
    const { format } = await sharp(input, { limitInputPixels: 80_000_000 }).metadata()
    if (!['jpeg', 'png', 'webp', 'gif', 'heif'].includes(format ?? '')) throw new Error('not a photo') // no SVG: it can carry code
    return await sharp(input, { limitInputPixels: 80_000_000 }).rotate().resize(max, max, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true })
  } catch { throw bad('That file could not be read as a photo. Please use JPG, PNG or WebP.') }
}

export async function saveUpload(file: { buffer: Buffer; originalname: string }) {
  if (file.buffer.subarray(0, 5).toString('latin1') === '%PDF-') {
    const { key, url } = await putFile('files', file.buffer, 'pdf', 'application/pdf')
    return (await q('insert into media (url, storage_key, alt, bytes, mime) values ($1,$2,$3,$4,$5) returning *', [url, key, file.originalname.replace(/\.[^.]+$/, ''), file.buffer.length, 'application/pdf']))[0]
  }
  const { data, info } = await toWebp(file.buffer)
  const { key, url } = await putFile('photos', data, 'webp', 'image/webp')
  return (await q('insert into media (url, storage_key, width, height, bytes) values ($1,$2,$3,$4,$5) returning *', [url, key, info.width, info.height, info.size]))[0]
}
