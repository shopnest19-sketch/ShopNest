import { Router } from 'express'
import { requireAdmin } from '../middleware/auth.js'
import { adminAuthLimiter } from '../middleware/rateLimit.js'
import { adminLogin } from '../controllers/adminAuth.controller.js'
import {
  adminListUsers,
  adminTogglePause,
  adminForceLogout,
  adminDeleteUser,
  adminListTransactions,
  adminDeleteTransactionHistory,
  adminDeleteWithdrawalHistory,
  adminDeleteAllUsers,
  adminDeleteAllAds,
  adminResetAdAnalytics,
  adminDeleteEverything,
} from '../controllers/admin.controller.js'

const router = Router()

router.post('/login', adminAuthLimiter, adminLogin)

router.get('/users', requireAdmin, adminListUsers)
router.post('/users/:id/toggle-pause', requireAdmin, adminTogglePause)
router.post('/users/:id/force-logout', requireAdmin, adminForceLogout)
router.delete('/users/:id', requireAdmin, adminDeleteUser)

router.get('/transactions', requireAdmin, adminListTransactions)
router.delete('/transactions', requireAdmin, adminDeleteTransactionHistory)
router.delete('/withdrawals/history', requireAdmin, adminDeleteWithdrawalHistory)

router.post('/reset/users', requireAdmin, adminDeleteAllUsers)
router.post('/reset/ads', requireAdmin, adminDeleteAllAds)
router.post('/reset/ad-analytics', requireAdmin, adminResetAdAnalytics)
router.post('/reset/everything', requireAdmin, adminDeleteEverything)

export default router
