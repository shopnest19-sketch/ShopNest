<script setup>
import { state } from '../store/hexanova'
</script>

<template>
  <section class="block" id="winners">
    <div class="container">
      <div class="section-head">
        <span class="section-tag">On the platform</span>
        <h2 class="font-display">People are winning right now</h2>
        <p>A live look at recent ad payouts and withdrawals across Advault.</p>
      </div>

      <div class="winners-wrap">
        <div class="winners-head">
          <span class="live-pill"><span class="dot"></span> Live feed</span>
        </div>
        <div class="marquee-track">
          <div v-for="(w,i) in state.winnersFeed.concat(state.winnersFeed)" :key="i" class="winner-card">
            <div class="winner-avatar">{{ w.initials }}</div>
            <div>
              <div class="winner-name">{{ w.name }}</div>
              <div class="winner-sub">{{ w.type }}</div>
            </div>
            <div class="winner-amt">+GHS {{ w.amount }}</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
