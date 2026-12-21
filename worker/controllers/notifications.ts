import { error, json } from '../http'
import { pendingNotifications } from '../services/notifications'
import type { Env } from '../types'

const encoder = new TextEncoder()
const tokenPattern = /^[0-9a-f]{64}$/

export async function notifications(request: Request, env: Env, url: URL): Promise<Response> {
  const secret = env.GUESTBOOK_NOTIFICATION_TOKEN

  // This capability is separate from the administrator's Access identity.
  // Installations without a notification token have no accessible notification endpoint.
  if (!secret || !tokenPattern.test(secret)) error(404, 'not_found')

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
  if (!(await env.READ_LIMIT.limit({ key: 'notifications:' + ip })).success) {
    error(429, 'rate_limited')
  }

  if (request.headers.has('Origin')) error(403, 'origin_denied')

  const bearer = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('Authorization') ?? '')?.[1]
  if (!bearer || !crypto.subtle.timingSafeEqual(encoder.encode(bearer), encoder.encode(secret))) {
    error(401, 'notification_auth_required')
  }

  if (request.method !== 'GET') error(405, 'method_not_allowed')

  const afterValue = url.searchParams.get('after')
  if (url.searchParams.size !== 1 || afterValue === null || !/^\d{1,16}$/.test(afterValue)) {
    error(400, 'invalid_cursor')
  }

  const after = Number(afterValue)
  if (!Number.isSafeInteger(after) || after < 0) error(400, 'invalid_cursor')

  return json(await pendingNotifications(env, after))
}
