import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { type ErrorRequestHandler } from 'express'
import helmet from 'helmet'
import { q } from './db.js'
import { env } from './env.js'
import { gate } from './gate.js'
import { HttpError } from './http.js'
import { adminRoutes } from './routes/admin.js'
import { donationRoutes, razorpayWebhook } from './routes/donations.js'
import { publicRoutes } from './routes/public.js'
import { uploadsDir } from './storage.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', env.trustProxy)
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  // The browser reaches the API through the website's own address; CORS is only for the live-update stream.
  app.use(gate)
  app.use('/api/public', cors({ origin: env.siteUrl }))
  app.use('/api/webhooks/razorpay', razorpayWebhook)
  app.use(express.json({ limit: '500kb' }))
  app.use(cookieParser())

  app.get('/health', async (_req, res) => { await q('select 1'); res.json({ ok: true }) })
  if (!env.supabaseUrl) app.use('/uploads', express.static(uploadsDir, { maxAge: '1y', immutable: true, fallthrough: false }))
  app.use('/api/public', publicRoutes)
  app.use('/api/public/donations', donationRoutes)
  app.use('/api/admin', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next() }, adminRoutes)
  app.use((_req, _res, next) => next(new HttpError(404, 'Not found')))

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (res.headersSent) { res.end(); return }
    if (err instanceof HttpError) { res.status(err.status).json({ error: err.message, fields: err.fields, code: err.code }); return }
    if (err?.code === 'LIMIT_FILE_SIZE') { res.status(413).json({ error: 'That file is too big. The limit is 15 MB.' }); return }
    if (err?.name === 'MulterError') { res.status(400).json({ error: 'Please upload one file at a time' }); return }
    if (err?.status >= 400 && err?.status < 500) { res.status(err.status).json({ error: 'That request could not be read' }); return }
    console.error(err)
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' })
  }
  app.use(onError)
  return app
}
