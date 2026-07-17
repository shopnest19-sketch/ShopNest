import { Router } from 'express'
import { requireAuth, requireAdmin } from '../middleware/auth.js'
import {
  requestWithdrawal,
  listMyWithdrawals,
  adminListWithdrawals,
  adminProcessWithdrawal,
  adminRejectWithdrawal,
} from '../controllers/withdrawals.controller.js'

const router = Router()

router.post('/', requireAuth, requestWithdrawal)
router.get('/mine', requireAuth, listMyWithdrawals)

router.get('/admin', requireAdmin, adminListWithdrawals)
router.post('/admin/:id/process', requireAdmin, adminProcessWithdrawal)
router.post('/admin/:id/reject', requireAdmin, adminRejectWithdrawal)

export default router
