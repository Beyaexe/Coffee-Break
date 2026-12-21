import { afterEach, beforeEach, expect, test } from 'bun:test'
import { Database, type SQLQueryBindings } from 'bun:sqlite'
import { readFileSync } from 'node:fs'
import worker from '../index'

const ORIGIN = 'https://portfolio.example.com'
const SERVICE = 'https://worker.example.com'
const realFetch = globalThis.fetch
let db: Database
let env: Parameters<typeof worker.fetch>[1]
const anonymous = {} as ExecutionContext
const admin = { access: { aud: 'test-admin', getIdentity: async () => ({ email: 'owner@example.com' }) } } as ExecutionContext

// SQLite adapter executes the same migration, prepared statements and atomic batches used by D1.
class Prepared {
  constructor(readonly sql: string, readonly values: SQLQueryBindings[] = []) {}
  bind(...values: SQLQueryBindings[]) { return new Prepared(this.sql, values) }
  async first(column?: string) {
    const row = db.query(this.sql).get(...this.values) as Record<string, unknown> | null
    return column ? row?.[column] ?? null : row
  }
  async all() { return { results: db.query(this.sql).all(...this.values) } }
  execute() { return /^SELECT/i.test(this.sql.trim()) ? { results: db.query(this.sql).all(...this.values), meta: { changes: 0 } } : { results: [], meta: { changes: db.query(this.sql).run(...this.values).changes } } }
  async run() { return this.execute() }
}

beforeEach(() => {
  db = new Database(':memory:')
  db.exec('PRAGMA foreign_keys=ON')
  for (const name of ['0001_messages.sql', '0002_guestbook_security.sql', '0003_guestbook_name_color.sql']) db.exec(readFileSync(new URL(`../migrations/${name}`, import.meta.url), 'utf8'))
  env = {
    DB: { prepare: (sql: string) => new Prepared(sql), batch: async (statements: Prepared[]) => db.transaction(() => statements.map(statement => statement.execute()))() } as unknown as D1Database,
    READ_LIMIT: { limit: async () => ({ success: true }) }, WRITE_LIMIT: { limit: async () => ({ success: true }) },
    ALLOWED_ORIGINS: ORIGIN, GUESTBOOK_WRITES: 'enabled', TURNSTILE_SECRET_KEY: 'test-only',
    ADMIN_ACCESS_AUD: 'test-admin', ADMIN_EMAIL: 'owner@example.com', ADMIN_DISPLAY_NAME: 'Owner',
  }
  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
    const token = (init?.body as URLSearchParams).get('response')
    return Response.json({ success: token !== 'invalid', hostname: token === 'wrong-host' ? 'attacker.example' : 'portfolio.example.com', action: token === 'wrong-action' ? 'login' : 'guestbook_submit' })
  }) as typeof fetch
})

afterEach(() => { globalThis.fetch = realFetch; db.close() })

function request(path: string, method = 'GET', data?: unknown, context = anonymous, origin = ORIGIN) {
  return worker.fetch(new Request(SERVICE + path, { method, headers: { Origin: origin, ...(data === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: data === undefined ? undefined : JSON.stringify(data) }), env, context)
}
function submission(body = 'Obrigado pelo café! ☕', parentId?: string) {
  return { name: '私', body, parentId, submissionId: crypto.randomUUID(), token: crypto.randomUUID() }
}
function idFor(submissionId: string) {
  return (db.query('SELECT id FROM messages WHERE submission_id=?').get(submissionId) as { id: string }).id
}
function review(id: string, status: string, expectedStatus: string) {
  return request(`/admin/messages/${id}`, 'PATCH', { status, expectedStatus }, admin, SERVICE)
}
async function publicRows(path = '/messages') { return (await (await request(path)).json()).messages as { id: string; body: string; is_owner: number; reply_count: number }[] }

test('concurrent submissions, retries and approval are consistent', async () => {
  const a = submission('👨‍👩‍👧‍👦'.repeat(450)), b = submission("<script>alert(1)</script> ' OR 1=1 --")
  const responses = await Promise.all([request('/messages', 'POST', a), request('/messages', 'POST', b), request('/messages', 'POST', a)])
  expect(responses.map(r => r.status)).toEqual([202, 202, 202])
  expect(db.query('SELECT count(*) AS n FROM messages').get()).toEqual({ n: 2 })
  expect(await publicRows()).toEqual([])
  expect((await review(idFor(a.submissionId), 'approved', 'pending')).status).toBe(200)
  expect((await review(idFor(b.submissionId), 'approved', 'pending')).status).toBe(200)
  expect((await publicRows()).map(row => row.body)).toContain(b.body)
  expect((await request('/messages', 'POST', { ...a, body: 'changed' })).status).toBe(409)
})

test('thread replies require moderation, withdrawal hides descendants, owner badge is server-generated', async () => {
  const root = submission(); await request('/messages', 'POST', root)
  const rootId = idFor(root.submissionId)
  expect((await request('/messages', 'POST', submission('reply', rootId))).status).toBe(404)
  await review(rootId, 'approved', 'pending')
  const reply = submission('reply', rootId); await request('/messages', 'POST', reply)
  const replyId = idFor(reply.submissionId)
  expect(await publicRows(`/messages/${rootId}/replies`)).toEqual([])
  await review(replyId, 'approved', 'pending')
  const nested = submission('nested', replyId); await request('/messages', 'POST', nested)
  const nestedId = idFor(nested.submissionId); await review(nestedId, 'approved', 'pending')
  expect((await request(`/admin/messages/${replyId}/replies`, 'POST', { body: 'Owner reply' }, admin, SERVICE)).status).toBe(201)
  const owner = (await publicRows(`/messages/${rootId}/replies`)).find(row => row.is_owner === 1)!
  expect(owner.body).toBe('Owner reply')
  expect((await request(`/admin/messages/${owner.id}/body`, 'PATCH', { body: 'Edited reply', expectedBody: owner.body }, admin, SERVICE)).status).toBe(200)
  expect((await request(`/admin/messages/${replyId}/body`, 'PATCH', { body: 'Edited visitor', expectedBody: 'reply' }, admin, SERVICE)).status).toBe(409)
  expect((await publicRows(`/messages/${rootId}/replies`)).find(row=>row.id===owner.id)?.body).toBe('Edited reply')
  expect((await publicRows())[0]?.reply_count).toBe(3)
  expect((await review(replyId, 'rejected', 'approved')).status).toBe(200)
  expect(await publicRows(`/messages/${rootId}/replies`)).toEqual([])
  expect((await review(nestedId, 'approved', 'rejected')).status).toBe(409)
  expect((await publicRows())[0]?.reply_count).toBe(0)
  const thread = await (await request(`/messages/${rootId}/replies`)).json()
  expect(thread.root.id).toBe(rootId)
  await review(rootId, 'rejected', 'approved')
  expect((await request(`/messages/${rootId}/replies`)).status).toBe(404)
})

test('rejects invalid graphemes, privileged fields, forged CAPTCHA, replay, and excess bytes', async () => {
  expect((await request('/messages', 'POST', submission('😀'.repeat(451)))).status).toBe(400)
  expect((await request('/messages', 'POST', { ...submission(), status: 'approved' })).status).toBe(400)
  expect((await request('/messages', 'POST', { ...submission(), token: 'invalid' })).status).toBe(403)
  expect((await request('/messages', 'POST', { ...submission(), token: 'wrong-host' })).status).toBe(403)
  expect((await request('/messages', 'POST', { ...submission(), token: 'wrong-action' })).status).toBe(403)
  const a = submission(); await request('/messages', 'POST', a)
  expect((await request('/messages', 'POST', { ...submission(), token: a.token })).status).toBe(403)
  expect((await request('/messages', 'POST', submission('x'.repeat(40000)))).status).toBe(413)
  db.query('UPDATE daily_submissions SET count=1000').run()
  expect((await request('/messages', 'POST', submission())).status).toBe(429)
})

test('admin requires verified Access identity, correct audience, and same origin', async () => {
  expect((await request('/admin')).status).toBe(403)
  expect((await request('/admin/messages', 'GET', undefined, { access: { aud: 'bad', getIdentity: async () => ({ email: 'owner@example.com' }) } } as ExecutionContext)).status).toBe(403)
  expect((await request('/admin/messages', 'GET', undefined, { access: { aud: 'test-admin', getIdentity: async () => ({ email: 'attacker@example.com' }) } } as ExecutionContext)).status).toBe(403)
  const page = await request('/admin', 'GET', undefined, admin, SERVICE)
  expect(page.status).toBe(200); expect(page.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'")
  expect((await request(`/admin/messages/${crypto.randomUUID()}`, 'PATCH', { status: 'approved', expectedStatus: 'pending' }, admin)).status).toBe(403)
  expect((await request('/messages', 'POST', submission(), anonymous, 'https://evil.example')).status).toBe(403)
  const preflight = await request('/messages', 'OPTIONS')
  expect(preflight.status).toBe(204); expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
})

test('cursor pagination works with identical publication timestamps', async () => {
  const timestamp = new Date().toISOString()
  for (let i = 0; i < 24; i++) db.query(`INSERT INTO messages(id,name,body,status,submission_id,created_at,published_at) VALUES(?,?,?,'approved',?,?,?)`).run(crypto.randomUUID(), 'test', String(i), crypto.randomUUID(), timestamp, timestamp)
  const first = await (await request('/messages')).json()
  const second = await (await request('/messages?cursor='+encodeURIComponent(first.nextCursor))).json()
  expect(first.messages).toHaveLength(20); expect(second.messages).toHaveLength(4)
  expect(new Set([...first.messages, ...second.messages].map(row => row.id)).size).toBe(24)
  expect(second.nextCursor).toBeNull()
  expect((await request('/messages?cursor=bad')).status).toBe(400)
})

test('name colors are optional, validated, persisted and included in idempotency', async () => {
  const root = { ...submission(), nameColor: 5 }
  expect((await request('/messages', 'POST', root)).status).toBe(202)
  expect((await request('/messages', 'POST', root)).status).toBe(202)
  expect((await request('/messages', 'POST', { ...root, nameColor: 7 })).status).toBe(409)
  for (const nameColor of [-1, 8, 1.5, '5', null]) {
    expect((await request('/messages', 'POST', { ...submission(), nameColor })).status).toBe(400)
  }
  const rootId = idFor(root.submissionId)
  expect((await review(rootId, 'approved', 'pending')).status).toBe(200)
  expect((await (await request('/messages')).json()).messages[0].name_color).toBe(5)
  const reply = { ...submission('Reply', rootId), nameColor: 7 }
  expect((await request('/messages', 'POST', reply)).status).toBe(202)
  await review(idFor(reply.submissionId), 'approved', 'pending')
  const old = submission('Default', rootId)
  await request('/messages', 'POST', old)
  await review(idFor(old.submissionId), 'approved', 'pending')
  const page = await (await request('/messages/' + rootId + '/replies')).json()
  expect(page.root.name_color).toBe(5)
  expect(page.messages.map((row: { name_color: number }) => row.name_color).sort()).toEqual([0, 7])
})
