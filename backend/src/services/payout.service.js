import { createTransferRecipient, initiateTransfer, GHANA_MOMO_NETWORKS } from './paystack.service.js'
import { sendPayout } from './paypal.service.js'

// Executes the real money movement for an already-admin-approved withdrawal.
// Throws on failure; caller is responsible for updating the Withdrawal record.
export async function processPayout(withdrawal) {
  const dest = withdrawal.destination

  if (withdrawal.method === 'MOMO') {
    const bankCode = GHANA_MOMO_NETWORKS[dest.momoNetwork]
    if (!bankCode) throw new Error(`Unsupported mobile money network: ${dest.momoNetwork}`)
    const recipient = await createTransferRecipient({
      type: 'mobile_money',
      name: dest.accountName || 'Hexanova user',
      accountNumber: dest.momoNumber,
      bankCode,
    })
    const transfer = await initiateTransfer({
      amountGHS: Number(withdrawal.amount),
      recipientCode: recipient.recipient_code,
      reason: `Hexanova withdrawal ${withdrawal.id}`,
      reference: withdrawal.id,
    })
    return { providerRef: transfer.transfer_code, raw: transfer }
  }

  if (withdrawal.method === 'BANK') {
    const recipient = await createTransferRecipient({
      type: 'ghipss',
      name: dest.bankAccountName,
      accountNumber: dest.bankAccountNo,
      bankCode: dest.bankCode,
    })
    const transfer = await initiateTransfer({
      amountGHS: Number(withdrawal.amount),
      recipientCode: recipient.recipient_code,
      reason: `Hexanova withdrawal ${withdrawal.id}`,
      reference: withdrawal.id,
    })
    return { providerRef: transfer.transfer_code, raw: transfer }
  }

  if (withdrawal.method === 'PAYPAL') {
    // NOTE: PayPal Payouts settle in the currency you send. If the platform's
    // ledger balance is in GHS, convert to the PayPal payout currency (e.g. USD)
    // using your own rate source before calling this — a placeholder 1:1 pass
    // through is used here and MUST be replaced with real FX before going live.
    const result = await sendPayout({
      receiverEmail: dest.paypalEmail,
      amount: Number(withdrawal.amount),
      currency: 'USD',
      note: 'Hexanova withdrawal',
      senderItemId: withdrawal.id,
    })
    return { providerRef: result.batch_header?.payout_batch_id, raw: result }
  }

  throw new Error(`Unknown withdrawal method: ${withdrawal.method}`)
}
