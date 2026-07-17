import { reactive, computed } from 'vue'
import { buildWinnersFeed, randomWinnerEntry } from '../data/names'
import { api, setUserToken, setAdminToken, getUserToken, getAdminToken } from '../utils/api'

export const state = reactive({
  user: null,
  allUsers: [], // admin-only, populated on demand
  transactions: [],
  withdrawals: [],

  showLogin: false,
  loginForm: { username: '', password: '', email: '', phone: '' },

  watchingAd: false,
  adCountdown: 3,
  adReward: 13.50,
  adsEarnedToday: 0,
  currentAdIndex: 0,

  purchaseTier: null,
  processingPayment: false,

  showAdminLogin: false,
  showAdminPanel: false,
  adminForm: { username: '', password: '' },
  adminError: '',
  adminTab: 'Overview',
  newAdForm: { title: '', mediaUrl: '', reward: '', maxShows: '', durationSeconds: '' },

  toastMsg: '',

  confirmDialog: null, // { message, onConfirm } | null

  winnersFeed: [],
  payoutCount: 176,

  tiers: [],
  ads: [],
  settings: { defaultAdsAllowance: 5, adRewardMin: 8, adRewardMax: 16 },
  resetVersion: 0,

  loading: { boot: true },
})

export const adminTabs = ['Overview', 'Users', 'Ads', 'Transactions', 'Ads analytics', 'Withdrawals', 'Controls']

let toastTimer = null

// ---------- Helpers ----------
export function fmt(n) { return (Number(n) || 0).toFixed(2) }

export function toast(msg) {
  state.toastMsg = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { state.toastMsg = '' }, 3200)
}

export function askConfirm(message, onConfirm) {
  state.confirmDialog = { message, onConfirm }
}
export function resolveConfirm(didConfirm) {
  const dialog = state.confirmDialog
  state.confirmDialog = null
  if (didConfirm && dialog && dialog.onConfirm) dialog.onConfirm()
}

export function scrollTo(id) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function apiErrorToast(err, fallback) {
  toast((err && err.message) || fallback || 'A server error occurred. Please try again.')
}

// ---------- Computed ----------
export const adsAllowance = computed(() => {
  if (!state.user || state.user.tier === 0) return state.settings.defaultAdsAllowance
  const t = state.tiers.find(t => t.level === state.user.tier)
  return t ? t.ads : state.settings.defaultAdsAllowance
})

export const adsRemaining = computed(() => {
  if (!state.user) return 0
  return Math.max(0, adsAllowance.value - state.user.adsWatchedToday)
})

export const totalRevenue = computed(() =>
  state.transactions.reduce((s, t) => t.type === 'Tier purchase' ? s + t.amount : s, 0)
)

export const activeAds = computed(() => state.ads.filter(a => a.active))

export const currentAd = computed(() => {
  const list = activeAds.value
  if (!list.length) return null
  return list[state.currentAdIndex % list.length]
})

// ---------- Auth ----------
export function openLogin() { state.showLogin = true }

export function logout() {
  state.user = null
  setUserToken(null)
}

export async function login() {
  const f = state.loginForm
  if (!f.username.trim()) { toast('Enter a username'); return }
  if (!f.password) { toast('Enter a password'); return }
  try {
    const { token, user } = await api.post('/api/auth/login', { username: f.username.trim(), password: f.password })
    setUserToken(token)
    state.user = user
    state.showLogin = false
    state.loginForm = { username: '', password: '', email: '', phone: '' }
    toast('Welcome back, ' + user.username)
    await refreshWithdrawals()
  } catch (err) {
    apiErrorToast(err)
  }
}

export async function signup() {
  const f = state.loginForm
  if (!f.username.trim()) { toast('Enter a username'); return }
  if (!f.password) { toast('Enter a password'); return }
  if (!f.email.trim()) { toast('Enter your email'); return }
  if (!f.phone.trim()) { toast('Enter your phone number'); return }
  try {
    const { token, user } = await api.post('/api/auth/signup', {
      username: f.username.trim(), password: f.password, email: f.email.trim(), phone: f.phone.trim(),
    })
    setUserToken(token)
    state.user = user
    state.showLogin = false
    state.loginForm = { username: '', password: '', email: '', phone: '' }
    toast('Welcome, ' + user.username)
  } catch (err) {
    apiErrorToast(err)
  }
}

async function refreshMe() {
  if (!getUserToken()) return
  try {
    const { user } = await api.get('/api/auth/me')
    state.user = user
  } catch {
    setUserToken(null)
    state.user = null
  }
}

// ---------- Ads ----------
export async function refreshAds() {
  try {
    const { ads } = await api.get('/api/ads')
    state.ads = ads
  } catch (err) { /* non-fatal on boot */ }
}

export async function watchAd() {
  if (state.watchingAd || adsRemaining.value <= 0) return
  if (!activeAds.value.length) { toast('No ads available right now — check back soon.'); return }

  const ad = currentAd.value
  const duration = (ad && ad.durationSeconds) ? Number(ad.durationSeconds) : 15
  state.watchingAd = true
  state.adCountdown = duration
  const iv = setInterval(async () => {
    state.adCountdown--
    if (state.adCountdown <= 0) {
      clearInterval(iv)
      state.watchingAd = false
      try {
        // Reward is computed and applied server-side — the client only reports
        // that the countdown finished, it never sends an amount to credit.
        const { reward, user } = await api.post('/api/ads/watch', { adId: ad ? ad.id : null })
        state.adReward = reward
        state.adsEarnedToday += reward
        state.user = user
        state.currentAdIndex++
        toast('Ad complete — GHS ' + reward.toFixed(2) + ' added.')
        await refreshAds()
      } catch (err) {
        apiErrorToast(err, 'Could not record that ad view — please try again.')
      }
    }
  }, 1000)
}

// ---------- Tiers / purchase ----------
export function openPurchase(t) {
  if (!state.user) { openLogin(); return }
  state.purchaseTier = t
}

export function cancelPurchase() {
  state.processingPayment = false
  state.purchaseTier = null
}

// Called once Paystack's popup reports success. This is only a UX hint — the
// backend independently re-verifies the charge with Paystack before crediting
// anything, so a tampered client response can't forge a purchase.
export async function confirmPurchase(reference) {
  try {
    const { user } = await api.post('/api/payments/verify', { reference })
    state.user = user
    toast('Tier ' + user.tier + ' unlocked!')
  } catch (err) {
    apiErrorToast(err, 'Could not confirm your payment — contact support with your reference.')
  } finally {
    state.processingPayment = false
    state.purchaseTier = null
  }
}

export async function refreshTiers() {
  try {
    const { tiers } = await api.get('/api/tiers')
    state.tiers = tiers
    const { settings } = await api.get('/api/tiers/settings')
    state.settings = settings
  } catch { /* non-fatal on boot */ }
}

// ---------- Withdraw ----------
// destination shape depends on method: see backend withdrawals.controller.js
export async function withdraw(destination) {
  try {
    const { message } = await api.post('/api/withdrawals', destination)
    state.user.balance = 0
    toast(message || 'Withdrawal requested.')
    await refreshWithdrawals()
  } catch (err) {
    apiErrorToast(err)
  }
}

export async function refreshWithdrawals() {
  if (!state.user) return
  try {
    const { withdrawals } = await api.get('/api/withdrawals/mine')
    state.withdrawals = withdrawals
  } catch { /* ignore */ }
}

// ---------- Admin ----------
export function openAdminLogin() { state.showAdminLogin = true; state.adminError = '' }

export async function adminLogin() {
  try {
    const { token } = await api.post('/api/admin/login', state.adminForm, { asAdmin: true })
    setAdminToken(token)
    state.showAdminLogin = false
    state.showAdminPanel = true
    state.adminForm = { username: '', password: '' }
    await Promise.all([adminRefreshAll()])
  } catch (err) {
    state.adminError = (err && err.message) || 'Incorrect username or password.'
  }
}

export function adminLogout() {
  setAdminToken(null)
  state.showAdminPanel = false
}

export async function adminRefreshAll() {
  await Promise.all([
    adminRefreshUsers(), adminRefreshAds(), adminRefreshTransactions(), adminRefreshWithdrawals(),
  ])
}
async function adminRefreshUsers() {
  const { users } = await api.get('/api/admin/users', { asAdmin: true })
  state.allUsers = users
}
async function adminRefreshAds() {
  const { ads } = await api.get('/api/ads/admin', { asAdmin: true })
  state.ads = ads
}
async function adminRefreshTransactions() {
  const { transactions } = await api.get('/api/admin/transactions', { asAdmin: true })
  state.transactions = transactions
}
export const adminWithdrawals = reactive({ list: [] })
async function adminRefreshWithdrawals() {
  const { withdrawals } = await api.get('/api/withdrawals/admin', { asAdmin: true })
  adminWithdrawals.list = withdrawals
}

// ---------- Admin: ad management ----------
export async function addAd() {
  const f = state.newAdForm
  if (!f.title.trim()) { toast('Give the ad a title'); return }
  if (!f.mediaUrl) { toast('Add a video/image link or upload a file'); return }
  try {
    await api.post('/api/ads/admin', f, { asAdmin: true })
    state.newAdForm = { title: '', mediaUrl: '', reward: '', maxShows: '', durationSeconds: '' }
    await adminRefreshAds()
    toast('Ad added')
  } catch (err) { apiErrorToast(err) }
}

export async function toggleAdActive(id) {
  const ad = state.ads.find(a => a.id === id)
  if (!ad) return
  try {
    await api.patch(`/api/ads/admin/${id}`, { active: !ad.active }, { asAdmin: true })
    await adminRefreshAds()
  } catch (err) { apiErrorToast(err) }
}

export async function saveAd(id, draft) {
  try {
    await api.patch(`/api/ads/admin/${id}`, draft, { asAdmin: true })
    await adminRefreshAds()
    toast('Ad saved')
  } catch (err) { apiErrorToast(err) }
}

export async function deleteAd(id) {
  try {
    await api.del(`/api/ads/admin/${id}`, { asAdmin: true })
    await adminRefreshAds()
  } catch (err) { apiErrorToast(err) }
}

// ---------- Admin: withdrawals ----------
// Approving actually sends real money via Paystack (MoMo/bank) or PayPal Payouts.
export async function processWithdrawal(id) {
  try {
    await api.post(`/api/withdrawals/admin/${id}/process`, {}, { asAdmin: true })
    await adminRefreshWithdrawals()
    toast('Withdrawal paid out')
  } catch (err) {
    apiErrorToast(err, 'Payout failed — balance has been refunded to the user.')
    await adminRefreshWithdrawals()
  }
}
export async function rejectWithdrawal(id) {
  try {
    await api.post(`/api/withdrawals/admin/${id}/reject`, {}, { asAdmin: true })
    await adminRefreshWithdrawals()
    toast('Withdrawal rejected — balance restored to user')
  } catch (err) { apiErrorToast(err) }
}

// ---------- Admin moderation ----------
export async function toggleUserPause(id) {
  try {
    await api.post(`/api/admin/users/${id}/toggle-pause`, {}, { asAdmin: true })
    await adminRefreshUsers()
  } catch (err) { apiErrorToast(err) }
}
export async function deleteUser(id) {
  try {
    await api.del(`/api/admin/users/${id}`, { asAdmin: true })
    await adminRefreshUsers()
  } catch (err) { apiErrorToast(err) }
}
export async function forceLogoutUser(id) {
  try {
    await api.post(`/api/admin/users/${id}/force-logout`, {}, { asAdmin: true })
    await adminRefreshUsers()
  } catch (err) { apiErrorToast(err) }
}

export async function saveTier(level, draft) {
  try {
    await api.put(`/api/tiers/admin/${level}`, draft, { asAdmin: true })
    await refreshTiers()
    toast('Tier ' + level + ' saved — live on the site now')
  } catch (err) { apiErrorToast(err) }
}

export async function saveSettings(draft) {
  try {
    await api.put('/api/tiers/admin/settings', draft, { asAdmin: true })
    await refreshTiers()
    toast('Settings saved — live on the site now')
  } catch (err) { apiErrorToast(err) }
}

// ---------- Admin: bulk resets ----------
export async function deleteAllUsers() {
  try { await api.post('/api/admin/reset/users', {}, { asAdmin: true }); await adminRefreshUsers(); toast('All users have been deleted') }
  catch (err) { apiErrorToast(err) }
}
export async function deleteAllAds() {
  try { await api.post('/api/admin/reset/ads', {}, { asAdmin: true }); await adminRefreshAds(); toast('All ads have been deleted') }
  catch (err) { apiErrorToast(err) }
}
export async function deleteTransactionHistory() {
  try { await api.del('/api/admin/transactions', { asAdmin: true }); await adminRefreshTransactions(); toast('Transaction history has been deleted') }
  catch (err) { apiErrorToast(err) }
}
export async function deleteWithdrawalHistory() {
  try { await api.del('/api/admin/withdrawals/history', { asAdmin: true }); await adminRefreshWithdrawals(); toast('Settled withdrawal history has been deleted') }
  catch (err) { apiErrorToast(err) }
}
export async function resetAdAnalytics() {
  try { await api.post('/api/admin/reset/ad-analytics', {}, { asAdmin: true }); await adminRefreshAds(); toast('Ad analytics have been reset') }
  catch (err) { apiErrorToast(err) }
}
export async function deleteEverything() {
  try {
    await api.post('/api/admin/reset/everything', {}, { asAdmin: true })
    await adminRefreshAll()
    toast('Everything has been deleted — platform reset to defaults')
  } catch (err) { apiErrorToast(err, 'Could not reset — check for pending withdrawals first.') }
}

// ---------- Winners feed (cosmetic only — never tied to real balances/payouts) ----------
export function initWinnersFeed() {
  state.winnersFeed = buildWinnersFeed(220)
  setInterval(() => {
    if (state.winnersFeed.length) {
      const idx = Math.floor(Math.random() * state.winnersFeed.length)
      state.winnersFeed[idx] = randomWinnerEntry()
    }
  }, 6000)
}

// ---------- Boot ----------
export async function initStore() {
  initWinnersFeed()
  await Promise.all([refreshMe(), refreshAds(), refreshTiers()])
  if (state.user) await refreshWithdrawals()
  if (getAdminToken()) {
    state.showAdminPanel = true
    adminRefreshAll().catch(() => { setAdminToken(null); state.showAdminPanel = false })
  }
  state.loading.boot = false
}
