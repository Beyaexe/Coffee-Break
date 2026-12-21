import { adminPage } from './admin'
import { isGuestbookColor } from '../src/components/Scene/guestbookPalette'

interface Env {
  DB: D1Database
  READ_LIMIT: RateLimit
  WRITE_LIMIT: RateLimit
  TURNSTILE_SECRET_KEY?: string
  ALLOWED_ORIGINS: string
  ADMIN_ACCESS_AUD?: string
  ADMIN_EMAIL?: string
  ADMIN_DISPLAY_NAME?: string
  GUESTBOOK_WRITES?: string
}

const pageSize = 20
const maxRequestBytes = 32 * 1024
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const statuses = ['pending', 'approved', 'rejected'] as const
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const encoder = new TextEncoder()
const publicFields = `m.id, m.name, m.name_color, m.body, m.parent_id, m.root_id, m.created_at, m.published_at,
  EXISTS (SELECT 1 FROM owner_messages o WHERE o.message_id = m.id) AS is_owner`

type Status = typeof statuses[number]
type Row = { id: string; published_at: string; created_at: string }

class HttpError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code) }
}

function error(status: number, code: string): never { throw new HttpError(status, code) }

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
}

function allowedOrigins(env: Env) {
  return new Set((env.ALLOWED_ORIGINS ?? '').split(',').map(origin => origin.trim()).filter(Boolean))
}

function cors(response: Response, origin: string | null) {
  const headers = new Headers(response.headers)
  headers.append('Vary', 'Origin')
  if (origin) headers.set('Access-Control-Allow-Origin', origin)
  return new Response(response.body, { status: response.status, headers })
}

function isId(value: unknown): value is string { return typeof value === 'string' && uuid.test(value) }

function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && statuses.includes(value as Status)
}

function text(value: unknown, max: number, bytes: number): string {
  if (typeof value !== 'string') error(400, 'invalid_text')
  const trimmed = value.trim().normalize('NFC')
  const unsafe = /[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(trimmed.replace(/[\r\n\t]/g, ''))
  if (!trimmed || unsafe || encoder.encode(trimmed).length > bytes) {
    error(400, 'invalid_text')
  }
  let count = 0
  for (const ignored of segmenter.segment(trimmed)) {
    void ignored
    if (++count > max) error(400, 'text_too_long')
  }
  return trimmed
}

async function readJson(request: Request, fields: string[]): Promise<Record<string, unknown>> {
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') error(415, 'json_required')
  const length = request.headers.get('Content-Length')
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxRequestBytes)) error(413, 'body_too_large')
  if (!request.body) error(400, 'invalid_json')
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let raw = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxRequestBytes) {
        await reader.cancel()
        error(413, 'body_too_large')
      }
      raw += decoder.decode(value, { stream: true })
    }
    raw += decoder.decode()
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).some(key => !fields.includes(key))) error(400, 'invalid_fields')
    return data as Record<string, unknown>
  } catch (cause) {
    if (cause instanceof HttpError) throw cause
    error(400, 'invalid_json')
  } finally {
    reader.releaseLock()
  }
}

function cursor(url: URL): [string | null, string | null] {
  const value = url.searchParams.get('cursor')
  if (value === null) return [null, null]
  const [date, id, extra] = value.split('|')
  if (!date || !isId(id) || extra !== undefined || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(date) || !Number.isFinite(Date.parse(date))) error(400, 'invalid_cursor')
  return [date, id]
}

function page<T extends Row>(rows: T[], date: 'published_at' | 'created_at', root?: Row) {
  const messages = rows.slice(0, pageSize)
  const last = messages.at(-1)
  return json({ messages, nextCursor: rows.length > pageSize && last ? `${last[date]}|${last.id}` : null, ...(root ? { root } : {}) })
}

async function listRoots(env: Env, url: URL) {
  const [date, id] = cursor(url)
  const result = await env.DB.prepare(`SELECT ${publicFields},
    (SELECT count(*) FROM (SELECT 1 FROM messages r WHERE r.root_id = m.id AND r.status = 'approved' AND r.parent_id IS NOT NULL LIMIT 101)) AS reply_count
    FROM messages m WHERE m.parent_id IS NULL AND m.status = 'approved' AND m.published_at IS NOT NULL
    ${date ? 'AND (m.published_at, m.id) < (?, ?)' : ''}
    ORDER BY m.published_at DESC, m.id DESC LIMIT ?`).bind(...(date ? [date, id] : []), pageSize + 1).all<Row>()
  return page(result.results, 'published_at')
}

async function listReplies(env: Env, url: URL, root: string) {
  const [date, id] = cursor(url)
  const rootQuery = env.DB.prepare(`SELECT ${publicFields} FROM messages m
    WHERE m.id = ? AND m.parent_id IS NULL AND m.status = 'approved' AND m.published_at IS NOT NULL`).bind(root)
  const repliesQuery = env.DB.prepare(`SELECT ${publicFields} FROM messages m
    WHERE m.root_id = ? AND m.parent_id IS NOT NULL AND m.status = 'approved' AND m.published_at IS NOT NULL
    AND EXISTS (SELECT 1 FROM messages p WHERE p.id = ? AND p.parent_id IS NULL AND p.status = 'approved')
    ${date ? 'AND (m.published_at, m.id) > (?, ?)' : ''}
    ORDER BY m.published_at ASC, m.id ASC LIMIT ?`).bind(root, root, ...(date ? [date, id] : []), pageSize + 1)
  const [rootResult, repliesResult] = await env.DB.batch<Row>([rootQuery, repliesQuery])
  const visibleRoot = rootResult?.results[0]
  if (!visibleRoot) error(404, 'parent_unavailable')
  return page(repliesResult?.results ?? [], 'published_at', visibleRoot)
}

async function hash(value: string) {
  const result = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return Array.from(new Uint8Array(result), byte => byte.toString(16).padStart(2, '0')).join('')
}

async function verifyTurnstile(env: Env, token: string, origin: string, ip: string | null) {
  if (!env.TURNSTILE_SECRET_KEY) error(503, 'submissions_unavailable')
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token })
  if (ip) body.set('remoteip', ip)
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body, signal: AbortSignal.timeout(6000),
  })
  if (!result.ok) error(503, 'verification_unavailable')
  const verification = await result.json<{ success: boolean; hostname?: string; action?: string }>()
  if (!verification.success || verification.hostname !== new URL(origin).hostname || verification.action !== 'guestbook_submit') error(403, 'verification_failed')
}

async function existingSubmission(env: Env, submissionId: string, name: string, body: string, parent: string | null, nameColor: number) {
  const row = await env.DB.prepare('SELECT name, body, parent_id, name_color FROM messages WHERE submission_id = ?').bind(submissionId).first<{ name: string; body: string; parent_id: string | null; name_color: number }>()
  if (!row) return false
  if (row.name !== name || row.body !== body || row.parent_id !== parent || row.name_color !== nameColor) error(409, 'submission_conflict')
  return true
}

const accepted = () => json({ status: 'received' }, 202)

async function submit(request: Request, env: Env, origin: string) {
  if (env.GUESTBOOK_WRITES !== 'enabled') error(503, 'submissions_unavailable')
  const data = await readJson(request, ['name', 'body', 'parentId', 'submissionId', 'token', 'nameColor'])
  const name = text(data.name, 60, 1024)
  const body = text(data.body, 450, 16384)
  const nameColor = data.nameColor === undefined ? 0 : data.nameColor
  if (!isGuestbookColor(nameColor)) error(400, 'invalid_name_color')
  const parent = data.parentId ?? null
  if (parent !== null && !isId(parent)) error(400, 'invalid_parent')
  if (!isId(data.submissionId) || typeof data.token !== 'string' || !data.token || data.token.length > 2048) error(400, 'invalid_submission')
  const submissionId = data.submissionId
  if (await existingSubmission(env, submissionId, name, body, parent, nameColor)) return accepted()
  await verifyTurnstile(env, data.token, origin, request.headers.get('CF-Connecting-IP'))
  const tokenHash = await hash(data.token)
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  const statement = parent === null
    ? env.DB.prepare(`INSERT INTO messages(id, name, body, submission_id, created_at, name_color) VALUES (?, ?, ?, ?, ?, ?)`).bind(id, name, body, submissionId, now, nameColor)
    : env.DB.prepare(`INSERT INTO messages(id, name, body, parent_id, root_id, submission_id, created_at, name_color)
        SELECT ?, ?, ?, p.id, coalesce(p.root_id, p.id), ?, ?, ? FROM messages p
        WHERE p.id = ? AND p.status = 'approved' AND EXISTS (
          SELECT 1 FROM messages r WHERE r.id = coalesce(p.root_id, p.id) AND r.status = 'approved' AND r.parent_id IS NULL)
      `).bind(id, name, body, submissionId, now, nameColor, parent)
  try {
    const results = await env.DB.batch([
      env.DB.prepare('DELETE FROM verified_tokens WHERE expires_at <= ?').bind(Date.now()),
      env.DB.prepare('INSERT INTO verified_tokens(token_hash, expires_at) VALUES (?, ?)').bind(tokenHash, Date.now() + 10 * 60 * 1000),
      statement,
    ])
    if (!results[2]?.meta.changes) error(404, 'parent_unavailable')
  } catch (cause) {
    if (cause instanceof HttpError) throw cause
    if (await existingSubmission(env, submissionId, name, body, parent, nameColor)) return accepted()
    if (await env.DB.prepare('SELECT 1 FROM verified_tokens WHERE token_hash = ?').bind(tokenHash).first()) error(403, 'verification_failed')
    const quota = await env.DB.prepare('SELECT count FROM daily_submissions WHERE day = ?').bind(now.slice(0, 10)).first<number>('count')
    if (quota !== null && quota >= 1000) error(429, 'daily_limit')
    throw cause
  }
  return accepted()
}

async function requireAdmin(env: Env, ctx: ExecutionContext) {
  if (!env.ADMIN_ACCESS_AUD || !env.ADMIN_EMAIL || ctx.access?.aud !== env.ADMIN_ACCESS_AUD) error(403, 'admin_required')
  const identity = await ctx.access.getIdentity()
  if (identity?.email?.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) error(403, 'admin_required')
}

async function moderationList(env: Env, url: URL) {
  const status = url.searchParams.get('status') ?? 'pending'
  if (!isStatus(status)) error(400, 'invalid_status')
  const [date, id] = cursor(url)
  const result = await env.DB.prepare(`SELECT ${publicFields}, m.status, m.reviewed_at, p.name AS parent_name, p.body AS parent_body, p.status AS parent_status
    FROM messages m LEFT JOIN messages p ON p.id = m.parent_id
    WHERE m.status = ? ${date ? 'AND (m.created_at, m.id) > (?, ?)' : ''}
    ORDER BY m.created_at ASC, m.id ASC LIMIT ?`).bind(status, ...(date ? [date, id] : []), pageSize + 1).all<Row>()
  return page(result.results, 'created_at')
}

async function review(request: Request, env: Env, id: string) {
  const { status, expectedStatus } = await readJson(request, ['status', 'expectedStatus'])
  if (!isStatus(expectedStatus) || (status !== 'approved' && status !== 'rejected') || status === expectedStatus) error(400, 'invalid_status')
  const now = new Date().toISOString()
  const result = status === 'approved'
    ? await env.DB.prepare(`UPDATE messages AS m SET status = 'approved', reviewed_at = ?, published_at = ?
        WHERE id = ? AND status = ? AND (parent_id IS NULL OR (
          EXISTS (SELECT 1 FROM messages p WHERE p.id = m.parent_id AND p.status = 'approved')
          AND EXISTS (SELECT 1 FROM messages r WHERE r.id = m.root_id AND r.status = 'approved' AND r.parent_id IS NULL)))
      `).bind(now, now, id, expectedStatus).run()
    : await env.DB.prepare(`WITH RECURSIVE descendants(id) AS (
        SELECT id FROM messages WHERE id = ? AND status = ?
        UNION SELECT m.id FROM messages m JOIN descendants d ON m.parent_id = d.id
      ) UPDATE messages SET status = 'rejected', reviewed_at = ?, published_at = NULL
        WHERE id IN (SELECT id FROM descendants) AND (id = ? OR status = 'approved')
      `).bind(id, expectedStatus, now, id).run()
  if (!result.meta.changes) error(409, 'review_conflict')
  return json({ status })
}

async function replyAsOwner(request: Request, env: Env, parent: string) {
  const data = await readJson(request, ['body'])
  const body = text(data.body, 450, 16384)
  const name = text(env.ADMIN_DISPLAY_NAME || 'Owner', 60, 1024)
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO messages(id, name, body, status, parent_id, root_id, submission_id, created_at, reviewed_at, published_at)
      SELECT ?, ?, ?, 'approved', p.id, coalesce(p.root_id, p.id), ?, ?, ?, ? FROM messages p
      WHERE p.id = ? AND p.status = 'approved' AND EXISTS (
        SELECT 1 FROM messages r WHERE r.id = coalesce(p.root_id, p.id) AND r.status = 'approved' AND r.parent_id IS NULL)
    `).bind(id, name, body, crypto.randomUUID(), now, now, now, parent),
    env.DB.prepare('INSERT INTO owner_messages(message_id) VALUES (?)').bind(id),
  ])
  return json({ id }, 201)
}

async function editOwner(request: Request, env: Env, id: string) {
  const data = await readJson(request, ['body', 'expectedBody'])
  const body = text(data.body, 450, 16384)
  if (typeof data.expectedBody !== 'string') error(400, 'invalid_text')
  const result = await env.DB.prepare(`UPDATE messages SET body = ?, reviewed_at = ?
    WHERE id = ? AND body = ? AND status = 'approved'
    AND EXISTS (SELECT 1 FROM owner_messages WHERE message_id = messages.id)`)
    .bind(body, new Date().toISOString(), id, data.expectedBody).run()
  if (!result.meta.changes) error(409, 'review_conflict')
  return json({ status: 'updated' })
}

async function admin(request: Request, env: Env, ctx: ExecutionContext, url: URL) {
  await requireAdmin(env, ctx)
  if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) error(403, 'origin_denied')
  if (request.method === 'GET' && /^\/admin\/?$/.test(url.pathname)) return adminPage()
  if (request.method === 'GET' && url.pathname === '/admin/messages') return moderationList(env, url)
  const match = /^\/admin\/messages\/([^/]+)(\/replies|\/body)?$/.exec(url.pathname)
  if (match && isId(match[1])) {
    if (request.method === 'PATCH' && !match[2]) return review(request, env, match[1])
    if (request.method === 'POST' && match[2] === '/replies') return replyAsOwner(request, env, match[1])
    if (request.method === 'PATCH' && match[2] === '/body') return editOwner(request, env, match[1])
  }
  error(404, 'not_found')
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const isAdmin = url.pathname === '/admin' || url.pathname.startsWith('/admin/')
    const origin = request.headers.get('Origin')
    const permitted = !isAdmin && origin !== null && allowedOrigins(env).has(origin)
    try {
      if (isAdmin) return await admin(request, env, ctx, url)
      if (origin && !permitted) error(403, 'origin_denied')
      if (request.method === 'OPTIONS') {
        if (!permitted || !/^\/messages(?:\/[^/]+\/replies)?$/.test(url.pathname)) error(403, 'origin_denied')
        return cors(new Response(null, { status: 204, headers: {
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '3600',
        } }), origin)
      }
      if (request.method === 'GET' && url.pathname === '/') return cors(json({ service: 'guestbook' }), origin)
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
      const limiter = request.method === 'POST' ? env.WRITE_LIMIT : env.READ_LIMIT
      if (!(await limiter.limit({ key: ip })).success) error(429, 'rate_limited')
      if (request.method === 'POST' && url.pathname === '/messages' && permitted) return cors(await submit(request, env, origin!), origin)
      if (request.method === 'POST' && url.pathname === '/messages') error(403, 'origin_denied')
      if (request.method === 'GET' && url.pathname === '/messages') return cors(await listRoots(env, url), origin)
      const replies = /^\/messages\/([^/]+)\/replies$/.exec(url.pathname)
      if (request.method === 'GET' && replies && isId(replies[1])) return cors(await listReplies(env, url, replies[1]), origin)
      error(404, 'not_found')
    } catch (cause) {
      const known = cause instanceof HttpError
      if (!known) console.error('guestbook_request_failed')
      const response = json({ error: known ? cause.code : 'unavailable' }, known ? cause.status : 503)
      return isAdmin ? response : cors(response, permitted ? origin : null)
    }
  },
} satisfies ExportedHandler<Env>
