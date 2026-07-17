<script setup>
import { state, resolveConfirm } from '../store/hexanova'
</script>

<template>
  <transition name="fade">
    <div v-if="state.confirmDialog" class="modal-overlay" style="z-index:200;" @click.self="resolveConfirm(false)">
      <div class="modal-box">
        <h3 class="font-display">Are you sure?</h3>
        <div class="sub" style="line-height:1.6;">{{ state.confirmDialog.message }}</div>
        <div class="modal-actions">
          <button class="btn-ghost" style="flex:1;" @click="resolveConfirm(false)">Cancel</button>
          <button class="btn-primary" style="flex:1; background:linear-gradient(135deg, #f87171, #dc2626);" @click="resolveConfirm(true)">Yes, do it</button>
        </div>
      </div>
    </div>
  </transition>
</template>
