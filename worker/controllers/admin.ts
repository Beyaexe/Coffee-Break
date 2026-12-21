import { adminPage } from '../admin'
import { cursor, error, isId, isStatus, json, readJson, text } from '../http'
import { editOwner, moderationList, replyAsOwner, review } from '../services/messages'
import { requireAdmin } from '../services/security'
import type { Env } from '../types'

export async function admin(request: Request, env: Env, ctx: ExecutionContext, url: URL) {
  // Every administrative route must pass Access before routing or reading data.
  await requireAdmin(env, ctx)

  if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin)
    error(403, 'origin_denied')

  if (request.method === 'GET' && /^\/admin\/?$/.test(url.pathname)) return adminPage()

  if (request.method === 'GET' && url.pathname === '/admin/messages') {
    const status = url.searchParams.get('status') ?? 'pending'

    if (!isStatus(status)) error(400, 'invalid_status')

    return json(await moderationList(env, status, cursor(url)))
  }

  const match = /^\/admin\/messages\/([^/]+)(\/replies|\/body)?$/.exec(url.pathname)

  if (!match || !isId(match[1])) error(404, 'not_found')

  const id = match[1]

  if (request.method === 'PATCH' && !match[2]) {
    const { status, expectedStatus } = await readJson(request, ['status', 'expectedStatus'])

    if (
      !isStatus(expectedStatus) ||
      (status !== 'approved' && status !== 'rejected') ||
      status === expectedStatus
    ) {
      error(400, 'invalid_status')
    }

    return json(await review(env, id, status, expectedStatus))
  }

  if (request.method === 'POST' && match[2] === '/replies') {
    const data = await readJson(request, ['body'])
    const body = text(data.body, 450, 16384)

    return json(await replyAsOwner(env, id, body), 201)
  }

  if (request.method === 'PATCH' && match[2] === '/body') {
    const data = await readJson(request, ['body', 'expectedBody'])
    const body = text(data.body, 450, 16384)

    if (typeof data.expectedBody !== 'string') error(400, 'invalid_text')

    return json(await editOwner(env, id, body, data.expectedBody))
  }

  error(404, 'not_found')
}
