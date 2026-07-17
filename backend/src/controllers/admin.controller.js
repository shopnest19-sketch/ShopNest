import { prisma } from '../config/prisma.js'

function serializeUser(u) {
  const { passwordHash, ...rest } = u
  return { ...rest, balance: Number(rest.balance) }
}

export async function adminListUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' } })
    res.json({ users: users.map(serializeUser) })
  } catch (err) {
    next(err)
  }
}

export async function adminTogglePause(req, res, next) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } })
    if (!user) return res.status(404).json({ error: 'User not found' })
    const updated = await prisma.user.update({ where: { id: user.id }, data: { paused: !user.paused } })
    res.json({ user: serializeUser(updated) })
  } catch (err) {
    next(err)
  }
}

export async function adminForceLogout(req, res, next) {
  try {
    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { forceLogoutAt: BigInt(Date.now()) },
    })
    res.json({ user: serializeUser(updated) })
  } catch (err) {
    next(err)
  }
}

export async function adminDeleteUser(req, res, next) {
  try {
    await prisma.user.delete({ where: { id: req.params.id } })
    res.sendStatus(204)
  } catch (err) {
    next(err)
  }
}

// ---------- Transactions ----------
export async function adminListTransactions(req, res, next) {
  try {
    const transactions = await prisma.transaction.findMany({
      include: { user: { select: { username: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    })
    res.json({ transactions: transactions.map((t) => ({ ...t, amount: Number(t.amount) })) })
  } catch (err) {
    next(err)
  }
}

export async function adminDeleteTransactionHistory(req, res, next) {
  try {
    await prisma.transaction.deleteMany({})
    res.sendStatus(204)
  } catch (err) {
    next(err)
  }
}

export async function adminDeleteWithdrawalHistory(req, res, next) {
  try {
    // Only clears already-settled records; pending/processing withdrawals are
    // left alone so real in-flight payouts can never be silently erased.
    await prisma.withdrawal.deleteMany({ where: { status: { in: ['PAID', 'FAILED', 'REJECTED'] } } })
    res.sendStatus(204)
  } catch (err) {
    next(err)
  }
}

// ---------- Dangerous bulk actions ----------
export async function adminDeleteAllUsers(req, res, next) {
  try {
    await prisma.user.deleteMany({})
    res.sendStatus(204)
  } catch (err) {
    next(err)
  }
}

export async function adminDeleteAllAds(req, res, next) {
  try {
    await prisma.ad.deleteMany({})
    res.sendStatus(204)
  } catch (err) {
    next(err)
  }
}

export async function adminResetAdAnalytics(req, res, next) {
  try {
    await prisma.ad.updateMany({ data: { showCount: 0 } })
    res.sendStatus(204)
  } catch (err) {
    next(err)
  }
}

// Full platform reset. Refuses to run if there are any withdrawals still in
// flight, so a real pending payout can never be wiped out from under a user.
export async function adminDeleteEverything(req, res, next) {
  try {
    const inFlight = await prisma.withdrawal.count({ where: { status: { in: ['PENDING', 'PROCESSING', 'APPROVED'] } } })
    if (inFlight > 0) {
      return res.status(409).json({ error: `${inFlight} withdrawal(s) are still pending/processing — resolve those first.` })
    }
    await prisma.$transaction([
      prisma.transaction.deleteMany({}),
      prisma.withdrawal.deleteMany({}),
      prisma.user.deleteMany({}),
      prisma.ad.deleteMany({}),
    ])
    res.sendStatus(204)
  } catch (err) {
    next(err)
  }
}
