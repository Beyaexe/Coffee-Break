import { rewardRequestLimit, validRewardEmail } from '../../shared/reward'
import { error, HttpError, isId, json, readJson, text } from '../http'
import { hash, verifyTurnstile } from '../services/security'
import type { Env } from '../types'

const categories = new Map([['Anime', 1], ['Gaming', 2], ['Cinema', 4]])
const tokenPattern = /^[0-9a-f]{64}$/
const encoder = new TextEncoder()

function enabled(env: Env) {
  return Boolean(env.REWARD_NOTIFICATION_TOKEN && tokenPattern.test(env.REWARD_NOTIFICATION_TOKEN))
}

async function redeemed(env: Env, browser: string) {
  return Boolean(await env.DB.prepare('SELECT 1 FROM reward_claims WHERE browser_hash = ?').bind(browser).first())
}

async function progress(env: Env, browser: string) {
  const found = await env.DB.prepare('SELECT found FROM reward_progress WHERE browser_hash = ?')
    .bind(browser).first<number>('found')
  return { eligible: found === 7, redeemed: await redeemed(env, browser) }
}

export async function publicReward(request: Request, env: Env, url: URL, origin: string | null) {
  if (!origin) error(403, 'origin_denied')
  if (request.method !== 'POST') error(405, 'method_not_allowed')
  if (!enabled(env)) error(503, 'submissions_unavailable')

  if (url.pathname === '/reward/progress') {
    const data = await readJson(request, ['browserId', 'category'])
    if (!isId(data.browserId)) error(400, 'invalid_browser')
    const browser = await hash(data.browserId.toLowerCase())
    if (data.category !== undefined) {
      const bit = typeof data.category === 'string' ? categories.get(data.category) : undefined
      if (!bit) error(400, 'invalid_category')
      await env.DB.prepare(`INSERT INTO reward_progress(browser_hash, found) VALUES (?, ?)
        ON CONFLICT(browser_hash) DO UPDATE SET found = found | excluded.found`)
        .bind(browser, bit).run()
    }
    return json(await progress(env, browser))
  }

  const data = await readJson(request, ['browserId', 'email', 'body', 'token'])
  if (!isId(data.browserId)) error(400, 'invalid_browser')
  const browser = await hash(data.browserId.toLowerCase())
  if (await redeemed(env, browser)) return json({ status: 'received' }, 202)
  if (!(await progress(env, browser)).eligible) error(403, 'reward_locked')

  const email = text(data.email, 254, 254)
  if (!validRewardEmail(email)) error(400, 'invalid_email')
  const body = text(data.body, rewardRequestLimit, 16000)
  if (typeof data.token !== 'string' || !data.token || data.token.length > 2048)
    error(400, 'invalid_submission')
  const tokenHash = await hash(data.token)
  try {
    await verifyTurnstile(env, data.token, tokenHash, origin, request.headers.get('CF-Connecting-IP'), 'reward_submit')
  } catch (cause) {
    if (cause instanceof HttpError && cause.status === 403 && await redeemed(env, browser))
      return json({ status: 'received' }, 202)
    throw cause
  }

  const now = new Date().toISOString()
  try {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM verified_tokens WHERE expires_at <= ?').bind(Date.now()),
      env.DB.prepare('INSERT INTO verified_tokens(token_hash, expires_at) VALUES (?, ?)').bind(tokenHash, Date.now() + 600000),
      env.DB.prepare(`INSERT INTO reward_claims(browser_hash, id, email, body, created_at)
        VALUES (?, ?, ?, ?, ?)`).bind(browser, crypto.randomUUID(), email, body, now),
    ])
  } catch (cause) {
    if (await redeemed(env, browser)) return json({ status: 'received' }, 202)
    if (await env.DB.prepare('SELECT 1 FROM verified_tokens WHERE token_hash = ?').bind(tokenHash).first())
      error(403, 'verification_failed')
    const daily = await env.DB.prepare('SELECT count FROM reward_daily WHERE day = ?').bind(now.slice(0, 10)).first<number>('count')
    if (daily !== null && daily >= 25) error(429, 'daily_limit')
    throw cause
  }
  return json({ status: 'received' }, 202)
}

export async function rewardNotifications(request: Request, env: Env, url: URL) {
  const secret = env.REWARD_NOTIFICATION_TOKEN
  if (!secret || !enabled(env)) error(404, 'not_found')
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
  if (!(await env.READ_LIMIT.limit({ key: 'reward-notifications:' + ip })).success) error(429, 'rate_limited')
  if (request.headers.has('Origin')) error(403, 'origin_denied')
  const bearer = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('Authorization') ?? '')?.[1]
  if (!bearer || !crypto.subtle.timingSafeEqual(encoder.encode(bearer), encoder.encode(secret)))
    error(401, 'notification_auth_required')
  if (url.search) error(400, 'invalid_query')

  if (url.pathname === '/internal/rewards/pending') {
    if (request.method !== 'GET') error(405, 'method_not_allowed')
    const rows = await env.DB.prepare(`SELECT id, email, body, created_at FROM reward_claims
      WHERE delivered_at IS NULL ORDER BY created_at, id LIMIT 10`).all()
    return json({ requests: rows.results })
  }
  if (url.pathname === '/internal/rewards/ack') {
    if (request.method !== 'POST') error(405, 'method_not_allowed')
    const { id } = await readJson(request, ['id'])
    if (!isId(id)) error(400, 'invalid_id')
    const result = await env.DB.prepare(`UPDATE reward_claims SET delivered_at = COALESCE(delivered_at, ?), email = NULL, body = NULL
      WHERE id = ?`).bind(new Date().toISOString(), id).run()
    if (!result.meta.changes && !await env.DB.prepare('SELECT 1 FROM reward_claims WHERE id = ?').bind(id).first())
      error(404, 'not_found')
    return json({ status: 'delivered' })
  }
  error(404, 'not_found')
}
