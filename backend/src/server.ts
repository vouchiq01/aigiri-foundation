import { createApp } from './app.js'
import { seedIfEmpty } from './content/seed.js'
import { upgradeContent } from './content/upgrade.js'
import { closeDb, initDb, tx } from './db.js'
import { env } from './env.js'
import { contentChanged } from './live.js'
import { startSocialTimer } from './social/sync.js'
import { initStorage } from './storage.js'

await initDb()
if (await tx((t) => seedIfEmpty(t))) console.log('starting content added')
if (await tx(upgradeContent)) { console.log('content brought up to date'); contentChanged() }
await initStorage()
startSocialTimer()
const server = createApp().listen(env.port, (err?: Error) => {
  if (err) { console.error(`Could not start on port ${env.port}: ${err.message}`); process.exit(1) }
  console.log(`Aigiri backend ready on port ${env.port} (${env.databaseUrl ? 'Supabase' : 'local database'})`)
})

for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => { server.close(); server.closeAllConnections(); closeDb().finally(() => process.exit(0)) })
