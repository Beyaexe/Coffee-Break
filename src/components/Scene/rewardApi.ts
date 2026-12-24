import { request, GuestbookError } from './guestbookApi'
import type { Category } from './littleThingsContent'

type RewardStatus = { eligible: boolean; redeemed: boolean }

function post(path: string, data: object, signal?: AbortSignal) {
  return request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data), signal,
  })
}

export async function rewardProgress(browserId: string, signal: AbortSignal, category?: Category): Promise<RewardStatus> {
  const data = await post('/reward/progress', { browserId, category }, signal)
  if (!data || typeof data !== 'object' || !('eligible' in data) || !('redeemed' in data) ||
      typeof data.eligible !== 'boolean' || typeof data.redeemed !== 'boolean')
    throw new GuestbookError('unavailable', 503)
  return { eligible: data.eligible, redeemed: data.redeemed }
}

export async function synchronizeReward(browserId: string, found: readonly Category[], signal: AbortSignal) {
  let status = await rewardProgress(browserId, signal)
  if (!status.eligible && !status.redeemed) {
    for (const category of found) {
      status = await rewardProgress(browserId, signal, category)
      if (status.eligible || status.redeemed) break
    }
  }
  return status
}

export async function redeemReward(browserId: string, email: string, body: string, token: string, signal: AbortSignal) {
  const data = await post('/reward/redeem', { browserId, email, body, token }, signal)
  if (!data || typeof data !== 'object' || !('status' in data) || data.status !== 'received')
    throw new GuestbookError('unavailable', 503)
}
