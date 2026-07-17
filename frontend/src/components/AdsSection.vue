<script setup>
import { computed } from 'vue'
import { state, fmt, openLogin, watchAd, adsAllowance, adsRemaining, currentAd } from '../store/hexanova'
import { toEmbedUrl } from '../utils/embed'

const embedUrl = computed(() => currentAd.value ? toEmbedUrl(currentAd.value.mediaUrl) : null)
const isDirectVideo = computed(() => currentAd.value && currentAd.value.mediaType === 'video')
const isImage = computed(() => currentAd.value && currentAd.value.mediaType === 'image')
</script>

<template>
  <section class="block" id="ads">
    <div class="container">
      <div class="section-head">
        <span class="section-tag">01 · Watch</span>
        <h2 class="font-display">Watch ads, earn cedis</h2>
        <p>Default session is {{ state.settings.defaultAdsAllowance }} ads. Each ad pays a random amount between GHS {{ state.settings.adRewardMin.toFixed(2) }} and GHS {{ state.settings.adRewardMax.toFixed(2) }} unless the admin sets a fixed reward.</p>
      </div>

      <div v-if="!state.user" class="ad-slot">
        <p style="color:var(--text-dim); margin-bottom:18px;">Log in to start watching ads.</p>
        <button class="btn-primary" @click="openLogin">Login</button>
      </div>

      <div v-else class="ads-grid">
        <div class="ad-slot">
          <div class="progress-dots">
            <div v-for="i in Math.min(5, adsAllowance)" :key="i" class="pdot"
                 :class="{done: state.user.adsWatchedToday >= i, active: state.user.adsWatchedToday + 1 === i}"></div>
          </div>

          <div class="ad-screen">
            <template v-if="currentAd">
              <iframe v-if="embedUrl" :src="embedUrl" style="position:absolute; inset:0; width:100%; height:100%; border:0;"
                      allow="autoplay; encrypted-media" allowfullscreen></iframe>
              <video v-else-if="isDirectVideo" :src="currentAd.mediaUrl" :key="currentAd.id"
                     style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover;"
                     autoplay muted playsinline loop></video>
              <div v-else-if="isImage" style="position:absolute; inset:0; background-size:cover; background-position:center;" :style="{backgroundImage: 'url(' + currentAd.mediaUrl + ')'}"></div>

              <span v-if="!state.watchingAd" style="position:relative; z-index:1; font-size:13px; color:var(--text-dim); background:rgba(10,7,21,0.55); padding:6px 12px; border-radius:8px;">
                Ready to play
              </span>
              <span v-else style="position:relative; z-index:1; font-family:'JetBrains Mono'; font-size:13px; background:rgba(10,7,21,0.55); padding:6px 12px; border-radius:8px;">
                Playing… {{ state.adCountdown }}s
              </span>
            </template>
            <div v-else style="font-size:13px; color:var(--text-dim);">No ads available right now</div>
            <div class="ad-progress-bar" :style="{width: (state.watchingAd && currentAd) ? ((((currentAd.durationSeconds || 15) - state.adCountdown) / (currentAd.durationSeconds || 15)) * 100)+'%' : '0%'}"></div>
          </div>

          <button class="btn-primary" :disabled="state.watchingAd || adsRemaining<=0 || !currentAd" @click="watchAd">
            {{ !currentAd ? 'No ads available' : (adsRemaining<=0 ? 'No ads left today' : (state.watchingAd ? 'Watching…' : 'Watch Ad Now')) }}
          </button>
          <p style="margin-top:14px; font-size:12.5px; color:var(--text-faint);">{{ adsRemaining }} of {{ adsAllowance }} ads left today · resets at midnight</p>
        </div>

        <div class="ad-list">
          <div class="ad-list-item"><span>Default allowance</span><span class="font-mono">{{ state.settings.defaultAdsAllowance }} ads/session</span></div>
          <div class="ad-list-item"><span>Your tier</span><span class="font-mono">{{ state.user.tier>0 ? 'Tier '+state.user.tier : 'None' }}</span></div>
          <div class="ad-list-item"><span>Your allowance</span><span class="font-mono">{{ adsAllowance }} ads/day</span></div>
          <div class="ad-list-item"><span>Reward range</span><span class="font-mono">GHS {{ state.settings.adRewardMin.toFixed(2) }} – {{ state.settings.adRewardMax.toFixed(2) }}</span></div>
          <div class="ad-list-item"><span>Earned from ads today</span><span class="font-mono">GHS {{ fmt(state.adsEarnedToday) }}</span></div>
        </div>
      </div>
    </div>
  </section>
</template>
