// Seeds the ten default tiers + default settings row if they don't exist yet.
// Run with: npm run seed:defaults
// Prices/ads are all editable afterwards from the admin panel.
import 'dotenv/config'
import { prisma } from '../config/prisma.js'

const PRICES = [65, 85, 105, 125, 145, 165, 190, 215, 232, 250]
const ADS = [10, 13, 16, 19, 22, 26, 30, 34, 37, 40]

async function main() {
  for (let i = 0; i < 10; i++) {
    await prisma.tier.upsert({
      where: { level: i + 1 },
      update: {},
      create: { level: i + 1, price: PRICES[i], ads: ADS[i] },
    })
  }
  await prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, defaultAdsAllowance: 5, adRewardMin: 8, adRewardMax: 16 },
  })
  console.log('Default tiers and settings seeded.')
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
