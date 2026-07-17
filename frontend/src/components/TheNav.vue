<script setup>
import { ref } from 'vue'
import { state, openAdminLogin, openLogin, scrollTo, logout } from '../store/hexanova'
import { initialsFor, gradientFor } from '../utils/avatar'

const menuOpen = ref(false)
function toggleMenu(){ menuOpen.value = !menuOpen.value }
function goDashboard(){ menuOpen.value = false; scrollTo('dashboard') }
function doLogout(){ menuOpen.value = false; logout() }
</script>

<template>
  <nav>
    <div class="nav-inner">
      <div class="nav-left">
        <a class="logo" href="#" @click.prevent="openAdminLogin">
          <div class="logo-mark"></div>
          <span class="logo-text font-display">ADVAULT</span>
        </a>
      </div>
      <div class="nav-links">
        <button @click="scrollTo('top')">Home</button>
        <button @click="scrollTo('ads')">Watch Ads</button>
        <button @click="scrollTo('winners')">Winners</button>
        <button @click="scrollTo('withdraw')">Withdraw</button>

        <button v-if="!state.user" class="nav-cta" @click="openLogin">Login</button>
        <div v-else style="position:relative;">
          <button class="user-chip" @click="toggleMenu">
            <span class="user-avatar" :style="{background: 'linear-gradient(135deg,' + gradientFor(state.user.username)[0] + ',' + gradientFor(state.user.username)[1] + ')'}">
              {{ initialsFor(state.user.username) }}
            </span>
            <span class="uname">{{ state.user.username }}</span>
          </button>
          <transition name="fade">
            <div v-if="menuOpen" class="user-menu" @click.self="menuOpen=false">
              <button @click="goDashboard">Dashboard</button>
              <button @click="doLogout" style="color:#f87171;">Log out</button>
            </div>
          </transition>
        </div>
      </div>
    </div>
  </nav>
</template>
