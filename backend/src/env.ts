import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

try { process.loadEnvFile() } catch { /* no .env file: use the real environment */ }

const e = process.env
const isProd = e.NODE_ENV === 'production'
const dataDir = path.resolve(e.DATA_DIR || '.data')

/** Production must set the secret; locally one is generated once and kept in .data (git-ignored). */
function appSecret(): string {
  if (e.APP_SECRET && e.APP_SECRET.length >= 32) return e.APP_SECRET
  if (isProd) throw new Error('APP_SECRET must be set to at least 32 characters in production')
  mkdirSync(dataDir, { recursive: true })
  const file = path.join(dataDir, 'dev-secret')
  if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString('hex'))
  return readFileSync(file, 'utf8')
}

if (isProd && !e.DATABASE_URL) throw new Error('DATABASE_URL (Supabase) must be set in production')
if (isProd && !(e.REVALIDATE_SECRET && e.REVALIDATE_SECRET.length >= 32)) throw new Error('REVALIDATE_SECRET must be set to at least 32 characters in production')
if (isProd && !e.DATABASE_CA) throw new Error('DATABASE_CA must be set in production: Supabase > Project Settings > Database > SSL > Download certificate. Without it the database connection could be impersonated')
if (isProd && !(e.SUPABASE_URL && e.SUPABASE_SERVICE_ROLE_KEY)) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in production, or uploaded photos are lost on every deploy')
}

export const env = {
  isProd,
  strict: isProd || e.STRICT === '1', // live-site rules: requests only through the website, two-step sign-in required
  port: Number(e.PORT || 4100),
  dataDir,
  secret: appSecret(),
  databaseUrl: e.DATABASE_URL || '',
  memoryDb: e.MEMORY_DB === '1', // tests only
  databaseCa: (e.DATABASE_CA || '').replace(/\\n/g, '\n'), // Supabase's CA certificate, for verified TLS
  supabaseUrl: e.SUPABASE_URL || '',
  supabaseKey: e.SUPABASE_SERVICE_ROLE_KEY || '',
  siteUrl: (e.SITE_URL || 'http://localhost:3100').replace(/\/$/, ''),
  revalidateSecret: e.REVALIDATE_SECRET || (isProd ? '' : 'local-revalidate'),
  setupKey: e.ADMIN_SETUP_KEY || '',
  trustProxy: Number(e.TRUST_PROXY || (isProd ? 2 : 0)),
  razorpayKeyId: e.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: e.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: e.RAZORPAY_WEBHOOK_SECRET || '',
  instagramAppId: e.INSTAGRAM_APP_ID || '',
  instagramAppSecret: e.INSTAGRAM_APP_SECRET || '',
  resendKey: e.RESEND_API_KEY || '',
  notifyFrom: e.NOTIFY_FROM || '',
  notifyTo: e.NOTIFY_TO || '',
}
