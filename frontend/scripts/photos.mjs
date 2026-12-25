// Prepares every bundled photo in all the sizes the website uses, before the website goes online, so that no visitor waits for it.
// Runs by itself before `dev` and `build`. The files are named after their content: browsers may keep them for good.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { join, parse } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('..', import.meta.url)), from = join(root, 'public/images'), to = join(root, 'public/photos')
const WIDTHS = [96, 160, 256, 384, 640, 828, 1080, 1440, 1920], LOOK = 'webp75-1'
mkdirSync(to, { recursive: true })
const queue = readdirSync(from).sort(), list = {}, keep = new Set()
let made = 0
async function next() {
  for (let f; (f = queue.shift());) {
    const body = readFileSync(join(from, f)), hash = createHash('sha256').update(LOOK).update(body).digest('hex').slice(0, 8)
    const { width } = await sharp(body).metadata(), name = parse(f).name
    const widths = [...WIDTHS.filter((w) => w < width), ...(width <= 1920 ? [width] : [])]
    for (const w of widths) {
      const file = `${name}-${hash}-${w}.webp`; keep.add(file)
      if (existsSync(join(to, file))) continue
      writeFileSync(join(to, file), await sharp(body).resize(w).webp({ quality: 75 }).toBuffer()); made++
    }
    // A few blurred dots of the photo itself stand in its place until it arrives. Not behind see-through pictures.
    const dots = (await sharp(body).stats()).isOpaque ? (await sharp(body).resize(10).webp({ quality: 40 }).toBuffer()).toString('base64') : ''
    list[`/images/${f}`] = [hash, widths, dots]
  }
}
await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, next))
for (const f of readdirSync(to)) if (!keep.has(f)) rmSync(join(to, f))
const lines = Object.keys(list).sort().map((k) => ` ${JSON.stringify(k)}: ${JSON.stringify(list[k])}`)
writeFileSync(join(root, 'src/lib/photos.json'), `{\n${lines.join(',\n')}\n}\n`)
console.log(`Photos ready: ${keep.size} files, ${made} new`)
