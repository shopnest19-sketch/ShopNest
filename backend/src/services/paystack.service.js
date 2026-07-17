import fetch from 'node-fetch'
import crypto from 'crypto'
import { env } from '../config/env.js'

const BASE = 'https://api.paystack.co'

function authHeaders() {
  return {
    Authorization: `Bearer ${env.paystackSecretKey}`,
    'Content-Type': 'application/json',
  }
}

async function paystackFetch(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { ...authHeaders(), ...(options.headers || {}) },
  })
  const data = await res.json()
  if (!res.ok || data.status === false) {
    const message = data && data.message ? data.message : `Paystack request failed (${res.status})`
    const err = new Error(message)
    err.status = 502
    throw err
  }
  return data
}

// Verifies a transaction reference server-side. This is the source of truth —
// the frontend's Paystack popup callback is only a UX hint, never trusted directly.
export async function verifyTransaction(reference) {
  const data = await paystackFetch(`/transaction/verify/${encodeURIComponent(reference)}`)
  return data.data // { status: 'success' | ..., amount, currency, customer, reference, ... }
}

// Confirms the raw webhook body actually came from Paystack.
export function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!signatureHeader) return false
  const hash = crypto.createHmac('sha512', env.paystackSecretKey).update(rawBody).digest('hex')
  return hash === signatureHeader
}

// Creates (or reuses) a transfer recipient for a mobile money or bank payout.
export async function createTransferRecipient({ type, name, accountNumber, bankCode, currency = 'GHS' }) {
  // type: 'mobile_money' | 'ghipss' (Ghana bank transfer)
  const data = await paystackFetch('/transferrecipient', {
    method: 'POST',
    body: JSON.stringify({
      type,
      name,
      account_number: accountNumber,
      bank_code: bankCode,
      currency,
    }),
  })
  return data.data // includes recipient_code
}

// Initiates the actual money movement out to the user. Requires transfers to
// be enabled on the Paystack account (and OTP finalization disabled or handled).
export async function initiateTransfer({ amountGHS, recipientCode, reason, reference }) {
  const data = await paystackFetch('/transfer', {
    method: 'POST',
    body: JSON.stringify({
      source: 'balance',
      amount: Math.round(amountGHS * 100), // pesewas
      recipient: recipientCode,
      reason,
      reference,
    }),
  })
  return data.data // includes transfer_code, status
}

// Ghana mobile money bank codes Paystack expects for `type: 'mobile_money'`.
export const GHANA_MOMO_NETWORKS = {
  MTN: 'MTN',
  VODAFONE: 'VOD',
  AIRTELTIGO: 'ATL',
}
