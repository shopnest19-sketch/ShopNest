import { prisma } from '../config/prisma.js'
import { verifyTransaction, verifyWebhookSignature } from '../services/paystack.service.js'
import { env } from '../config/env.js'

// Credits a verified, not-yet-processed Paystack transaction to the buyer's
// account. Safe to call more than once for the same reference — idempotent.
async function creditVerifiedPurchase(paystackData) {
  const { reference, amount, status, metadata } = paystackData
  if (status !== 'success') return { credited: false, reason: 'not successful' }

  const already = await prisma.processedWebhookEvent.findUnique({ where: { id: reference } })
  if (already) return { credited: false, reason: 'already processed' }

  const userId = metadata?.userId
  const tierLevel = Number(metadata?.tierLevel)
  if (!userId || !tierLevel) return { credited: false, reason: 'missing metadata' }

  const tier = await prisma.tier.findUnique({ where: { level: tierLevel } })
  if (!tier) return { credited: false, reason: 'unknown tier' }

  // Amount from Paystack is in pesewas (GHS minor unit). Confirm it matches
  // the tier price so a tampered client-side amount can never under-charge.
  const expectedPesewas = Math.round(Number(tier.price) * 100)
  if (amount !== expectedPesewas) return { credited: false, reason: 'amount mismatch' }

  await prisma.$transaction([
    prisma.processedWebhookEvent.create({ data: { id: reference } }),
    prisma.user.update({
      where: { id: userId },
      data: { tier: tierLevel, balance: { increment: Number(tier.price) } },
    }),
    prisma.transaction.create({
      data: { userId, type: 'Tier purchase', amount: Number(tier.price), reference },
    }),
  ])

  return { credited: true }
}

// Called by the frontend right after the Paystack popup closes. Verifies the
// charge server-side before trusting it — the client's own claim is never enough.
export async function verifyPurchase(req, res, next) {
  try {
    const { reference } = req.body || {}
    if (!reference) return res.status(400).json({ error: 'Missing reference' })

    const data = await verifyTransaction(reference)
    const result = await creditVerifiedPurchase(data)

    if (!result.credited && result.reason !== 'already processed') {
      return res.status(400).json({ error: 'Payment could not be verified.' })
    }
    const user = await prisma.user.findUnique({ where: { id: req.user.id } })
    res.json({ user: { ...user, passwordHash: undefined, balance: Number(user.balance) } })
  } catch (err) {
    next(err)
  }
}

// Paystack webhook — the authoritative confirmation path, independent of
// whether the user's browser stayed open. Must receive the raw body for
// signature verification (see server.js route wiring).
export async function paystackWebhook(req, res, next) {
  try {
    const signature = req.headers['x-paystack-signature']
    if (!verifyWebhookSignature(req.rawBody, signature)) {
      return res.status(401).json({ error: 'Invalid signature' })
    }

    const event = req.body
    if (event.event === 'charge.success') {
      await creditVerifiedPurchase(event.data)
    }
    res.sendStatus(200)
  } catch (err) {
    next(err)
  }
}

export function publicConfig(req, res) {
  res.json({ paystackPublicKey: env.paystackPublicKey })
}
