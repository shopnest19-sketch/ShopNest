import { prisma } from '../config/prisma.js'

function detectMediaType(url = '') {
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) return 'video'
  if (/youtube\.com|youtu\.be/i.test(url)) return 'youtube'
  return 'image'
}

function serialize(ad) {
  return { ...ad, reward: ad.reward != null ? Number(ad.reward) : null }
}

export async function listActiveAds(req, res, next) {
  try {
    const ads = await prisma.ad.findMany({ where: { active: true }, orderBy: { createdAt: 'asc' } })
    const eligible = ads.filter((a) => a.maxShows == null || a.showCount < a.maxShows)
    res.json({ ads: eligible.map(serialize) })
  } catch (err) {
    next(err)
  }
}

// Called once a user has watched an ad to completion (countdown finished
// client-side). Reward is computed and applied server-side so it can't be forged.
export async function watchAd(req, res, next) {
  try {
    const { adId } = req.body || {}
    const user = req.user

    const today = new Date().toDateString()
    let adsWatchedToday = user.adsWatchedToday
    if (user.lastAdDate !== today) adsWatchedToday = 0

    const settings = (await prisma.settings.findUnique({ where: { id: 1 } })) || {
      defaultAdsAllowance: 5,
      adRewardMin: 8,
      adRewardMax: 16,
    }
    const tier = user.tier > 0 ? await prisma.tier.findUnique({ where: { level: user.tier } }) : null
    const allowance = tier ? tier.ads : settings.defaultAdsAllowance
    if (adsWatchedToday >= allowance) return res.status(400).json({ error: 'No ads remaining today.' })

    const ad = adId ? await prisma.ad.findUnique({ where: { id: adId } }) : null
    const reward =
      ad && ad.reward != null
        ? Number(ad.reward)
        : Math.round((Number(settings.adRewardMin) + Math.random() * (Number(settings.adRewardMax) - Number(settings.adRewardMin))) * 100) / 100

    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          balance: { increment: reward },
          adsWatchedToday: adsWatchedToday + 1,
          lastAdDate: today,
        },
      }),
      prisma.transaction.create({ data: { userId: user.id, type: 'Ad reward', amount: reward } }),
      ...(ad ? [prisma.ad.update({ where: { id: ad.id }, data: { showCount: { increment: 1 } } })] : []),
    ])

    res.json({ reward, user: { ...updatedUser, passwordHash: undefined, balance: Number(updatedUser.balance) } })
  } catch (err) {
    next(err)
  }
}

// ---------- Admin ----------
export async function adminListAds(req, res, next) {
  try {
    const ads = await prisma.ad.findMany({ orderBy: { createdAt: 'asc' } })
    res.json({ ads: ads.map(serialize) })
  } catch (err) {
    next(err)
  }
}

export async function adminCreateAd(req, res, next) {
  try {
    const { title, mediaUrl, reward, maxShows, durationSeconds } = req.body || {}
    if (!title || !mediaUrl) return res.status(400).json({ error: 'Give the ad a title and media link.' })
    const ad = await prisma.ad.create({
      data: {
        title,
        mediaUrl,
        mediaType: detectMediaType(mediaUrl),
        reward: reward === '' || reward == null ? null : Number(reward),
        maxShows: maxShows === '' || maxShows == null ? null : Number(maxShows),
        durationSeconds: durationSeconds ? Number(durationSeconds) : 15,
      },
    })
    res.status(201).json({ ad: serialize(ad) })
  } catch (err) {
    next(err)
  }
}

export async function adminUpdateAd(req, res, next) {
  try {
    const { id } = req.params
    const { title, mediaUrl, reward, maxShows, durationSeconds, active } = req.body || {}
    const ad = await prisma.ad.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(mediaUrl !== undefined ? { mediaUrl, mediaType: detectMediaType(mediaUrl) } : {}),
        ...(reward !== undefined ? { reward: reward === '' || reward == null ? null : Number(reward) } : {}),
        ...(maxShows !== undefined ? { maxShows: maxShows === '' || maxShows == null ? null : Number(maxShows) } : {}),
        ...(durationSeconds !== undefined ? { durationSeconds: Number(durationSeconds) } : {}),
        ...(active !== undefined ? { active } : {}),
      },
    })
    res.json({ ad: serialize(ad) })
  } catch (err) {
    next(err)
  }
}

export async function adminDeleteAd(req, res, next) {
  try {
    await prisma.ad.delete({ where: { id: req.params.id } })
    res.sendStatus(204)
  } catch (err) {
    next(err)
  }
}
