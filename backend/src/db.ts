import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { env } from './env.js'

export type Row = Record<string, any>
export type Query = <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>

interface Driver { query: Query; tx<T>(fn: (q: Query) => Promise<T>): Promise<T>; exec(sql: string): Promise<void>; close(): Promise<void> }

async function supabase(): Promise<Driver> {
  const { default: pg } = await import('pg')
  pg.types.setTypeParser(20, Number) // bigint; amounts in paise stay far below 2^53
  const local = /localhost|127\.0\.0\.1/.test(env.databaseUrl)
  const pool = new pg.Pool({ connectionString: env.databaseUrl, max: 8, ssl: local ? undefined : env.databaseCa ? { ca: env.databaseCa } : { rejectUnauthorized: false } })
  pool.on('error', (err) => console.error('database pool error', err.message))
  return {
    query: async (sql, params) => (await pool.query(sql, params as any[])).rows as any,
    exec: async (sql) => { await pool.query(sql) },
    async tx(fn) {
      const c = await pool.connect()
      try {
        await c.query('begin')
        const out = await fn(async (sql, params) => (await c.query(sql, params as any[])).rows as any)
        await c.query('commit')
        return out
      } catch (err) { await c.query('rollback'); throw err } finally { c.release() }
    },
    close: () => pool.end(),
  }
}

/** Real Postgres compiled to run inside Node, so local development needs no database install. */
async function embedded(): Promise<Driver> {
  const { PGlite } = await import('@electric-sql/pglite')
  if (!env.memoryDb) mkdirSync(env.dataDir, { recursive: true })
  const db = env.memoryDb ? new PGlite() : new PGlite(path.join(env.dataDir, 'db'))
  await db.waitReady
  return {
    query: async (sql, params) => (await db.query(sql, params as any[])).rows as any,
    exec: async (sql) => { await db.exec(sql) },
    tx: (fn) => db.transaction((t) => fn(async (sql, params) => (await t.query(sql, params as any[])).rows as any)) as any,
    close: () => db.close(),
  }
}

let driver: Driver
export const q: Query = (sql, params) => driver.query(sql, params)
export const tx = <T>(fn: (q: Query) => Promise<T>) => driver.tx(fn)
export const closeDb = () => driver.close()

export async function initDb() {
  driver = env.databaseUrl ? await supabase() : await embedded()
  await driver.exec('create table if not exists _migrations (name text primary key, run_at timestamptz not null default now()); alter table _migrations enable row level security;')
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations')
  const done = new Set((await q('select name from _migrations')).map((r) => r.name))
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue
    await driver.exec(`begin;\n${readFileSync(path.join(dir, name), 'utf8')}\ninsert into _migrations (name) values ('${name}');\ncommit;`)
    console.log('migration applied:', name)
  }
}
