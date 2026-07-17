<script setup>
import { ref } from 'vue'
import { state, confirmPurchase, cancelPurchase, toast } from '../store/hexanova'
import { loadPaystack, payWithPaystack } from '../utils/paystack'

const emailInput = ref('')
const launching = ref(false)

function close(){
  cancelPurchase()
}

async function pay(){
  if(!state.user) return
  const email = (state.user.email && state.user.email !== '—') ? state.user.email : emailInput.value.trim()
  if(!email || !email.includes('@')){
    toast('Enter a valid email to continue with Paystack')
    return
  }

  launching.value = true
  state.processingPayment = true
  try{
    await loadPaystack()
    const reference = 'ADV-' + Date.now() + '-' + Math.floor(Math.random() * 100000)
    const response = await payWithPaystack({
      email,
      amountGHS: state.purchaseTier.price,
      reference,
      metadata: { userId: state.user.id, tierLevel: state.purchaseTier.level },
    })
    confirmPurchase(response.reference || reference)
  } catch(err){
    // User closed the popup, or the script failed to load — either way, don't charge/credit anything.
    state.processingPayment = false
    if(err && err.message !== 'closed'){
      toast('Could not start Paystack checkout. Please try again.')
    }
  } finally {
    launching.value = false
  }
}
</script>

<template>
  <transition name="fade">
    <div v-if="state.purchaseTier" class="modal-overlay" @click.self="close">
      <div class="modal-box">
        <button class="modal-close admin-trigger" @click="close" style="opacity:0.6;">✕</button>
        <h3 class="font-display">Confirm purchase</h3>
        <div class="sub">Tier {{ state.purchaseTier.level }} · GHS {{ state.purchaseTier.price.toFixed(2) }} via Paystack</div>

        <div class="field" v-if="!state.user || !state.user.email || state.user.email === '—'">
          <label>Email (for your Paystack receipt)</label>
          <input v-model="emailInput" placeholder="you@example.com">
        </div>

        <p style="color:var(--text-faint); font-size:12.5px; margin-bottom:6px;">
          You'll be taken to Paystack's secure checkout to complete this payment with card or mobile money.
        </p>

        <div class="modal-actions">
          <button class="btn-ghost" style="flex:1;" @click="close" :disabled="launching">Cancel</button>
          <button class="btn-primary" style="flex:1;" @click="pay" :disabled="state.processingPayment">
            {{ state.processingPayment ? 'Opening Paystack…' : 'Pay GHS ' + state.purchaseTier.price.toFixed(2) }}
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>
