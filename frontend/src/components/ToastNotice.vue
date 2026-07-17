<script setup>
import { state } from '../store/hexanova'
</script>

<template>
  <transition name="fade">
    <div v-if="state.toastMsg" class="toast">{{ state.toastMsg }}</div>
  </transition>
</template>
