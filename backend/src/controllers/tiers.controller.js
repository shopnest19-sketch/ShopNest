import { prisma } from '../config/prisma.js'

export async function listTiers(req, res, next) {
  try {
    const tiers = await prisma.tier.findMany({ orderBy: { level: 'asc' } })
    res.json({ tiers: tiers.map((t) => ({ ...t, price: Number(t.price) })) })
  } catch (err) {
    next(err)
  }
}

export async function getSettings(req, res, next) {
  try {
    const settings = await prisma.settings.findUnique({ where: { id: 1 } })
    res.json({
      settings: settings
        ? { ...settings, adRewardMin: Number(settings.adRewardMin), adRewardMax: Number(settings.adRewardMax) }
        : { defaultAdsAllowance: 5, adRewardMin: 8, adRewardMax: 16 },
    })
  } catch (err) {
    next(err)
  }
}

// ---------- Admin ----------
export async function adminSaveTier(req, res, next) {
  try {
    const level = Number(req.params.level)
    const price = Number(req.body.price)
    const ads = Number(req.body.ads)
    if (Number.isNaN(price) || Number.isNaN(ads)) {
      return res.status(400).json({ error: 'Enter valid numbers for price and ads' })
    }
    const tier = await prisma.tier.upsert({
      where: { level },
      update: { price, ads },
      create: { level, price, ads },
    })
    res.json({ tier: { ...tier, price: Number(tier.price) } })
  } catch (err) {
    next(err)
  }
}

export async function adminSaveSettings(req, res, next) {
  try {
    const defaultAdsAllowance = Number(req.body.defaultAdsAllowance)
    const adRewardMin = Number(req.body.adRewardMin)
    const adRewardMax = Number(req.body.adRewardMax)
    if ([defaultAdsAllowance, adRewardMin, adRewardMax].some(Number.isNaN)) {
      return res.status(400).json({ error: 'Enter valid numbers for all settings' })
    }
    if (adRewardMin > adRewardMax) return res.status(400).json({ error: "Min reward can't be higher than max reward" })

    const settings = await prisma.settings.upsert({
      where: { id: 1 },
      update: { defaultAdsAllowance, adRewardMin, adRewardMax },
      create: { id: 1, defaultAdsAllowance, adRewardMin, adRewardMax },
    })
    res.json({ settings: { ...settings, adRewardMin: Number(settings.adRewardMin), adRewardMax: Number(settings.adRewardMax) } })
  } catch (err) {
    next(err)
  }
}
