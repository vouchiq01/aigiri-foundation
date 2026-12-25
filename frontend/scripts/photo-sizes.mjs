// Writes the size of every bundled photo, so pages can show each one whole. Run after adding photos to public/images.
import { readdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
const dir = new URL('../public/images/', import.meta.url), out = {}
for (const f of readdirSync(dir).sort()) { const m = await sharp(new URL(f, dir).pathname.replace(/^\/(\w:)/, '$1')).metadata(); out[`/images/${f}`] = [m.width, m.height] }
writeFileSync(new URL('../src/lib/photo-sizes.json', import.meta.url), JSON.stringify(out, null, 1) + '\n')
