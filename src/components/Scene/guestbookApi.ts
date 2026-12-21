export type Message = {
  id: string
  name: string
  name_color?: number
  body: string
  parent_id: string | null
  root_id: string | null
  created_at: string
  published_at: string
  is_owner: number
  reply_count?: number
}

export type MessagePage = { messages: Message[]; nextCursor: string | null; root?: Message }
export type Submission = { name: string; nameColor?: number; body: string; parentId?: string; submissionId: string; token: string }

function apiBase() {
  try {
    const url = new URL(import.meta.env.VITE_GUESTBOOK_API_URL?.trim() || '')
    const local = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return ''
    if (url.username || url.password || url.search || url.hash) return ''
    return url.href.replace(/\/+$/, '')
  } catch { return '' }
}

export const guestbookApi = apiBase()
export const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() || ''

export class GuestbookError extends Error {
  readonly code: string
  readonly status: number
  constructor(code: string, status: number) { super(code); this.code = code; this.status = status }
}

async function request(path: string, options: RequestInit) {
  if (!guestbookApi) throw new GuestbookError('unavailable', 503)
  const response = await fetch(guestbookApi + path, {
    ...options, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new GuestbookError(data?.error || 'unavailable', response.status)
  return data
}

export async function getMessages(root: string | null, cursor: string | null, signal: AbortSignal): Promise<MessagePage> {
  const path = root ? `/messages/${encodeURIComponent(root)}/replies` : '/messages'
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''
  const data = await request(path + query, { signal })
  if (!data || !Array.isArray(data.messages) || data.messages.length > 20 ||
      (data.nextCursor !== null && typeof data.nextCursor !== 'string')) throw new GuestbookError('unavailable', 503)
  return data as MessagePage
}

export async function submitMessage(data: Submission, signal: AbortSignal) {
  const result = await request('/messages', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal,
  })
  if (result?.status !== 'received') throw new GuestbookError('unavailable', 503)
}
