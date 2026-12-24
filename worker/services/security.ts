import { error } from '../http'
import type { Env } from '../types'

const encoder = new TextEncoder()

export function allowedOrigins(env: Env) {
  return new Set(
    (env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  )
}

export async function hash(value: string) {
  const result = await crypto.subtle.digest('SHA-256', encoder.encode(value))

  return Array.from(new Uint8Array(result), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

// Derive the same Siteverify retry key for the same token. Fresh tokens use a new key.
export async function verifyTurnstile(
  env: Env,
  token: string,
  tokenHash: string,
  origin: string,
  ip: string | null,
  action = 'guestbook_submit',
) {
  if (!env.TURNSTILE_SECRET_KEY) error(503, 'submissions_unavailable')

  const idempotencyKey = [
    tokenHash.slice(0, 8),
    tokenHash.slice(8, 12),
    '4' + tokenHash.slice(13, 16),
    '8' + tokenHash.slice(17, 20),
    tokenHash.slice(20, 32),
  ].join('-')

  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
    idempotency_key: idempotencyKey,
  })

  if (ip) body.set('remoteip', ip)

  let verification: { success?: boolean; hostname?: string; action?: string } | null

  try {
    const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(6000),
    })

    if (!result.ok) error(503, 'verification_unavailable')

    verification = await result.json()
  } catch {
    error(503, 'verification_unavailable')
  }

  if (
    verification?.success !== true ||
    verification.hostname !== new URL(origin).hostname ||
    verification.action !== action
  ) {
    error(403, 'verification_failed')
  }
}

export async function requireAdmin(env: Env, ctx: ExecutionContext) {
  if (!env.ADMIN_ACCESS_AUD || !env.ADMIN_EMAIL || ctx.access?.aud !== env.ADMIN_ACCESS_AUD)
    error(403, 'admin_required')

  const identity = await ctx.access.getIdentity()

  if (
    typeof identity?.email !== 'string' ||
    identity.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()
  ) {
    error(403, 'admin_required')
  }
}
