<script setup>
import { state, adminLogin } from '../store/hexanova'
</script>

<template>
  <transition name="fade">
    <div v-if="state.showAdminLogin" class="modal-overlay" @click.self="state.showAdminLogin=false">
      <div class="modal-box">
        <button class="modal-close admin-trigger" @click="state.showAdminLogin=false" style="opacity:0.6;">✕</button>
        <h3 class="font-display">Admin access</h3>
        <div class="sub">Restricted area.</div>
        <div class="field">
          <label>Username</label>
          <input v-model="state.adminForm.username" autocomplete="off" @keyup.enter="adminLogin">
        </div>
        <div class="field">
          <label>Password</label>
          <input v-model="state.adminForm.password" type="password" autocomplete="off" @keyup.enter="adminLogin">
        </div>
        <div v-if="state.adminError" style="color:#f87171; font-size:13px; margin-bottom:10px;">{{ state.adminError }}</div>
        <div class="modal-actions">
          <button class="btn-primary" style="flex:1;" @click="adminLogin">Enter panel</button>
        </div>
      </div>
    </div>
  </transition>
</template>
