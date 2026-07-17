import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { env } from './config/env.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import { generalLimiter } from './middleware/rateLimit.js'

import authRoutes from './routes/auth.routes.js'
import adsRoutes from './routes/ads.routes.js'
import tiersRoutes from './routes/tiers.routes.js'
import withdrawalsRoutes from './routes/withdrawals.routes.js'
import paymentsRoutes, { paystackWebhook } from './routes/payments.routes.js'
import adminRoutes from './routes/admin.routes.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// backend/src -> backend -> repo root -> frontend/dist
const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist')
const hasFrontendBuild = fs.existsSync(path.join(frontendDist, 'index.html'))

export const app = express()

app.use(
  helmet({
    // The frontend embeds YouTube/Vimeo iframes and loads its own inline
    // Vite-built script tags; the default CSP would block both. This was
    // previously served by a separate process with no CSP at all, so
    // disabling it here keeps behavior unchanged now that this app serves
    // the frontend too.
    contentSecurityPolicy: false,
  })
)
// Same-origin requests (frontend served by this same app) don't need CORS
// at all. FRONTEND_ORIGIN is now optional and only matters if you choose to
// host the frontend somewhere else and point it at this API.
if (env.frontendOrigin) {
  app.use(
    cors({
      origin: env.frontendOrigin,
      credentials: true,
    })
  )
}
app.use(cookieParser())
app.use(generalLimiter)

// The Paystack webhook needs the raw request body to verify the signature,
// so it's mounted BEFORE the JSON body parser and given its own raw parser.
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), (req, res, next) => {
  req.rawBody = req.body
  try {
    req.body = JSON.parse(req.body.toString('utf8'))
  } catch {
    return res.status(400).json({ error: 'Invalid payload' })
  }
  next()
}, paystackWebhook)

app.use(express.json({ limit: '2mb' }))

app.get('/health', (req, res) => res.json({ ok: true }))

app.use('/api/auth', authRoutes)
app.use('/api/ads', adsRoutes)
app.use('/api/tiers', tiersRoutes)
app.use('/api/withdrawals', withdrawalsRoutes)
app.use('/api/payments', paymentsRoutes)
app.use('/api/admin', adminRoutes)

// Serve the built frontend (frontend/dist) from this same service/port.
// Running backend and frontend as one Railway service means no separate
// origin, no CORS to configure, and no VITE_API_URL to point anywhere.
if (hasFrontendBuild) {
  app.use(express.static(frontendDist))
  app.get(/^(?!\/api\/).*/, (req, res, next) => {
    if (req.method !== 'GET') return next()
    res.sendFile(path.join(frontendDist, 'index.html'))
  })
}

app.use(notFound)
app.use(errorHandler)
