import { error, HttpError, text } from '../http'
import type { Env, Status, Submission } from '../types'
import { hash, verifyTurnstile } from './security'

const pageSize = 20
const publicFields = `m.id, m.name, m.name_color, m.body, m.parent_id, m.root_id, m.created_at, m.published_at,
  EXISTS (SELECT 1 FROM owner_messages o WHERE o.message_id = m.id) AS is_owner`

type Cursor = [string | null, string | null]

type Row = { id: string; published_at: string; created_at: string }

function page<T extends Row>(rows: T[], date: 'published_at' | 'created_at', root?: Row) {
  const messages = rows.slice(0, pageSize)
  const last = messages.at(-1)

  return {
    messages,
    nextCursor: rows.length > pageSize && last ? `${last[date]}|${last.id}` : null,
    ...(root ? { root } : {}),
  }
}

export async function listRoots(env: Env, [date, id]: Cursor) {
  const result = await env.DB.prepare(
    `SELECT ${publicFields},
    (SELECT count(*) FROM (SELECT 1 FROM messages r WHERE r.root_id = m.id AND r.status = 'approved' AND r.parent_id IS NOT NULL AND r.published_at IS NOT NULL LIMIT 101)) AS reply_count
    FROM messages m WHERE m.parent_id IS NULL AND m.status = 'approved' AND m.published_at IS NOT NULL
    ${date ? 'AND (m.published_at, m.id) < (?, ?)' : ''}
    ORDER BY m.published_at DESC, m.id DESC LIMIT ?`,
  )
    .bind(...(date ? [date, id] : []), pageSize + 1)
    .all<Row>()

  return page(result.results, 'published_at')
}

export async function listReplies(env: Env, [date, id]: Cursor, root: string) {
  const rootQuery = env.DB.prepare(
    `SELECT ${publicFields} FROM messages m
    WHERE m.id = ? AND m.parent_id IS NULL AND m.status = 'approved' AND m.published_at IS NOT NULL`,
  ).bind(root)
  const repliesQuery = env.DB.prepare(
    `SELECT ${publicFields} FROM messages m
    WHERE m.root_id = ? AND m.parent_id IS NOT NULL AND m.status = 'approved' AND m.published_at IS NOT NULL
    AND EXISTS (SELECT 1 FROM messages p WHERE p.id = ? AND p.parent_id IS NULL AND p.status = 'approved')
    ${date ? 'AND (m.published_at, m.id) > (?, ?)' : ''}
    ORDER BY m.published_at ASC, m.id ASC LIMIT ?`,
  ).bind(root, root, ...(date ? [date, id] : []), pageSize + 1)
  const [rootResult, repliesResult] = await env.DB.batch<Row>([rootQuery, repliesQuery])
  const visibleRoot = rootResult?.results[0]

  if (!visibleRoot) error(404, 'parent_unavailable')

  return page(repliesResult?.results ?? [], 'published_at', visibleRoot)
}

async function existingSubmission(env: Env, data: Submission) {
  const { submissionId, name, body, parent, nameColor } = data

  const row = await env.DB.prepare(
    'SELECT name, body, parent_id, name_color FROM messages WHERE submission_id = ?',
  )
    .bind(submissionId)
    .first<{ name: string; body: string; parent_id: string | null; name_color: number }>()

  if (!row) return false
  if (
    row.name !== name ||
    row.body !== body ||
    row.parent_id !== parent ||
    row.name_color !== nameColor
  )
    error(409, 'submission_conflict')

  return true
}

export async function submit(env: Env, data: Submission, origin: string, ip: string | null) {
  const { name, body, parent, nameColor, submissionId, token } = data

  if (env.GUESTBOOK_WRITES !== 'enabled') error(503, 'submissions_unavailable')
  if (await existingSubmission(env, data)) return

  const tokenHash = await hash(token)

  try {
    await verifyTurnstile(env, token, tokenHash, origin, ip)
  } catch (cause) {
    // A concurrent request can finish while Siteverify is responding.
    if (cause instanceof HttpError && cause.status === 403 && (await existingSubmission(env, data)))
      return

    throw cause
  }

  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  const statement =
    parent === null
      ? env.DB.prepare(
          `INSERT INTO messages(id, name, body, submission_id, created_at, name_color) VALUES (?, ?, ?, ?, ?, ?)`,
        ).bind(id, name, body, submissionId, now, nameColor)
      : env.DB.prepare(
          `INSERT INTO messages(id, name, body, parent_id, root_id, submission_id, created_at, name_color)
        SELECT ?, ?, ?, p.id, coalesce(p.root_id, p.id), ?, ?, ? FROM messages p
        WHERE p.id = ? AND p.status = 'approved' AND EXISTS (
          SELECT 1 FROM messages r WHERE r.id = coalesce(p.root_id, p.id) AND r.status = 'approved' AND r.parent_id IS NULL)
      `,
        ).bind(id, name, body, submissionId, now, nameColor, parent)

  try {
    const results = await env.DB.batch([
      env.DB.prepare('DELETE FROM verified_tokens WHERE expires_at <= ?').bind(Date.now()),
      statement,
      env.DB.prepare(
        `INSERT INTO verified_tokens(token_hash, expires_at)
        SELECT ?, ? WHERE EXISTS (SELECT 1 FROM messages WHERE id = ?)`,
      ).bind(tokenHash, Date.now() + 10 * 60 * 1000, id),
    ])

    if (!results[1]?.meta.changes) error(404, 'parent_unavailable')
  } catch (cause) {
    if (cause instanceof HttpError) throw cause
    if (await existingSubmission(env, data)) return
    if (
      await env.DB.prepare('SELECT 1 FROM verified_tokens WHERE token_hash = ?')
        .bind(tokenHash)
        .first()
    )
      error(403, 'verification_failed')

    const quota = await env.DB.prepare('SELECT count FROM daily_submissions WHERE day = ?')
      .bind(now.slice(0, 10))
      .first<number>('count')

    if (quota !== null && quota >= 1000) error(429, 'daily_limit')

    throw cause
  }
}

export async function moderationList(env: Env, status: Status, [date, id]: Cursor) {
  const result = await env.DB.prepare(
    `SELECT ${publicFields}, m.status, m.reviewed_at, p.name AS parent_name, p.body AS parent_body, p.status AS parent_status
    FROM messages m LEFT JOIN messages p ON p.id = m.parent_id
    WHERE m.status = ? ${date ? 'AND (m.created_at, m.id) > (?, ?)' : ''}
    ORDER BY m.created_at ASC, m.id ASC LIMIT ?`,
  )
    .bind(status, ...(date ? [date, id] : []), pageSize + 1)
    .all<Row>()

  return page(result.results, 'created_at')
}

export async function review(
  env: Env,
  id: string,
  status: 'approved' | 'rejected',
  expectedStatus: Status,
) {
  const now = new Date().toISOString()
  const result =
    status === 'approved'
      ? await env.DB.prepare(
          `UPDATE messages AS m SET status = 'approved', reviewed_at = ?, published_at = ?
        WHERE id = ? AND status = ? AND (parent_id IS NULL OR (
          EXISTS (SELECT 1 FROM messages p WHERE p.id = m.parent_id AND p.status = 'approved')
          AND EXISTS (SELECT 1 FROM messages r WHERE r.id = m.root_id AND r.status = 'approved' AND r.parent_id IS NULL)))
      `,
        )
          .bind(now, now, id, expectedStatus)
          .run()
      : await env.DB.prepare(
          `WITH RECURSIVE descendants(id) AS (
        SELECT id FROM messages WHERE id = ? AND status = ?
        UNION SELECT m.id FROM messages m JOIN descendants d ON m.parent_id = d.id
      ) UPDATE messages SET status = 'rejected', reviewed_at = ?, published_at = NULL
        WHERE id IN (SELECT id FROM descendants) AND (id = ? OR status = 'approved')
      `,
        )
          .bind(id, expectedStatus, now, id)
          .run()

  if (!result.meta.changes) error(409, 'review_conflict')

  return { status }
}

export async function replyAsOwner(env: Env, parent: string, body: string) {
  const name = text(env.ADMIN_DISPLAY_NAME || 'Owner', 60, 1024)
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO messages(id, name, body, status, parent_id, root_id, submission_id, created_at, reviewed_at, published_at)
      SELECT ?, ?, ?, 'approved', p.id, coalesce(p.root_id, p.id), ?, ?, ?, ? FROM messages p
      WHERE p.id = ? AND p.status = 'approved' AND EXISTS (
        SELECT 1 FROM messages r WHERE r.id = coalesce(p.root_id, p.id) AND r.status = 'approved' AND r.parent_id IS NULL)
    `,
    ).bind(id, name, body, crypto.randomUUID(), now, now, now, parent),
    env.DB.prepare(
      'INSERT INTO owner_messages(message_id) SELECT id FROM messages WHERE id = ?',
    ).bind(id),
  ])

  if (!results[0]?.meta.changes) error(404, 'parent_unavailable')

  return { id }
}

export async function editOwner(env: Env, id: string, body: string, expectedBody: string) {
  const result = await env.DB.prepare(
    `UPDATE messages SET body = ?, reviewed_at = ?
    WHERE id = ? AND body = ? AND status = 'approved'
    AND EXISTS (SELECT 1 FROM owner_messages WHERE message_id = messages.id)`,
  )
    .bind(body, new Date().toISOString(), id, expectedBody)
    .run()

  if (!result.meta.changes) error(409, 'review_conflict')

  return { status: 'updated' }
}
