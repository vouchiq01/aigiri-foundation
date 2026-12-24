// Writes the starting content to the website's bundled copy, used only when the backend is asleep during a build.
import { writeFileSync } from 'node:fs'
process.env.MEMORY_DB = '1'
process.env.DATABASE_URL = ''
const { initDb, tx, closeDb } = await import('../src/db.js')
const { seedIfEmpty } = await import('../src/content/seed.js')
const { buildContent } = await import('../src/routes/public.js')
await initDb()
await tx((q) => seedIfEmpty(q))
writeFileSync(new URL('../../frontend/src/lib/fallback.json', import.meta.url), JSON.stringify(await buildContent(), null, 1) + '\n')
await closeDb()
process.exit(0)
