import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { processPayout } from '../services/payout.service.js'

const requestSchema = z.discriminatedUnion('method', [
  z.object({
    method: z.literal('MOMO'),
    momoNumber: z.string().trim().min(6),
    momoNetwork: z.enum(['MTN', 'VODAFONE', 'AIRTELTIGO']),
    accountName: z.string().trim().min(2),
  }),
  z.object({
    method: z.literal('BANK'),
    bankCode: z.string().trim().min(2),
    bankAccountNo: z.string().trim().min(4),
    bankAccountName: z.string().trim().min(2),
  }),
  z.object({
    method: z.literal('PAYPAL'),
    paypalEmail: z.string().trim().email(),
  }),
])

// User requests a withdrawal of their full balance. This only creates a
// PENDING record — no money moves until an admin approves it below.
export async function requestWithdrawal(req, res, next) {
  try {
    const user = req.user
    if (user.tier === 0) return res.status(400).json({ error: 'Purchase a tier to unlock withdrawals.' })
    const amount = Number(user.balance)
    if (amount <= 0) return res.status(400).json({ error: 'Nothing to withdraw.' })

    const parsed = requestSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: 'Enter valid payout details.' })
    const destination = parsed.data

    const [withdrawal] = await prisma.$transaction([
      prisma.withdrawal.create({
        data: {
          userId: user.id,
          amount,
          method: destination.method,
          destination,
        },
      }),
      prisma.user.update({ where: { id: user.id }, data: { balance: 0 } }),
      prisma.transaction.create({
        data: { userId: user.id, type: 'Withdrawal', amount },
      }),
    ])

    res.status(201).json({
      withdrawal: { ...withdrawal, amount: Number(withdrawal.amount) },
      message: 'Withdrawal requested — it will be reviewed and paid out shortly.',
    })
  } catch (err) {
    next(err)
  }
}

export async function listMyWithdrawals(req, res, next) {
  try {
    const withdrawals = await prisma.withdrawal.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    })
    res.json({ withdrawals: withdrawals.map((w) => ({ ...w, amount: Number(w.amount) })) })
  } catch (err) {
    next(err)
  }
}

// ---------- Admin ----------
export async function adminListWithdrawals(req, res, next) {
  try {
    const withdrawals = await prisma.withdrawal.findMany({
      include: { user: { select: { username: true } } },
      orderBy: { createdAt: 'desc' },
    })
    res.json({ withdrawals: withdrawals.map((w) => ({ ...w, amount: Number(w.amount) })) })
  } catch (err) {
    next(err)
  }
}

// Approves a pending withdrawal and actually sends the money via the right
// provider (Paystack transfer for MoMo/bank, PayPal Payouts for PayPal).
export async function adminProcessWithdrawal(req, res, next) {
  try {
    const { id } = req.params
    const withdrawal = await prisma.withdrawal.findUnique({ where: { id } })
    if (!withdrawal) return res.status(404).json({ error: 'Withdrawal not found' })
    if (withdrawal.status !== 'PENDING') {
      return res.status(400).json({ error: `Withdrawal is already ${withdrawal.status.toLowerCase()}.` })
    }

    await prisma.withdrawal.update({ where: { id }, data: { status: 'PROCESSING' } })

    try {
      const { providerRef } = await processPayout(withdrawal)
      const updated = await prisma.withdrawal.update({
        where: { id },
        data: { status: 'PAID', providerRef, processedAt: new Date() },
      })
      res.json({ withdrawal: { ...updated, amount: Number(updated.amount) } })
    } catch (payoutErr) {
      const updated = await prisma.withdrawal.update({
        where: { id },
        data: { status: 'FAILED', failureReason: payoutErr.message },
      })
      res.status(502).json({
        error: 'Payout failed — the user has been refunded to their balance.',
        withdrawal: { ...updated, amount: Number(updated.amount) },
      })
      // Refund so the user isn't stuck having "withdrawn" money that never arrived.
      await prisma.user.update({
        where: { id: withdrawal.userId },
        data: { balance: { increment: withdrawal.amount } },
      })
    }
  } catch (err) {
    next(err)
  }
}

export async function adminRejectWithdrawal(req, res, next) {
  try {
    const { id } = req.params
    const withdrawal = await prisma.withdrawal.findUnique({ where: { id } })
    if (!withdrawal) return res.status(404).json({ error: 'Withdrawal not found' })
    if (withdrawal.status !== 'PENDING') {
      return res.status(400).json({ error: `Withdrawal is already ${withdrawal.status.toLowerCase()}.` })
    }

    const [updated] = await prisma.$transaction([
      prisma.withdrawal.update({ where: { id }, data: { status: 'REJECTED' } }),
      prisma.user.update({ where: { id: withdrawal.userId }, data: { balance: { increment: withdrawal.amount } } }),
    ])
    res.json({ withdrawal: { ...updated, amount: Number(updated.amount) } })
  } catch (err) {
    next(err)
  }
}
