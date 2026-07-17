<script setup>
import { state, fmt, openLogin, adsAllowance, adsRemaining } from '../store/hexanova'
</script>

<template>
  <section class="block" id="dashboard">
    <div class="container">
      <div class="section-head">
        <h2 class="font-display">Your dashboard</h2>
        <p>Everything about your account and balance lives here.</p>
      </div>

      <div class="dash-grid">
        <div class="panel">
          <div class="panel-glow"></div>
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <div>
              <div style="font-size:13px; color:var(--text-faint);">Signed in as</div>
              <div style="font-size:18px; font-weight:600;">{{ state.user ? state.user.username : 'Guest' }}</div>
            </div>
            <button v-if="!state.user" class="btn-primary" style="padding:9px 16px; font-size:13px;" @click="openLogin">Login</button>
          </div>

          <div class="stat-row">
            <div class="stat-box">
              <div class="stat-label">Ad earnings balance</div>
              <div class="stat-value accent font-mono">GHS {{ fmt(state.user ? state.user.balance : 0) }}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Current tier</div>
              <div class="stat-value">{{ state.user && state.user.tier > 0 ? 'Tier ' + state.user.tier : 'None' }}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Ads left today</div>
              <div class="stat-value">{{ state.user ? adsRemaining : '–' }} <span style="font-size:13px;color:var(--text-faint);">/ {{ state.user ? adsAllowance : '–' }}</span></div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Withdrawable</div>
              <div class="stat-value" :class="state.user && state.user.tier>0 ? 'accent' : ''">{{ state.user && state.user.tier>0 ? 'GHS ' + fmt(state.user.balance) : 'Locked' }}</div>
            </div>
          </div>
        </div>

        <div class="panel" style="display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center;">
          <div class="panel-glow"></div>
          <div class="nova-core" style="width:90px;height:90px; margin-bottom:16px; box-shadow:0 0 40px rgba(139,92,246,0.5);"></div>
          <h4 style="margin:0 0 6px;">{{ state.user && state.user.balance > 0 ? 'GHS ' + fmt(state.user.balance) + ' earned so far' : 'Nothing earned yet' }}</h4>
          <p style="color:var(--text-dim); font-size:14px;">{{ state.user && state.user.tier>0 ? 'Unlocked — withdraw any time.' : 'Buy a tier below to unlock withdrawals.' }}</p>
        </div>
      </div>

      <div class="describe-block">
        <div class="describe-item">
          <h4><span class="num">1</span> Watch ads</h4>
          <p>Watch up to {{ state.settings.defaultAdsAllowance }} short ads per session. Each one pays out a random amount between GHS {{ state.settings.adRewardMin.toFixed(2) }} and GHS {{ state.settings.adRewardMax.toFixed(2) }}.</p>
        </div>
        <div class="describe-item">
          <h4><span class="num">2</span> Unlock a tier</h4>
          <p>Ten tiers, from GHS 65 up to GHS 250. Buying a tier raises your daily ad limit and unlocks withdrawals.</p>
        </div>
        <div class="describe-item">
          <h4><span class="num">3</span> Withdraw</h4>
          <p>Once unlocked, withdraw your full ad earnings plus the tier amount, straight to mobile money via Paystack.</p>
        </div>
      </div>
    </div>
  </section>
</template>
