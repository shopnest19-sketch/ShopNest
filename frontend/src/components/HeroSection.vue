<script setup>
import { state, fmt, openLogin, scrollTo } from '../store/hexanova'
import { initialsFor, gradientFor } from '../utils/avatar'
</script>

<template>
  <div id="top" class="hero">
    <div class="container hero-grid">
      <div>
        <div v-if="state.user" class="user-chip" style="margin-bottom:18px; display:inline-flex;">
          <span class="user-avatar lg" :style="{background: 'linear-gradient(135deg,' + gradientFor(state.user.username)[0] + ',' + gradientFor(state.user.username)[1] + ')'}">
            {{ initialsFor(state.user.username) }}
          </span>
          <span>
            <span class="uname" style="display:block;">Welcome back, {{ state.user.username }}</span>
            <span style="font-size:12px; color:var(--text-faint);">Balance: GHS {{ fmt(state.user.balance) }}</span>
          </span>
        </div>
        <div v-else class="eyebrow"><span class="dot"></span> LIVE · GHANA CEDIS</div>

        <h1 class="font-display">Watch ads,<br>earn <span class="grad">real cedis.</span></h1>
        <p>Advault pays you to watch short ads. Unlock tiers to watch more ads per session and withdraw everything you've earned, straight to mobile money.</p>
        <div class="hero-ctas">
          <button class="btn-primary" @click="state.user ? scrollTo('ads') : openLogin()">Watch Ad Now</button>
          <button class="btn-ghost" @click="scrollTo('levels')">See tier pricing</button>
        </div>
      </div>
      <div class="nova-wrap">
        <div class="nova-core"></div>
        <div class="float-chip chip1">+ GHS {{ state.adReward.toFixed(2) }} per ad</div>
      </div>
    </div>
  </div>
</template>
