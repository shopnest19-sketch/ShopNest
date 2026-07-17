import fetch from 'node-fetch'
import { env } from '../config/env.js'

const BASE = env.paypalMode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com'

async function getAccessToken() {
  const creds = Buffer.from(`${env.paypalClientId}:${env.paypalClientSecret}`).toString('base64')
  const res = await fetch(`${BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${creds}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  const data = await res.json()
  if (!res.ok) {
    const err = new Error(data.error_description || 'Failed to authenticate with PayPal')
    err.status = 502
    throw err
  }
  return data.access_token
}

// Sends a single PayPal payout (converted to USD by the caller if needed —
// PayPal Payouts requires an amount + currency PayPal supports for the recipient).
export async function sendPayout({ receiverEmail, amount, currency, note, senderItemId }) {
  const token = await getAccessToken()
  const res = await fetch(`${BASE}/v1/payments/payouts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender_batch_header: {
        sender_batch_id: senderItemId,
        email_subject: 'You have a payout from Hexanova',
      },
      items: [
        {
          recipient_type: 'EMAIL',
          amount: { value: amount.toFixed(2), currency },
          note,
          sender_item_id: senderItemId,
          receiver: receiverEmail,
        },
      ],
    }),
  })
  const data = await res.json()
  if (!res.ok) {
    const err = new Error(data.message || 'PayPal payout failed')
    err.status = 502
    throw err
  }
  return data // includes batch_header.payout_batch_id
}
