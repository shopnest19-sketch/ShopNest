<script setup>
import { reactive, watch, ref } from 'vue'
import {
  state, fmt, adminTabs, totalRevenue, askConfirm, toast, adminWithdrawals,
  toggleUserPause, deleteUser, forceLogoutUser, saveTier, saveSettings,
  addAd, saveAd, toggleAdActive, deleteAd, processWithdrawal, rejectWithdrawal,
  deleteAllUsers, deleteAllAds, deleteTransactionHistory,
  deleteWithdrawalHistory, resetAdAnalytics, deleteEverything
} from '../store/hexanova'
import { computed } from 'vue'

const adsWatchedTotal = computed(() => state.ads.reduce((s, a) => s + (a.showCount || 0), 0))
const adsPaidOutTotal = computed(() => state.transactions.filter(t => t.type === 'Ad reward').reduce((s, t) => s + t.amount, 0))

const uploading = ref(false)
const MAX_UPLOAD_MB = 20

function readFileAsDataUrl(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

async function handleNewAdFile(e){
  const file = e.target.files[0]
  if(!file) return
  if(file.size > MAX_UPLOAD_MB * 1024 * 1024){
    toast(`That file is too large for browser storage. Keep uploads under ${MAX_UPLOAD_MB}MB, or paste a hosted video link instead.`)
    e.target.value = ''
    return
  }
  uploading.value = true
  try{
    state.newAdForm.mediaUrl = await readFileAsDataUrl(file)
  } finally {
    uploading.value = false
    e.target.value = ''
  }
}

async function handleExistingAdFile(id, e){
  const file = e.target.files[0]
  if(!file) return
  if(file.size > MAX_UPLOAD_MB * 1024 * 1024){
    toast(`That file is too large for browser storage. Keep uploads under ${MAX_UPLOAD_MB}MB, or paste a hosted video link instead.`)
    e.target.value = ''
    return
  }
  const dataUrl = await readFileAsDataUrl(file)
  adDrafts[id].mediaUrl = dataUrl
  e.target.value = ''
}

// Local drafts for ad edits, so changes only commit when "Save" is pressed.
const adDrafts = reactive({})
function ensureAdDraft(ad){
  if(!adDrafts[ad.id]){
    adDrafts[ad.id] = { title: ad.title, mediaUrl: ad.mediaUrl, reward: ad.reward, maxShows: ad.maxShows, durationSeconds: ad.durationSeconds }
  }
  return adDrafts[ad.id]
}
function rebuildAdDrafts(){
  Object.keys(adDrafts).forEach(k => delete adDrafts[k])
  state.ads.forEach(ad => ensureAdDraft(ad))
}
watch(() => state.ads.map(a => a.id), () => {
  state.ads.forEach(ad => ensureAdDraft(ad))
}, { immediate: true })

// Local drafts for tier edits — same Save-button pattern as ads.
const tierDrafts = reactive({})
function ensureTierDraft(t){
  if(!tierDrafts[t.level]){
    tierDrafts[t.level] = { price: t.price, ads: t.ads }
  }
  return tierDrafts[t.level]
}
function rebuildTierDrafts(){
  Object.keys(tierDrafts).forEach(k => delete tierDrafts[k])
  state.tiers.forEach(t => ensureTierDraft(t))
}
watch(() => state.tiers.map(t => t.level), () => {
  state.tiers.forEach(t => ensureTierDraft(t))
}, { immediate: true })

// Local draft for the platform-wide settings block.
const settingsDraft = reactive({ ...state.settings })
function rebuildSettingsDraft(){
  Object.assign(settingsDraft, state.settings)
}
watch(() => state.settings, () => { rebuildSettingsDraft() }, { deep: true, immediate: true })

// Any reset bumps resetVersion — force-clear every local draft cache so
// nothing stale lingers in the input boxes afterward.
watch(() => state.resetVersion, () => {
  rebuildAdDrafts()
  rebuildTierDrafts()
  rebuildSettingsDraft()
})

function handleSaveAd(id){
  saveAd(id, adDrafts[id])
}
function handleSaveTier(level){
  saveTier(level, tierDrafts[level])
}
function handleSaveSettings(){
  saveSettings(settingsDraft)
}

function handleDeleteUsers(){
  askConfirm('This permanently deletes every user account, their balances, transactions, and withdrawal history. Ads, tiers, and settings stay as they are.', deleteAllUsers)
}
function handleDeleteAds(){
  askConfirm('This permanently deletes every uploaded ad. Users, tiers, and settings stay as they are.', deleteAllAds)
}
function handleDeleteTransactions(){
  askConfirm('This permanently deletes the entire transaction history.', deleteTransactionHistory)
}
function handleResetAdAnalytics(){
  askConfirm('This resets ad-watching analytics (total ads watched and total paid out) back to zero.', resetAdAnalytics)
}
function handleDeleteWithdrawals(){
  askConfirm('This permanently deletes the entire withdrawal history.', deleteWithdrawalHistory)
}
function handleDeleteEverything(){
  askConfirm('This permanently deletes EVERYTHING — every user, transaction, withdrawal, ad, tier, and setting — resetting the whole platform to defaults.', deleteEverything)
}
function handleDeleteSingleUser(id, username){
  askConfirm(`This permanently deletes the user "${username}" and their balance.`, () => deleteUser(id))
}
function handleDeleteSingleAd(id){
  askConfirm('This permanently deletes this ad.', () => deleteAd(id))
}
function handleProcessWithdrawal(id){
  askConfirm('This sends real money to the user via Paystack (MoMo/bank) or PayPal Payouts. Continue?', () => processWithdrawal(id))
}
function handleRejectWithdrawal(id){
  askConfirm('This rejects the withdrawal and restores the balance to the user. Continue?', () => rejectWithdrawal(id))
}
</script>

<template>
  <div v-if="state.showAdminPanel" class="admin-overlay">
    <div class="admin-nav">
      <div class="logo"><div class="logo-mark"></div><span class="logo-text font-display">ADVAULT · ADMIN</span></div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end;">
        <button class="btn-ghost" style="padding:8px 14px; font-size:12px; color:#f87171; border-color:#f87171;" @click="handleDeleteEverything">Delete everything</button>
        <button class="btn-ghost" style="padding:8px 14px; font-size:12px;" @click="state.showAdminPanel=false">Exit panel</button>
      </div>
    </div>
    <div class="admin-tabs">
      <button v-for="t in adminTabs" :key="t" class="admin-tab" :class="{active: state.adminTab===t}" @click="state.adminTab=t">{{ t }}</button>
    </div>
    <div class="admin-body">

      <div v-if="state.adminTab==='Overview'">
        <div class="admin-stat-grid">
          <div class="panel"><div class="stat-label">Total users</div><div class="stat-value">{{ state.allUsers.length }}</div></div>
          <div class="panel"><div class="stat-label">Total revenue</div><div class="stat-value accent font-mono">GHS {{ fmt(totalRevenue) }}</div></div>
          <div class="panel"><div class="stat-label">Ads watched</div><div class="stat-value">{{ adsWatchedTotal }}</div></div>
          <div class="panel"><div class="stat-label">Paused accounts</div><div class="stat-value">{{ state.allUsers.filter(u=>u.paused).length }}</div></div>
        </div>
        <p style="color:var(--text-faint); font-size:13px;">Tier prices and platform settings apply immediately once saved. Ad and tier edits apply once you hit Save on that row.</p>
      </div>

      <div v-if="state.adminTab==='Users'">
        <div style="display:flex; justify-content:flex-end; margin-bottom:14px;">
          <button class="btn-ghost" style="padding:7px 14px; font-size:12px; color:#f87171; border-color:#f87171;" @click="handleDeleteUsers">Delete all users</button>
        </div>
        <div class="table-scroll">
        <table>
          <thead><tr><th>Username</th><th>Email</th><th>Balance</th><th>Tier</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            <tr v-for="u in state.allUsers" :key="u.id">
              <td style="color:var(--text);">{{ u.username }}</td><td>{{ u.email }}</td>
              <td class="font-mono">GHS {{ fmt(u.balance) }}</td>
              <td><span class="badge" :class="u.tier>0?'green':'gray'">{{ u.tier>0 ? 'Tier '+u.tier : 'None' }}</span></td>
              <td><span class="badge" :class="u.paused ? 'gray' : 'green'">{{ u.paused ? 'Paused' : 'Active' }}</span></td>
              <td style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn-ghost" style="padding:6px 10px; font-size:12px;" @click="toggleUserPause(u.id)">{{ u.paused ? 'Unpause' : 'Pause' }}</button>
                <button class="btn-ghost" style="padding:6px 10px; font-size:12px;" @click="forceLogoutUser(u.id)">Force logout</button>
                <button class="btn-ghost" style="padding:6px 10px; font-size:12px; color:#f87171;" @click="handleDeleteSingleUser(u.id, u.username)">Delete</button>
              </td>
            </tr>
            <tr v-if="state.allUsers.length===0"><td colspan="6" style="text-align:center; color:var(--text-faint);">No users yet</td></tr>
          </tbody>
        </table>
        </div>
      </div>

      <div v-if="state.adminTab==='Ads'">
        <div class="panel" style="margin-bottom:24px;">
          <div class="stat-label" style="margin-bottom:14px;">Upload a new ad</div>
          <div class="admin-form-grid">
            <div class="field" style="margin:0;">
              <label>Title</label>
              <input v-model="state.newAdForm.title" placeholder="e.g. MTN MoMo promo" @keyup.enter="addAd">
            </div>
            <div class="field" style="margin:0;">
              <label>Video/image link</label>
              <input v-model="state.newAdForm.mediaUrl" placeholder="Paste a link, or upload a file below" @keyup.enter="addAd">
            </div>
            <div class="field" style="margin:0;">
              <label>Or upload a file (video/image, any type)</label>
              <input type="file" accept="video/*,image/*" @change="handleNewAdFile" style="font-size:12.5px;">
            </div>
            <div class="field" style="margin:0;">
              <label>Play duration (seconds)</label>
              <input v-model="state.newAdForm.durationSeconds" type="number" step="1" placeholder="e.g. 15" @keyup.enter="addAd">
            </div>
            <div class="field" style="margin:0;">
              <label>Fixed reward (optional)</label>
              <input v-model="state.newAdForm.reward" type="number" step="0.01" placeholder="e.g. 13.50" @keyup.enter="addAd">
            </div>
            <div class="field" style="margin:0;">
              <label>Max times shown (optional)</label>
              <input v-model="state.newAdForm.maxShows" type="number" step="1" placeholder="e.g. 100" @keyup.enter="addAd">
            </div>
          </div>
          <button class="btn-primary" style="padding:12px 20px; margin-top:14px;" :disabled="uploading" @click="addAd">
            {{ uploading ? 'Uploading…' : 'Add ad' }}
          </button>
        </div>

        <p style="color:var(--text-faint); font-size:12.5px; margin-bottom:12px;">Upload any video or image file directly (up to {{ 20 }}MB), or paste a YouTube/Vimeo/direct link. No limit on how many ads you can add. Edit a row below, then hit Save to apply changes.</p>

        <div style="display:flex; justify-content:flex-end; margin-bottom:10px;">
          <button class="btn-ghost" style="padding:7px 14px; font-size:12px; color:#f87171; border-color:#f87171;" @click="handleDeleteAds">Delete all ads</button>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Title</th><th>Media</th><th>Duration</th><th>Reward</th><th>Shown / Max</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="ad in state.ads" :key="ad.id">
                <td>
                  <input class="font-mono" style="width:130px; padding:6px 8px; border-radius:6px; background:rgba(255,255,255,0.04); border:1px solid var(--border-soft); color:var(--text);"
                         v-model="adDrafts[ad.id].title">
                </td>
                <td style="min-width:200px;">
                  <input class="font-mono" style="width:100%; min-width:170px; padding:6px 8px; border-radius:6px; background:rgba(255,255,255,0.04); border:1px solid var(--border-soft); color:var(--text); margin-bottom:6px;"
                         v-model="adDrafts[ad.id].mediaUrl" placeholder="link">
                  <input type="file" accept="video/*,image/*" style="font-size:11px; width:100%;" @change="handleExistingAdFile(ad.id, $event)">
                </td>
                <td>
                  <input class="font-mono" style="width:70px; padding:6px 8px; border-radius:6px; background:rgba(255,255,255,0.04); border:1px solid var(--border-soft); color:var(--text);"
                         type="number" step="1" v-model="adDrafts[ad.id].durationSeconds" placeholder="15">
                  <span style="font-size:11px; color:var(--text-faint);">sec</span>
                </td>
                <td>
                  <input class="font-mono" style="width:75px; padding:6px 8px; border-radius:6px; background:rgba(255,255,255,0.04); border:1px solid var(--border-soft); color:var(--text);"
                         type="number" step="0.01" v-model="adDrafts[ad.id].reward" placeholder="random">
                </td>
                <td style="white-space:nowrap;">
                  <span class="font-mono">{{ ad.showCount || 0 }} /</span>
                  <input class="font-mono" style="width:60px; padding:6px 8px; border-radius:6px; background:rgba(255,255,255,0.04); border:1px solid var(--border-soft); color:var(--text);"
                         type="number" step="1" v-model="adDrafts[ad.id].maxShows" placeholder="∞">
                </td>
                <td>
                  <span class="badge" :class="ad.active ? 'green' : 'gray'">{{ ad.active ? 'Active' : 'Inactive' }}</span>
                </td>
                <td style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn-primary" style="padding:6px 12px; font-size:12px;" @click="handleSaveAd(ad.id)">Save</button>
                  <button class="btn-ghost" style="padding:6px 10px; font-size:12px;" @click="toggleAdActive(ad.id)">{{ ad.active ? 'Deactivate' : 'Activate' }}</button>
                  <button class="btn-ghost" style="padding:6px 10px; font-size:12px; color:#f87171;" @click="handleDeleteSingleAd(ad.id)">Delete</button>
                </td>
              </tr>
              <tr v-if="state.ads.length===0"><td colspan="7" style="text-align:center; color:var(--text-faint);">No ads uploaded yet</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="state.adminTab==='Transactions'">
        <div style="display:flex; justify-content:flex-end; margin-bottom:14px;">
          <button class="btn-ghost" style="padding:7px 14px; font-size:12px; color:#f87171; border-color:#f87171;" @click="handleDeleteTransactions">Delete transaction history</button>
        </div>
        <div class="table-scroll">
        <table>
          <thead><tr><th>User</th><th>Type</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>
            <tr v-for="(tx,i) in state.transactions" :key="i">
              <td style="color:var(--text);">{{ tx.user }}</td><td>{{ tx.type }}</td>
              <td class="font-mono">GHS {{ fmt(tx.amount) }}</td><td>{{ tx.date }}</td>
              <td><span class="badge green">Completed</span></td>
            </tr>
            <tr v-if="state.transactions.length===0"><td colspan="5" style="text-align:center; color:var(--text-faint);">No transactions yet</td></tr>
          </tbody>
        </table>
        </div>
      </div>

      <div v-if="state.adminTab==='Ads analytics'">
        <div style="display:flex; justify-content:flex-end; margin-bottom:14px;">
          <button class="btn-ghost" style="padding:7px 14px; font-size:12px; color:#f87171; border-color:#f87171;" @click="handleResetAdAnalytics">Reset ad analytics</button>
        </div>
        <div class="admin-stat-grid">
          <div class="panel"><div class="stat-label">Ads watched (all users)</div><div class="stat-value">{{ adsWatchedTotal }}</div></div>
          <div class="panel"><div class="stat-label">Revenue paid from ads</div><div class="stat-value accent font-mono">GHS {{ fmt(adsPaidOutTotal) }}</div></div>
          <div class="panel"><div class="stat-label">Active ads</div><div class="stat-value">{{ state.ads.filter(a=>a.active).length }} / {{ state.ads.length }}</div></div>
        </div>
      </div>

      <div v-if="state.adminTab==='Withdrawals'">
        <div style="display:flex; justify-content:flex-end; margin-bottom:14px;">
          <button class="btn-ghost" style="padding:7px 14px; font-size:12px; color:#f87171; border-color:#f87171;" @click="handleDeleteWithdrawals">Clear settled history</button>
        </div>
        <div class="table-scroll">
        <table>
          <thead><tr><th>User</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            <tr v-for="w in adminWithdrawals.list" :key="w.id">
              <td style="color:var(--text);">{{ w.user ? w.user.username : '—' }}</td>
              <td class="font-mono">GHS {{ fmt(w.amount) }}</td>
              <td>{{ w.method }}</td>
              <td>{{ new Date(w.createdAt).toLocaleString() }}</td>
              <td>
                <span class="badge" :class="{
                  green: w.status==='PAID', gray: w.status==='REJECTED',
                  yellow: w.status==='PENDING' || w.status==='PROCESSING', red: w.status==='FAILED'
                }">{{ w.status }}</span>
              </td>
              <td style="display:flex; gap:8px; flex-wrap:wrap;">
                <template v-if="w.status==='PENDING'">
                  <button class="btn-primary" style="padding:6px 12px; font-size:12px;" @click="handleProcessWithdrawal(w.id)">Pay out</button>
                  <button class="btn-ghost" style="padding:6px 10px; font-size:12px; color:#f87171;" @click="handleRejectWithdrawal(w.id)">Reject</button>
                </template>
                <span v-else style="color:var(--text-faint); font-size:12px;">{{ w.providerRef || w.failureReason || '—' }}</span>
              </td>
            </tr>
            <tr v-if="adminWithdrawals.list.length===0"><td colspan="6" style="text-align:center; color:var(--text-faint);">No withdrawals yet</td></tr>
          </tbody>
        </table>
        </div>
      </div>

      <div v-if="state.adminTab==='Controls'">
        <p style="color:var(--text-dim); font-size:13.5px; margin-bottom:20px;">Edit tier prices and daily ad limits, then hit Save on that row. Changes reflect across the site immediately once saved.</p>
        <div class="table-scroll" style="margin-bottom:30px;">
          <table>
            <thead><tr><th>Tier</th><th>Price (GHS)</th><th>Ads / day</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="t in state.tiers" :key="t.level">
                <td style="color:var(--text);">Tier {{ t.level }}</td>
                <td>
                  <input class="font-mono" style="width:110px; padding:8px 10px; border-radius:8px; background:rgba(255,255,255,0.04); border:1px solid var(--border-soft); color:var(--text);"
                         type="number" step="0.01" v-model="tierDrafts[t.level].price">
                </td>
                <td>
                  <input class="font-mono" style="width:90px; padding:8px 10px; border-radius:8px; background:rgba(255,255,255,0.04); border:1px solid var(--border-soft); color:var(--text);"
                         type="number" step="1" v-model="tierDrafts[t.level].ads">
                </td>
                <td>
                  <button class="btn-primary" style="padding:6px 14px; font-size:12px;" @click="handleSaveTier(t.level)">Save</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="stat-label" style="margin-bottom:14px;">Platform-wide settings</div>
        <div class="admin-form-grid" style="max-width:640px;">
          <div class="field" style="margin:0;">
            <label>Default ads/day (no tier)</label>
            <input class="font-mono" type="number" step="1" v-model="settingsDraft.defaultAdsAllowance">
          </div>
          <div class="field" style="margin:0;">
            <label>Ad reward min (GHS)</label>
            <input class="font-mono" type="number" step="0.01" v-model="settingsDraft.adRewardMin">
          </div>
          <div class="field" style="margin:0;">
            <label>Ad reward max (GHS)</label>
            <input class="font-mono" type="number" step="0.01" v-model="settingsDraft.adRewardMax">
          </div>
        </div>
        <button class="btn-primary" style="margin-top:16px; padding:10px 22px;" @click="handleSaveSettings">Save settings</button>
      </div>

    </div>
  </div>
</template>
