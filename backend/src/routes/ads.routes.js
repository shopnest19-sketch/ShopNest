import { Router } from 'express'
import { requireAuth, requireAdmin } from '../middleware/auth.js'
import {
  listActiveAds,
  watchAd,
  adminListAds,
  adminCreateAd,
  adminUpdateAd,
  adminDeleteAd,
} from '../controllers/ads.controller.js'

const router = Router()

router.get('/', listActiveAds)
router.post('/watch', requireAuth, watchAd)

router.get('/admin', requireAdmin, adminListAds)
router.post('/admin', requireAdmin, adminCreateAd)
router.patch('/admin/:id', requireAdmin, adminUpdateAd)
router.delete('/admin/:id', requireAdmin, adminDeleteAd)

export default router
