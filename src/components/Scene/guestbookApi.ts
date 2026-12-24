import { isGuestbookColor } from '../../../shared/guestbookPalette'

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

export type Submission = {
  name: string
  nameColor?: number
  body: string
  parentId?: string
  submissionId: string
  token: string
}

function apiBase() {
  try {
    const url = new URL(import.meta.env.VITE_GUESTBOOK_API_URL?.trim() || '')
    const local = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)

    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return ''
    if (url.username || url.password || url.search || url.hash) return ''

    return url.href.replace(/\/+$/, '')
  } catch {
    return ''
  }
}

export const guestbookApi = apiBase()
export const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() || ''

export class GuestbookError extends Error {
  readonly code: string
  readonly status: number

  constructor(code: string, status: number) {
    super(code)
    this.code = code
    this.status = status
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isMessage(value: unknown): value is Message {
  if (!isRecord(value)) return false

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.body === 'string' &&
    (value.parent_id === null || typeof value.parent_id === 'string') &&
    (value.root_id === null || typeof value.root_id === 'string') &&
    typeof value.created_at === 'string' &&
    typeof value.published_at === 'string' &&
    Number.isFinite(Date.parse(value.published_at)) &&
    (value.is_owner === 0 || value.is_owner === 1) &&
    (value.name_color === undefined || isGuestbookColor(value.name_color)) &&
    (value.reply_count === undefined ||
      (typeof value.reply_count === 'number' &&
        Number.isInteger(value.reply_count) &&
        value.reply_count >= 0 &&
        value.reply_count <= 101))
  )
}

export async function request(path: string, options: RequestInit): Promise<unknown> {
  if (!guestbookApi) throw new GuestbookError('unavailable', 503)

  const response = await fetch(guestbookApi + path, {
    ...options,
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
  })
  const data: unknown = await response.json().catch(() => null)

  if (!response.ok)
    throw new GuestbookError(
      isRecord(data) && typeof data.error === 'string' ? data.error : 'unavailable',
      response.status,
    )

  return data
}

export async function getMessages(
  root: string | null,
  cursor: string | null,
  signal: AbortSignal,
): Promise<MessagePage> {
  const path = root ? `/messages/${encodeURIComponent(root)}/replies` : '/messages'
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''
  const data = await request(path + query, { signal })

  if (
    !isRecord(data) ||
    !Array.isArray(data.messages) ||
    data.messages.length > 20 ||
    !data.messages.every(isMessage) ||
    (data.nextCursor !== null && typeof data.nextCursor !== 'string')
  ) {
    throw new GuestbookError('unavailable', 503)
  }

  const messages = data.messages
  const nextCursor = data.nextCursor

  if (root !== null) {
    if (
      !isMessage(data.root) ||
      data.root.id !== root ||
      data.root.parent_id !== null ||
      messages.some((message) => message.root_id !== root || message.parent_id === null)
    ) {
      throw new GuestbookError('unavailable', 503)
    }

    return { messages, nextCursor, root: data.root }
  }

  if (messages.some((message) => message.parent_id !== null))
    throw new GuestbookError('unavailable', 503)

  return { messages, nextCursor }
}

export async function submitMessage(data: Submission, signal: AbortSignal) {
  const result = await request('/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal,
  })

  if (!isRecord(result) || result.status !== 'received')
    throw new GuestbookError('unavailable', 503)
}
