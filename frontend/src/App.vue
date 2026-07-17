<script setup>
import { onMounted, watch } from 'vue'
import { state, initStore } from './store/hexanova'

import TheNav from './components/TheNav.vue'
import HeroSection from './components/HeroSection.vue'
import DashboardSection from './components/DashboardSection.vue'
import AdsSection from './components/AdsSection.vue'
import TiersSection from './components/TiersSection.vue'
import WinnersSection from './components/WinnersSection.vue'
import WithdrawSection from './components/WithdrawSection.vue'

import LoginModal from './components/LoginModal.vue'
import PurchaseModal from './components/PurchaseModal.vue'
import AdminLoginModal from './components/AdminLoginModal.vue'
import AdminPanel from './components/AdminPanel.vue'
import ConfirmModal from './components/ConfirmModal.vue'
import ToastNotice from './components/ToastNotice.vue'

onMounted(() => {
  initStore()
})

// Any full-screen overlay (admin panel) or modal locks background scroll —
// otherwise the underlying page can still scroll behind it and the sticky
// site nav bleeds through on top of the overlay.
watch(
  () => state.showAdminPanel || state.showLogin || state.showAdminLogin || !!state.purchaseTier || !!state.confirmDialog,
  (locked) => {
    document.body.style.overflow = locked ? 'hidden' : ''
  }
)
</script>

<template>
  <TheNav />
  <HeroSection />
  <DashboardSection />
  <AdsSection />
  <TiersSection />
  <WinnersSection />
  <WithdrawSection />

  <LoginModal />
  <PurchaseModal />
  <AdminLoginModal />
  <AdminPanel />
  <ConfirmModal />
  <ToastNotice />
</template>
