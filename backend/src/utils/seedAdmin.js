// Creates (or updates the password of) the initial admin account.
// Run with: npm run seed
// Reads ADMIN_USERNAME and ADMIN_PASSWORD from the environment — never commit
// real admin credentials to source control.
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { prisma } from '../config/prisma.js'

async function main() {
  const username = process.env.ADMIN_USERNAME
  const password = process.env.ADMIN_PASSWORD

  if (!username || !password) {
    console.error('Set ADMIN_USERNAME and ADMIN_PASSWORD in the environment before seeding.')
    process.exit(1)
  }
  if (password.length < 12) {
    console.error('ADMIN_PASSWORD should be at least 12 characters.')
    process.exit(1)
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const admin = await prisma.admin.upsert({
    where: { username },
    update: { passwordHash },
    create: { username, passwordHash },
  })
  console.log(`Admin account ready: ${admin.username}`)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
