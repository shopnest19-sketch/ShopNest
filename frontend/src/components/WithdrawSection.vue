<script setup>
import { reactive, ref, computed } from 'vue'
import { state, fmt, withdraw, openLogin, scrollTo } from '../store/hexanova'

function goPurchase(){
  if(!state.user){ openLogin(); return }
  scrollTo('levels')
}

const method = ref('MOMO') // 'MOMO' | 'BANK' | 'PAYPAL'
const form = reactive({
  momoNumber: '', momoNetwork: 'MTN', accountName: '',
  bankCode: '', bankAccountNo: '', bankAccountName: '',
  paypalEmail: '',
})
const submitting = ref(false)

const canSubmit = computed(() => {
  if(method.value === 'MOMO') return form.momoNumber.trim() && form.accountName.trim()
  if(method.value === 'BANK') return form.bankCode.trim() && form.bankAccountNo.trim() && form.bankAccountName.trim()
  if(method.value === 'PAYPAL') return form.paypalEmail.trim().includes('@')
  return false
})

async function submit(){
  if(!canSubmit.value) return
  submitting.value = true
  try{
    const destination = method.value === 'MOMO'
      ? { method: 'MOMO', momoNumber: form.momoNumber.trim(), momoNetwork: form.momoNetwork, accountName: form.accountName.trim() }
      : method.value === 'BANK'
      ? { method: 'BANK', bankCode: form.bankCode.trim(), bankAccountNo: form.bankAccountNo.trim(), bankAccountName: form.bankAccountName.trim() }
      : { method: 'PAYPAL', paypalEmail: form.paypalEmail.trim() }
    await withdraw(destination)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="block" id="withdraw">
    <div class="container">
      <div class="section-head">
        <span class="section-tag">03 · Cash out</span>
        <h2 class="font-display">Withdraw</h2>
        <p>Available once you own any tier. Sent to mobile money, bank, or PayPal — reviewed and paid out by our team.</p>
      </div>

      <div v-if="!state.user" class="panel" style="text-align:center;">
        <p style="color:var(--text-dim); margin-bottom:16px;">Log in to view your balance and withdraw.</p>
        <button class="btn-primary" @click="openLogin">Login</button>
      </div>

      <div v-else class="withdraw-panel">
        <div class="panel">
          <div class="stat-label">Available balance</div>
          <div class="stat-value accent font-mono" style="font-size:34px; margin:8px 0 20px;">GHS {{ fmt(state.user.balance) }}</div>

          <button v-if="state.user.tier===0" class="btn-primary" style="width:100%;" @click="goPurchase">
            Purchase a tier to unlock
          </button>

          <template v-else-if="state.user.balance>0">
            <div style="display:flex; gap:6px; margin-bottom:14px; background:rgba(255,255,255,0.04); border-radius:10px; padding:4px;">
              <button v-for="m in ['MOMO','BANK','PAYPAL']" :key="m"
                style="flex:1; padding:8px; border-radius:8px; font-size:12.5px; font-weight:600;"
                :style="method===m ? {background:'linear-gradient(135deg, var(--purple), var(--blue-deep))', color:'#fff'} : {color:'var(--text-dim)'}"
                @click="method=m">{{ m === 'MOMO' ? 'Mobile money' : m === 'BANK' ? 'Bank' : 'PayPal' }}</button>
            </div>

            <template v-if="method==='MOMO'">
              <div class="field">
                <label>Network</label>
                <select v-model="form.momoNetwork" style="width:100%; padding:10px 12px; border-radius:8px; background:rgba(255,255,255,0.04); border:1px solid var(--border-soft); color:var(--text);">
                  <option value="MTN">MTN Mobile Money</option>
                  <option value="VODAFONE">Telecel/Vodafone Cash</option>
                  <option value="AIRTELTIGO">AirtelTigo Money</option>
                </select>
              </div>
              <div class="field">
                <label>Mobile money number</label>
                <input v-model="form.momoNumber" placeholder="024 XXX XXXX">
              </div>
              <div class="field">
                <label>Account name</label>
                <input v-model="form.accountName" placeholder="Name on the mobile money account">
              </div>
            </template>

            <template v-else-if="method==='BANK'">
              <div class="field">
                <label>Bank code</label>
                <input v-model="form.bankCode" placeholder="Paystack bank code, e.g. 300302">
              </div>
              <div class="field">
                <label>Account number</label>
                <input v-model="form.bankAccountNo" placeholder="Account number">
              </div>
              <div class="field">
                <label>Account name</label>
                <input v-model="form.bankAccountName" placeholder="Name on the bank account">
              </div>
            </template>

            <template v-else>
              <div class="field">
                <label>PayPal email</label>
                <input v-model="form.paypalEmail" placeholder="you@example.com">
              </div>
            </template>

            <button class="btn-primary" style="width:100%;" :disabled="!canSubmit || submitting" @click="submit">
              {{ submitting ? 'Submitting…' : 'Request withdrawal' }}
            </button>
            <p style="color:var(--text-faint); font-size:12px; margin-top:10px;">
              Withdrawals are reviewed before payout — this usually takes a short while, not instant.
            </p>
          </template>

          <div v-else style="color:var(--text-dim); font-size:13.5px;">Nothing to withdraw yet.</div>
        </div>
        <div class="panel">
          <div class="stat-label" style="margin-bottom:14px;">Withdrawal history</div>
          <div v-if="state.withdrawals.length===0" style="color:var(--text-faint); font-size:13.5px;">No withdrawals yet.</div>
          <div v-for="w in state.withdrawals" :key="w.id" class="history-item">
            <span>{{ new Date(w.createdAt).toLocaleDateString() }} · {{ w.method }}</span>
            <span class="font-mono" :style="{color: w.status==='PAID' ? 'var(--success)' : w.status==='FAILED' || w.status==='REJECTED' ? '#f87171' : 'var(--text-dim)'}">
              GHS {{ fmt(w.amount) }} · {{ w.status }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
