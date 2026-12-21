import { isGuestbookColor } from '../../shared/guestbookPalette'
import { cursor, error, isId, json, readJson, text } from '../http'
import { listReplies, listRoots, submit } from '../services/messages'
import type { Env } from '../types'

export async function publicMessages(request: Request, env: Env, url: URL, origin: string | null) {
  if (request.method === 'GET' && url.pathname === '/messages') {
    return json(await listRoots(env, cursor(url)))
  }

  const replies = /^\/messages\/([^/]+)\/replies$/.exec(url.pathname)

  if (request.method === 'GET' && replies && isId(replies[1])) {
    return json(await listReplies(env, cursor(url), replies[1]))
  }

  if (request.method === 'POST' && url.pathname === '/messages') {
    if (!origin) error(403, 'origin_denied')
    if (env.GUESTBOOK_WRITES !== 'enabled') error(503, 'submissions_unavailable')

    const data = await readJson(request, [
      'name',
      'body',
      'parentId',
      'submissionId',
      'token',
      'nameColor',
    ])
    const name = text(data.name, 60, 1024)
    const body = text(data.body, 450, 16384)
    const nameColor = data.nameColor === undefined ? 0 : data.nameColor
    const parent = data.parentId ?? null

    if (!isGuestbookColor(nameColor)) error(400, 'invalid_name_color')
    if (parent !== null && !isId(parent)) error(400, 'invalid_parent')
    if (
      !isId(data.submissionId) ||
      typeof data.token !== 'string' ||
      !data.token ||
      data.token.length > 2048
    ) {
      error(400, 'invalid_submission')
    }

    await submit(
      env,
      { name, body, parent, nameColor, submissionId: data.submissionId, token: data.token },
      origin,
      request.headers.get('CF-Connecting-IP'),
    )

    return json({ status: 'received' }, 202)
  }

  error(404, 'not_found')
}
