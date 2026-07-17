import bcrypt from 'bcryptjs'
import { prisma } from '../config/prisma.js'
import { signToken } from '../utils/jwt.js'

export async function adminLogin(req, res, next) {
  try {
    const { username, password } = req.body || {}
    if (!username || !password) return res.status(400).json({ error: 'Incorrect username or password.' })

    const admin = await prisma.admin.findUnique({ where: { username } })
    if (!admin) return res.status(401).json({ error: 'Incorrect username or password.' })

    const ok = await bcrypt.compare(password, admin.passwordHash)
    if (!ok) return res.status(401).json({ error: 'Incorrect username or password.' })

    const token = signToken({ sub: admin.id, role: 'admin' })
    res.json({ token, admin: { id: admin.id, username: admin.username } })
  } catch (err) {
    next(err)
  }
}
