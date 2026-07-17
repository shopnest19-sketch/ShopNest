// Paystack Inline (Popup) checkout integration.
// The public key is fetched from the backend rather than hardcoded, so the
// same build works against test or live keys purely based on backend config.
import { api } from './api'

let publicKeyPromise = null
function getPublicKey() {
  if (!publicKeyPromise) publicKeyPromise = api.get('/api/payments/config').then((d) => d.paystackPublicKey)
  return publicKeyPromise
}

let scriptPromise = null
export function loadPaystack() {
  if (window.PaystackPop) return Promise.resolve()
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://js.paystack.co/v1/inline.js'
    script.onload = resolve
    script.onerror = reject
    document.head.appendChild(script)
  })
  return scriptPromise
}

// Opens the Paystack popup. amountGHS is in whole cedis (converted to pesewas here).
// `metadata` (userId, tierLevel) rides along on the charge so the backend can
// verify the exact tier being purchased once the reference comes back.
export async function payWithPaystack({ email, amountGHS, reference, metadata, onClose }) {
  const key = await getPublicKey()
  return new Promise((resolve, reject) => {
    try {
      const handler = window.PaystackPop.setup({
        key,
        email,
        amount: Math.round(amountGHS * 100), // pesewas
        currency: 'GHS',
        ref: reference,
        metadata,
        callback: (response) => resolve(response),
        onClose: () => {
          if (onClose) onClose()
          reject(new Error('closed'))
        },
      })
      handler.openIframe()
    } catch (err) {
      reject(err)
    }
  })
}
