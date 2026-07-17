import { verifyToken } from '../utils/jwt.js'
import { prisma } from '../config/prisma.js'

function extractToken(req) {
  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) return header.slice(7)
  if (req.cookies && req.cookies.token) return req.cookies.token
  return null
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req)
    if (!token) return res.status(401).json({ error: 'Not authenticated' })

    const payload = verifyToken(token)
    if (payload.role !== 'user') return res.status(401).json({ error: 'Not authenticated' })

    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (!user) return res.status(401).json({ error: 'Not authenticated' })
    if (user.paused) return res.status(403).json({ error: 'A server error occurred. Please try again.' })

    // If an admin force-logged this user out after the token was issued, reject it.
    if (user.forceLogoutAt && payload.iat * 1000 < Number(user.forceLogoutAt)) {
      return res.status(401).json({ error: 'A server error occurred. Please try again.' })
    }

    req.user = user
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Not authenticated' })
  }
}

export async function requireAdmin(req, res, next) {
  try {
    const token = extractToken(req)
    if (!token) return res.status(401).json({ error: 'Not authenticated' })

    const payload = verifyToken(token)
    if (payload.role !== 'admin') return res.status(401).json({ error: 'Not authenticated' })

    const admin = await prisma.admin.findUnique({ where: { id: payload.sub } })
    if (!admin) return res.status(401).json({ error: 'Not authenticated' })

    req.admin = admin
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Not authenticated' })
  }
}
