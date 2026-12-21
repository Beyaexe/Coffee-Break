import { admin } from './controllers/admin'
import { notifications } from './controllers/notifications'
import { publicMessages } from './controllers/messages'
import { cors, error, HttpError, json } from './http'
import { allowedOrigins } from './services/security'
import type { Env } from './types'

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const isAdmin = url.pathname === '/admin' || url.pathname.startsWith('/admin/')
    const isNotification = url.pathname === '/internal/notifications/pending'
    const origin = request.headers.get('Origin')
    const permitted =
      !isAdmin && !isNotification && origin !== null && allowedOrigins(env).has(origin)

    try {
      if (isAdmin) return await admin(request, env, ctx, url)
      if (isNotification) return await notifications(request, env, url)
      if (origin && !permitted) error(403, 'origin_denied')
      if (request.method === 'OPTIONS') {
        if (!permitted || !/^\/messages(?:\/[^/]+\/replies)?$/.test(url.pathname))
          error(403, 'origin_denied')

        return cors(
          new Response(null, {
            status: 204,
            headers: {
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type',
              'Access-Control-Max-Age': '3600',
            },
          }),
          origin,
        )
      }
      if (request.method === 'GET' && url.pathname === '/')
        return cors(json({ service: 'guestbook' }), origin)

      const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
      const limiter = request.method === 'POST' ? env.WRITE_LIMIT : env.READ_LIMIT

      if (!(await limiter.limit({ key: ip })).success) error(429, 'rate_limited')

      return cors(await publicMessages(request, env, url, permitted ? origin : null), origin)
    } catch (cause) {
      const known = cause instanceof HttpError

      if (!known) console.error('guestbook_request_failed')

      const response = json(
        { error: known ? cause.code : 'unavailable' },
        known ? cause.status : 503,
      )

      return isAdmin || isNotification ? response : cors(response, permitted ? origin : null)
    }
  },
} satisfies ExportedHandler<Env>
