import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { verifyPurchase, paystackWebhook, publicConfig } from '../controllers/payments.controller.js'

const router = Router()

router.get('/config', publicConfig)
router.post('/verify', requireAuth, verifyPurchase)
// NOTE: the webhook route itself is mounted separately in server.js with raw
// body parsing, since Paystack's signature check needs the untouched payload.

export default router
export { paystackWebhook }
