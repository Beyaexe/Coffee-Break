import { afterEach, beforeEach, expect, test } from 'bun:test'
import { Database, type SQLQueryBindings } from 'bun:sqlite'
import { readFileSync } from 'node:fs'
import { timingSafeEqual } from 'node:crypto'
import worker from '../index'

// Workers exposes timingSafeEqual on SubtleCrypto; Bun exposes the native Node equivalent.
if (typeof crypto.subtle.timingSafeEqual !== 'function') {
  Object.defineProperty(crypto.subtle, 'timingSafeEqual', {
    value: timingSafeEqual,
    configurable: true,
  })
}

const ORIGIN = 'https://portfolio.example.com'
const SERVICE = 'https://worker.example.com'
const realFetch = globalThis.fetch
let db: Database
let env: Parameters<typeof worker.fetch>[1]
const anonymous = {} as ExecutionContext
const admin = {
  access: { aud: 'test-admin', getIdentity: async () => ({ email: 'owner@example.com' }) },
} as ExecutionContext

// SQLite adapter executes the same migration, prepared statements and atomic batches used by D1.
class Prepared {
  constructor(
    readonly sql: string,
    readonly values: SQLQueryBindings[] = [],
  ) {}

  bind(...values: SQLQueryBindings[]) {
    return new Prepared(this.sql, values)
  }

  async first(column?: string) {
    const row = db.query(this.sql).get(...this.values) as Record<string, unknown> | null

    return column ? (row?.[column] ?? null) : row
  }

  async all() {
    return { results: db.query(this.sql).all(...this.values) }
  }

  execute() {
    return /^SELECT/i.test(this.sql.trim())
      ? { results: db.query(this.sql).all(...this.values), meta: { changes: 0 } }
      : { results: [], meta: { changes: db.query(this.sql).run(...this.values).changes } }
  }

  async run() {
    return this.execute()
  }
}

beforeEach(() => {
  db = new Database(':memory:')
  db.exec('PRAGMA foreign_keys=ON')

  for (const name of [
    '0001_messages.sql',
    '0002_guestbook_security.sql',
    '0003_guestbook_name_color.sql',
    '0004_guestbook_notification_events.sql',
    '0005_special_reward.sql',
  ])
    db.exec(readFileSync(new URL(`../migrations/${name}`, import.meta.url), 'utf8'))

  env = {
    DB: {
      prepare: (sql: string) => new Prepared(sql),
      batch: async (statements: Prepared[]) =>
        db.transaction(() => statements.map((statement) => statement.execute()))(),
    } as unknown as D1Database,
    READ_LIMIT: { limit: async () => ({ success: true }) },
    WRITE_LIMIT: { limit: async () => ({ success: true }) },
    ALLOWED_ORIGINS: ORIGIN,
    GUESTBOOK_WRITES: 'enabled',
    TURNSTILE_SECRET_KEY: 'test-only',
    ADMIN_ACCESS_AUD: 'test-admin',
    ADMIN_EMAIL: 'owner@example.com',
    ADMIN_DISPLAY_NAME: 'Owner',
  }
  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
    const token = (init?.body as URLSearchParams).get('response')

    return Response.json({
      success: token !== 'invalid',
      hostname: token === 'wrong-host' ? 'attacker.example' : 'portfolio.example.com',
      action: token === 'wrong-action' ? 'login' : token?.startsWith('reward-') ? 'reward_submit' : 'guestbook_submit',
    })
  }) as typeof fetch
})

afterEach(() => {
  globalThis.fetch = realFetch
  db.close()
})

function request(
  path: string,
  method = 'GET',
  data?: unknown,
  context = anonymous,
  origin = ORIGIN,
) {
  return worker.fetch(
    new Request(SERVICE + path, {
      method,
      headers: {
        Origin: origin,
        ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    }),
    env,
    context,
  )
}

function submission(body = 'Obrigado pelo café! ☕', parentId?: string) {
  return {
    name: '私',
    body,
    parentId,
    submissionId: crypto.randomUUID(),
    token: crypto.randomUUID(),
  }
}

function idFor(submissionId: string) {
  return (
    db.query('SELECT id FROM messages WHERE submission_id=?').get(submissionId) as { id: string }
  ).id
}

function review(id: string, status: string, expectedStatus: string) {
  return request(`/admin/messages/${id}`, 'PATCH', { status, expectedStatus }, admin, SERVICE)
}

async function publicRows(path = '/messages') {
  return (await (await request(path)).json()).messages as {
    id: string
    body: string
    is_owner: number
    reply_count: number
  }[]
}

test('concurrent submissions, retries and approval are consistent', async () => {
  const a = submission('👨‍👩‍👧‍👦'.repeat(450)),
    b = submission("<script>alert(1)</script> ' OR 1=1 --")
  const responses = await Promise.all([
    request('/messages', 'POST', a),
    request('/messages', 'POST', b),
    request('/messages', 'POST', a),
  ])

  expect(responses.map((r) => r.status)).toEqual([202, 202, 202])
  expect(db.query('SELECT count(*) AS n FROM messages').get()).toEqual({ n: 2 })
  expect(await publicRows()).toEqual([])
  expect((await review(idFor(a.submissionId), 'approved', 'pending')).status).toBe(200)
  expect((await review(idFor(b.submissionId), 'approved', 'pending')).status).toBe(200)
  expect((await publicRows()).map((row) => row.body)).toContain(b.body)
  expect((await request('/messages', 'POST', { ...a, body: 'changed' })).status).toBe(409)
})

test('thread replies require moderation, withdrawal hides descendants, owner badge is server-generated', async () => {
  const root = submission()

  await request('/messages', 'POST', root)
  const rootId = idFor(root.submissionId)

  expect((await request('/messages', 'POST', submission('reply', rootId))).status).toBe(404)
  await review(rootId, 'approved', 'pending')
  const reply = submission('reply', rootId)

  await request('/messages', 'POST', reply)
  const replyId = idFor(reply.submissionId)

  expect(await publicRows(`/messages/${rootId}/replies`)).toEqual([])
  await review(replyId, 'approved', 'pending')
  const nested = submission('nested', replyId)

  await request('/messages', 'POST', nested)
  const nestedId = idFor(nested.submissionId)

  await review(nestedId, 'approved', 'pending')
  expect(
    (
      await request(
        `/admin/messages/${replyId}/replies`,
        'POST',
        { body: 'Owner reply' },
        admin,
        SERVICE,
      )
    ).status,
  ).toBe(201)
  const owner = (await publicRows(`/messages/${rootId}/replies`)).find((row) => row.is_owner === 1)!

  expect(owner.body).toBe('Owner reply')
  expect(
    (
      await request(
        `/admin/messages/${owner.id}/body`,
        'PATCH',
        { body: 'Edited reply', expectedBody: owner.body },
        admin,
        SERVICE,
      )
    ).status,
  ).toBe(200)
  expect(
    (
      await request(
        `/admin/messages/${replyId}/body`,
        'PATCH',
        { body: 'Edited visitor', expectedBody: 'reply' },
        admin,
        SERVICE,
      )
    ).status,
  ).toBe(409)
  expect(
    (await publicRows(`/messages/${rootId}/replies`)).find((row) => row.id === owner.id)?.body,
  ).toBe('Edited reply')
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
  expect((await request('/messages', 'POST', { ...submission(), status: 'approved' })).status).toBe(
    400,
  )
  expect((await request('/messages', 'POST', { ...submission(), token: 'invalid' })).status).toBe(
    403,
  )
  expect(
    (await request('/messages', 'POST', { ...submission(), token: 'wrong-host' })).status,
  ).toBe(403)
  expect(
    (await request('/messages', 'POST', { ...submission(), token: 'wrong-action' })).status,
  ).toBe(403)
  const a = submission()

  await request('/messages', 'POST', a)
  expect((await request('/messages', 'POST', { ...submission(), token: a.token })).status).toBe(403)
  expect((await request('/messages', 'POST', submission('x'.repeat(40000)))).status).toBe(413)
  db.query('UPDATE daily_submissions SET count=1000').run()
  expect((await request('/messages', 'POST', submission())).status).toBe(429)
})

test('admin requires verified Access identity, correct audience, and same origin', async () => {
  expect((await request('/admin')).status).toBe(403)
  expect(
    (
      await request('/admin/messages', 'GET', undefined, {
        access: { aud: 'bad', getIdentity: async () => ({ email: 'owner@example.com' }) },
      } as ExecutionContext)
    ).status,
  ).toBe(403)
  expect(
    (
      await request('/admin/messages', 'GET', undefined, {
        access: { aud: 'test-admin', getIdentity: async () => ({ email: 'attacker@example.com' }) },
      } as ExecutionContext)
    ).status,
  ).toBe(403)
  const page = await request('/admin', 'GET', undefined, admin, SERVICE)

  expect(page.status).toBe(200)
  expect(page.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'")
  expect(
    (
      await request(
        `/admin/messages/${crypto.randomUUID()}`,
        'PATCH',
        { status: 'approved', expectedStatus: 'pending' },
        admin,
      )
    ).status,
  ).toBe(403)
  expect(
    (await request('/messages', 'POST', submission(), anonymous, 'https://evil.example')).status,
  ).toBe(403)
  const preflight = await request('/messages', 'OPTIONS')

  expect(preflight.status).toBe(204)
  expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
})

test('cursor pagination works with identical publication timestamps', async () => {
  const timestamp = new Date().toISOString()

  for (let i = 0; i < 24; i++)
    db.query(
      `INSERT INTO messages(id,name,body,status,submission_id,created_at,published_at) VALUES(?,?,?,'approved',?,?,?)`,
    ).run(crypto.randomUUID(), 'test', String(i), crypto.randomUUID(), timestamp, timestamp)

  const first = await (await request('/messages')).json()
  const second = await (
    await request('/messages?cursor=' + encodeURIComponent(first.nextCursor))
  ).json()

  expect(first.messages).toHaveLength(20)
  expect(second.messages).toHaveLength(4)
  expect(new Set([...first.messages, ...second.messages].map((row) => row.id)).size).toBe(24)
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

test('all administrative endpoints deny missing authentication, forged headers and cross-origin writes', async () => {
  const id = crypto.randomUUID()
  const routes = [
    ['/admin', 'GET', undefined],
    ['/admin/messages', 'GET', undefined],
    ['/admin/messages/' + id, 'PATCH', { status: 'approved', expectedStatus: 'pending' }],
    ['/admin/messages/' + id + '/replies', 'POST', { body: 'Owner' }],
    ['/admin/messages/' + id + '/body', 'PATCH', { body: 'Edited', expectedBody: 'Old' }],
  ] as const

  for (const [path, method, data] of routes) {
    const headers = {
      Origin: SERVICE,
      'Content-Type': 'application/json',
      'Cf-Access-Authenticated-User-Email': 'owner@example.com',
      'Cf-Access-Jwt-Assertion': 'forged',
    }
    const response = await worker.fetch(
      new Request(SERVICE + path, {
        method,
        headers,
        body: data === undefined ? undefined : JSON.stringify(data),
      }),
      env,
      anonymous,
    )

    expect(response.status).toBe(403)

    if (method !== 'GET')
      expect((await request(path, method, data, admin, ORIGIN)).status).toBe(403)
  }

  expect(db.query('SELECT count(*) AS n FROM messages').get()).toEqual({ n: 0 })
})

test('invalid parent and invalid cursor fail without partial writes', async () => {
  const parent = crypto.randomUUID()

  expect(
    (
      await request(
        '/admin/messages/' + parent + '/replies',
        'POST',
        { body: 'Owner' },
        admin,
        SERVICE,
      )
    ).status,
  ).toBe(404)
  expect((await request('/messages', 'POST', submission('Reply', parent))).status).toBe(404)
  expect(db.query('SELECT count(*) AS n FROM messages').get()).toEqual({ n: 0 })
  expect(db.query('SELECT count(*) AS n FROM owner_messages').get()).toEqual({ n: 0 })
  expect(db.query('SELECT count(*) AS n FROM verified_tokens').get()).toEqual({ n: 0 })
  const cursor = encodeURIComponent('2026-02-31T00:00:00.000Z|' + parent)

  expect((await request('/messages?cursor=' + cursor)).status).toBe(400)
})

test('Siteverify retries share an idempotency key, fresh tokens do not', async () => {
  const keys = new Map<string, string[]>()

  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
    const params = init?.body as URLSearchParams
    const token = params.get('response')!
    const key = params.get('idempotency_key')!

    keys.set(token, [...(keys.get(token) ?? []), key])

    return Response.json({
      success: true,
      hostname: 'portfolio.example.com',
      action: 'guestbook_submit',
    })
  }) as typeof fetch

  const a = submission()
  const responses = await Promise.all([
    request('/messages', 'POST', a),
    request('/messages', 'POST', a),
  ])

  expect(responses.map((response) => response.status)).toEqual([202, 202])
  expect(new Set(keys.get(a.token)).size).toBe(1)
  expect(keys.get(a.token)?.[0]).toMatch(/^[0-9a-f-]{36}$/)

  const b = submission()

  expect((await request('/messages', 'POST', b)).status).toBe(202)
  expect(keys.get(b.token)?.[0]).not.toBe(keys.get(a.token)?.[0])
  expect((await request('/messages', 'POST', { ...submission(), token: a.token })).status).toBe(403)
  expect(db.query('SELECT count(*) AS n FROM messages').get()).toEqual({ n: 2 })
})

test('Siteverify outages fail closed with a specific error and no writes', async () => {
  globalThis.fetch = (async () => {
    throw new Error('offline')
  }) as typeof fetch
  const response = await request('/messages', 'POST', submission())

  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ error: 'verification_unavailable' })
  expect(db.query('SELECT count(*) AS n FROM messages').get()).toEqual({ n: 0 })
})

const notificationToken = 'a'.repeat(64)

function notificationRequest(after: string, token?: string, method = 'GET', origin?: string) {
  const headers = new Headers()
  if (token) headers.set('Authorization', 'Bearer ' + token)
  if (origin) headers.set('Origin', origin)

  return worker.fetch(
    new Request(SERVICE + '/internal/notifications/pending?after=' + after, { method, headers }),
    env,
    anonymous,
  )
}

test('notification summary is disabled by default and requires its own secret', async () => {
  expect((await notificationRequest('0', notificationToken)).status).toBe(404)
  env.GUESTBOOK_NOTIFICATION_TOKEN = notificationToken

  expect((await notificationRequest('0')).status).toBe(401)
  expect((await notificationRequest('0', 'b'.repeat(64))).status).toBe(401)
  expect((await notificationRequest('0', notificationToken, 'POST')).status).toBe(405)
  expect((await notificationRequest('0', notificationToken, 'GET', ORIGIN)).status).toBe(403)
  expect((await notificationRequest('0%20OR%201=1', notificationToken)).status).toBe(400)
  expect((await notificationRequest('9007199254740992', notificationToken)).status).toBe(400)
  expect((await notificationRequest('0&after=1', notificationToken)).status).toBe(400)
  const response = await notificationRequest('0', notificationToken)
  expect(response.status).toBe(200)
  expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull()
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(await response.json()).toEqual({ pendingCount: 0, nextCursor: 0 })
  expect((await request('/admin/messages', 'GET', undefined, anonymous, SERVICE)).status).toBe(403)
})

test('notification cursor includes new roots and replies once and excludes moderated items', async () => {
  env.GUESTBOOK_NOTIFICATION_TOKEN = notificationToken
  const root = submission('Root')
  const pending = submission('Pending')
  const rejected = submission('Rejected')
  await Promise.all([
    request('/messages', 'POST', root),
    request('/messages', 'POST', pending),
    request('/messages', 'POST', rejected),
  ])
  const rootId = idFor(root.submissionId)
  await review(rootId, 'approved', 'pending')
  await review(idFor(rejected.submissionId), 'rejected', 'pending')
  const reply = submission('Reply', rootId)
  await request('/messages', 'POST', reply)

  const first = await (await notificationRequest('0', notificationToken)).json()
  expect(first).toEqual({ pendingCount: 2, nextCursor: 4 })

  const empty = await (
    await notificationRequest(String(first.nextCursor), notificationToken)
  ).json()
  expect(empty).toEqual({ pendingCount: 0, nextCursor: 4 })

  const fresh = submission('Fresh')
  await request('/messages', 'POST', fresh)
  await request('/messages', 'POST', fresh)
  const second = await (await notificationRequest('4', notificationToken)).json()
  expect(second).toEqual({ pendingCount: 1, nextCursor: 5 })

  // A replayed token must roll back the event together with the message.
  expect((await request('/messages', 'POST', { ...submission(), token: fresh.token })).status).toBe(
    403,
  )
  expect(await (await notificationRequest('5', notificationToken)).json()).toEqual({
    pendingCount: 0,
    nextCursor: 5,
  })
})

const rewardToken = 'c'.repeat(64)
const rewardBrowser = () => crypto.randomUUID()
const claim = (browserId: string, overrides: object = {}) => ({ browserId, email: 'visitor@example.com', body: 'A small favor.', token: 'reward-' + crypto.randomUUID(), ...overrides })
async function unlock(browserId: string) {
  for (const category of ['Anime', 'Gaming', 'Cinema']) {
    expect((await request('/reward/progress', 'POST', { browserId, category })).status).toBe(200)
  }
}
function privateReward(path: string, token?: string, payload?: object, origin?: string) {
  const headers = new Headers()
  if (token) headers.set('Authorization', 'Bearer ' + token)
  if (origin) headers.set('Origin', origin)
  if (payload) headers.set('Content-Type', 'application/json')
  return worker.fetch(new Request(SERVICE + '/internal/rewards/' + path, {
    method: payload ? 'POST' : 'GET', headers, body: payload ? JSON.stringify(payload) : undefined,
  }), env, anonymous)
}

test('reward requires distinct discoveries, a valid email, correct CAPTCHA, and one claim per browser', async () => {
  const browserId = rewardBrowser()
  const data = claim(browserId)
  expect((await request('/reward/redeem', 'POST', data)).status).toBe(503)
  env.REWARD_NOTIFICATION_TOKEN = rewardToken
  expect((await request('/reward/redeem', 'POST', data)).status).toBe(403)
  const preflight = await request('/reward/redeem', 'OPTIONS')
  expect(preflight.status).toBe(204)
  expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
  expect((await request('/reward/progress', 'POST', { browserId, category: 'Reward' })).status).toBe(400)
  expect((await request('/reward/progress', 'POST', { browserId, category: 'Anime' }, anonymous, 'https://evil.example')).status).toBe(403)
  for (let i = 0; i < 3; i++) await request('/reward/progress', 'POST', { browserId, category: 'Anime' })
  expect((await request('/reward/redeem', 'POST', data)).status).toBe(403)
  await unlock(browserId)
  expect(await (await request('/reward/progress', 'POST', { browserId })).json()).toEqual({ eligible: true, redeemed: false })
  expect((await request('/reward/redeem', 'POST', { ...data, email: 'not-an-email' })).status).toBe(400)
  expect((await request('/reward/redeem', 'POST', { ...data, body: 'x'.repeat(1501) })).status).toBe(400)
  expect((await request('/reward/redeem', 'POST', { ...data, token: 'wrong-action' })).status).toBe(403)
  expect((await request('/reward/redeem', 'POST', { ...data, token: 'invalid' })).status).toBe(403)
  const two = await Promise.all([request('/reward/redeem', 'POST', data), request('/reward/redeem', 'POST', data)])
  expect(two.map((r) => r.status)).toEqual([202, 202])
  expect((await request('/reward/redeem', 'POST', claim(browserId, { body: 'another favor' }))).status).toBe(202)
  expect(db.query('SELECT count(*) AS n FROM reward_claims').get()).toEqual({ n: 1 })
  expect(await (await request('/reward/progress', 'POST', { browserId })).json()).toEqual({ eligible: true, redeemed: true })
  const other = rewardBrowser()
  await unlock(other)
  expect((await request('/reward/redeem', 'POST', claim(other, { token: data.token }))).status).toBe(403)
  db.query('UPDATE reward_daily SET count=25').run()
  expect((await request('/reward/redeem', 'POST', claim(other))).status).toBe(429)
  expect(db.query('SELECT count(*) AS n FROM reward_claims').get()).toEqual({ n: 1 })
})

test('reward content is accessible only with its private token, acknowledgement erases PII and preserves redemption', async () => {
  const browserId = rewardBrowser()
  expect((await privateReward('pending', rewardToken)).status).toBe(404)
  env.REWARD_NOTIFICATION_TOKEN = rewardToken
  env.GUESTBOOK_NOTIFICATION_TOKEN = notificationToken
  await unlock(browserId)
  expect((await request('/reward/redeem', 'POST', claim(browserId))).status).toBe(202)
  expect((await privateReward('pending')).status).toBe(401)
  expect((await privateReward('pending', notificationToken)).status).toBe(401)
  expect((await privateReward('pending', rewardToken, undefined, ORIGIN)).status).toBe(403)
  expect((await notificationRequest('0', rewardToken)).status).toBe(401)
  expect((await request('/reward/progress', 'GET')).status).toBe(405)
  expect(await publicRows()).toEqual([])
  const response = await privateReward('pending', rewardToken)
  expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull()
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  const queue = await response.json()
  expect(queue.requests).toHaveLength(1)
  expect(queue.requests[0].email).toBe('visitor@example.com')
  expect(queue.requests[0].body).toBe('A small favor.')
  expect(Object.keys(queue.requests[0]).sort()).toEqual(['body', 'created_at', 'email', 'id'])
  expect((await privateReward('ack', notificationToken, { id: queue.requests[0].id })).status).toBe(401)
  expect((await privateReward('ack', rewardToken, { id: queue.requests[0].id })).status).toBe(200)
  expect((await privateReward('ack', rewardToken, { id: queue.requests[0].id })).status).toBe(200)
  expect(await (await privateReward('pending', rewardToken)).json()).toEqual({ requests: [] })
  expect(db.query('SELECT email, body FROM reward_claims').get()).toEqual({ email: null, body: null })
  expect(await (await request('/reward/progress', 'POST', { browserId })).json()).toEqual({ eligible: true, redeemed: true })
})

const published = '2026-12-25T23:19:00.000Z'
function addMessage(root: string | null, date: string | null, status = 'approved') {
  const id = crypto.randomUUID()
  db.query(`INSERT INTO messages(id,name,body,status,parent_id,root_id,submission_id,created_at,published_at)
    VALUES(?,?,?,?,?,?,?,?,?)`).run(id,'Teste','Resposta',status,root,root,crypto.randomUUID(),published,date)
  return id
}

test('NULL publication alone must not increment the public count', async () => {
  const root = addMessage(null, published)
  addMessage(root, null)
  expect(await publicRows('/messages/' + root + '/replies')).toEqual([])
  expect((await publicRows())[0].reply_count).toBe(0)
})

test('count follows publication, withdrawal of date and moderation status', async () => {
  const root = addMessage(null, published)
  const reply = addMessage(root, null)
  addMessage(root, published, 'pending')
  addMessage(root, published, 'rejected')
  const visible = addMessage(root, published)
  for (const date of [published, null]) {
    db.query('UPDATE messages SET published_at = ? WHERE id = ?').run(date, reply)
    const ids = (await publicRows('/messages/' + root + '/replies')).map(row => row.id)
    expect(ids.sort()).toEqual((date ? [visible, reply] : [visible]).sort())
    expect((await publicRows())[0].reply_count).toBe(ids.length)
  }
})

test('100+ and reply cursor on ties ignore undated rows', async () => {
  const root = addMessage(null, published)
  addMessage(root, null)
  const ids = Array.from({length:100}, () => addMessage(root, published))
  expect((await publicRows())[0].reply_count).toBe(100)
  ids.push(addMessage(root, published), addMessage(root, published))
  expect((await publicRows())[0].reply_count).toBe(101)
  const seen: string[] = []
  let cursor = ''
  for (const size of [20,20,20,20,20,2]) {
    const res = await request('/messages/' + root + '/replies' + cursor)
    expect(res.status).toBe(200)
    const page = await res.json()
    expect(page.messages).toHaveLength(size)
    seen.push(...page.messages.map((row: {id:string}) => row.id))
    cursor = page.nextCursor ? '?cursor=' + encodeURIComponent(page.nextCursor) : ''
  }
  expect(cursor).toBe('')
  expect(seen).toEqual(ids.sort())
})

async function visit(path: string, cursor?: string) {
  const response = await request(path + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''))
  expect(response.status).toBe(200)
  return await response.json() as { messages: {id:string, reply_count?: number}[], nextCursor: string | null }
}

test('live replies: approval, cascade across cursor and empty tail', async () => {
  const root = addMessage(null, published)
  const path = '/messages/' + root + '/replies'
  const ids = Array.from({length: 21}, () => addMessage(root, published)).sort()
  const boundary = ids[19]!
  const child = ids[20]!
  db.query('UPDATE messages SET parent_id=? WHERE id=?').run(boundary,child)
  const pending = addMessage(root, null, 'pending')
  const count = async () => (await visit('/messages')).messages[0]?.reply_count
  const first = await visit(path)
  expect(first.messages.map(m => m.id)).toEqual(ids.slice(0,20))
  expect(await count()).toBe(21)
  const cursor = first.nextCursor!
  expect(cursor).toBeTruthy()
  expect((await review(pending,'approved','pending')).status).toBe(200)
  expect((await visit(path,cursor)).messages.map(m=>m.id)).toEqual([child,pending])
  expect(await count()).toBe(22)
  expect((await review(boundary,'rejected','approved')).status).toBe(200)
  const tail = await visit(path,cursor)
  expect(tail.messages.map(m => m.id)).toEqual([pending])
  expect(tail.nextCursor).toBeNull()
  expect(await count()).toBe(20)
  const fresh = await visit(path)
  expect(fresh.messages.map(m=>m.id)).toEqual([...ids.slice(0,19),pending])
  expect(fresh.nextCursor).toBeNull()
  expect((await review(pending,'rejected','approved')).status).toBe(200)
  const empty = await visit(path,cursor)
  expect(empty.messages).toHaveLength(0)
  expect(empty.nextCursor).toBeNull()
  expect(await count()).toBe(19)
  expect((await visit(path)).messages.map(m=>m.id)).toEqual(ids.slice(0,19))
  expect((await review(root,'rejected','approved')).status).toBe(200)
  expect((await request(path+'?cursor='+encodeURIComponent(cursor))).status).toBe(404)
  expect(await publicRows()).toHaveLength(0)
})

test('live roots: new approval precedes the cursor and removed boundary stays usable',async()=>{
  const ids = Array.from({length:21},()=>addMessage(null,published)).sort().reverse()
  const pending = addMessage(null,null,'pending')
  const first = await visit('/messages')
  expect(first.messages.map(m=>m.id)).toEqual(ids.slice(0,20))
  expect((await review(pending,'approved','pending')).status).toBe(200)
  expect((await review(ids[19]!,'rejected','approved')).status).toBe(200)
  const tail = await visit('/messages',first.nextCursor!)
  expect(tail.messages.map(m=>m.id)).toEqual(ids.slice(20))
  const fresh = await visit('/messages')
  expect(fresh.messages.map(m=>m.id)).toEqual([pending,...ids.slice(0,19)])
  expect((await visit('/messages',fresh.nextCursor!)).messages).toEqual(tail.messages)
})
