import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { signToken } from '../utils/jwt.js'

const signupSchema = z.object({
  username: z.string().trim().min(3).max(32),
  password: z.string().min(6).max(128),
  email: z.string().trim().email(),
  phone: z.string().trim().min(6).max(20),
})

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
})

function publicUser(user) {
  const { passwordHash, ...rest } = user
  return { ...rest, balance: Number(rest.balance) }
}

export async function signup(req, res, next) {
  try {
    const parsed = signupSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: 'Please fill in all fields correctly.' })
    const { username, password, email, phone } = parsed.data

    const existing = await prisma.user.findUnique({ where: { username } })
    if (existing) return res.status(409).json({ error: 'That username is already taken — try logging in instead.' })

    const passwordHash = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: { username, email, phone, passwordHash },
    })

    const token = signToken({ sub: user.id, role: 'user' })
    res.status(201).json({ token, user: publicUser(user) })
  } catch (err) {
    next(err)
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: 'Enter a username and password.' })
    const { username, password } = parsed.data

    const user = await prisma.user.findUnique({ where: { username } })
    if (!user) return res.status(404).json({ error: 'No account found with that username — sign up first.' })
    if (user.paused) return res.status(403).json({ error: 'A server error occurred. Please try again.' })

    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) return res.status(401).json({ error: 'A server error occurred. Please try again.' })

    const token = signToken({ sub: user.id, role: 'user' })
    res.json({ token, user: publicUser(user) })
  } catch (err) {
    next(err)
  }
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) })
}
