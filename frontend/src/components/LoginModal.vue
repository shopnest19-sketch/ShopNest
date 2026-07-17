<script setup>
import { ref, computed } from 'vue'
import { state, login, signup } from '../store/hexanova'

const mode = ref('login') // 'login' | 'signup'
const submit = computed(() => mode.value === 'login' ? login : signup)
</script>

<template>
  <transition name="fade">
    <div v-if="state.showLogin" class="modal-overlay" @click.self="state.showLogin=false">
      <div class="modal-box">
        <button class="modal-close admin-trigger" @click="state.showLogin=false" style="opacity:0.6;">✕</button>

        <div style="display:flex; gap:6px; margin-bottom:22px; background:rgba(255,255,255,0.04); border-radius:10px; padding:4px;">
          <button
            style="flex:1; padding:9px; border-radius:8px; font-size:13.5px; font-weight:600;"
            :style="mode==='login' ? {background:'linear-gradient(135deg, var(--purple), var(--blue-deep))', color:'#fff'} : {color:'var(--text-dim)'}"
            @click="mode='login'">Log in</button>
          <button
            style="flex:1; padding:9px; border-radius:8px; font-size:13.5px; font-weight:600;"
            :style="mode==='signup' ? {background:'linear-gradient(135deg, var(--purple), var(--blue-deep))', color:'#fff'} : {color:'var(--text-dim)'}"
            @click="mode='signup'">Sign up</button>
        </div>

        <h3 class="font-display">{{ mode==='login' ? 'Welcome back' : 'Create your account' }}</h3>
        <div class="sub">{{ mode==='login' ? 'Enter your username and password.' : 'New here? Fill in your details to create an account.' }}</div>

        <div class="field">
          <label>Username</label>
          <input v-model="state.loginForm.username" placeholder="e.g. kwame_asante" @keyup.enter="submit">
        </div>
        <div class="field">
          <label>Password</label>
          <input v-model="state.loginForm.password" type="password" placeholder="••••••••" @keyup.enter="submit">
        </div>

        <template v-if="mode==='signup'">
          <div class="field">
            <label>Email</label>
            <input v-model="state.loginForm.email" placeholder="you@example.com" @keyup.enter="submit">
          </div>
          <div class="field">
            <label>Phone number</label>
            <input v-model="state.loginForm.phone" placeholder="024 XXX XXXX" @keyup.enter="submit">
          </div>
        </template>

        <div class="modal-actions">
          <button class="btn-primary" style="flex:1;" @click="submit">
            {{ mode==='login' ? 'Log in' : 'Create account' }}
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>
