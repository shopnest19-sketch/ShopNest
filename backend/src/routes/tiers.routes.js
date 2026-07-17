import { Router } from 'express'
import { requireAdmin } from '../middleware/auth.js'
import { listTiers, getSettings, adminSaveTier, adminSaveSettings } from '../controllers/tiers.controller.js'

const router = Router()

router.get('/', listTiers)
router.get('/settings', getSettings)
router.put('/admin/:level', requireAdmin, adminSaveTier)
router.put('/admin/settings', requireAdmin, adminSaveSettings)

export default router
