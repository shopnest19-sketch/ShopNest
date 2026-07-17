import 'dotenv/config'

const required = [
  'DATABASE_URL',
  'JWT_SECRET',
  'PAYSTACK_SECRET_KEY',
  'PAYSTACK_PUBLIC_KEY',
]

const missing = required.filter((key) => !process.env[key])
if (missing.length) {
  // Fail loudly at boot rather than silently misbehaving in production.
  console.error(`Missing required environment variables: ${missing.join(', ')}`)
  process.exit(1)
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,

  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // Only needed if the frontend is ever hosted separately from this API.
  frontendOrigin: process.env.FRONTEND_ORIGIN || '',

  paystackSecretKey: process.env.PAYSTACK_SECRET_KEY,
  paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY,

  paypalClientId: process.env.PAYPAL_CLIENT_ID || '',
  paypalClientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
  paypalMode: process.env.PAYPAL_MODE || 'sandbox', // 'sandbox' | 'live'

  // Manual review gate: real payouts never fire automatically until an admin
  // approves the withdrawal in the admin panel. Keep this true in production.
  requireAdminApprovalForPayouts: process.env.REQUIRE_ADMIN_APPROVAL !== 'false',
}
