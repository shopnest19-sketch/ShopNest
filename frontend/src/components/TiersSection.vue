<script setup>
import { state, openPurchase } from '../store/hexanova'
</script>

<template>
  <section class="block" id="levels">
    <div class="container">
      <div class="section-head">
        <span class="section-tag">02 · Unlock</span>
        <h2 class="font-display">Tier pricing</h2>
        <p>Buy a tier to unlock withdrawals and raise your daily ad limit. Nine tiers, GHS 71.50 up to GHS 329.60.</p>
      </div>

      <div class="tier-grid">
        <div v-for="t in state.tiers" :key="t.level" class="tier-card" :class="{owned: state.user && state.user.tier===t.level}">
          <div class="tier-hexnum">{{ t.level }}</div>
          <div class="tier-price font-mono">GHS {{ t.price.toFixed(2) }}</div>
          <div class="tier-sub">{{ t.ads }} ads/day unlocked</div>
          <button v-if="state.user && state.user.tier===t.level" class="tier-buy owned-tag">Active tier</button>
          <button v-else class="tier-buy" @click="openPurchase(t)">Purchase</button>
        </div>
      </div>
    </div>
  </section>
</template>
