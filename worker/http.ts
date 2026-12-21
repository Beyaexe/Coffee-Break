import type { Status } from './types'

const maxRequestBytes = 32 * 1024
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const statuses = ['pending', 'approved', 'rejected'] as const
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const encoder = new TextEncoder()

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code)
  }
}

export function error(status: number, code: string): never {
  throw new HttpError(status, code)
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}

export function cors(response: Response, origin: string | null) {
  const headers = new Headers(response.headers)

  headers.append('Vary', 'Origin')

  if (origin) headers.set('Access-Control-Allow-Origin', origin)

  return new Response(response.body, { status: response.status, headers })
}

export function isId(value: unknown): value is string {
  return typeof value === 'string' && uuid.test(value)
}

export function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && statuses.includes(value as Status)
}

export function text(value: unknown, max: number, bytes: number): string {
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

export async function readJson(
  request: Request,
  fields: string[],
): Promise<Record<string, unknown>> {
  if (
    request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json'
  )
    error(415, 'json_required')

  const length = request.headers.get('Content-Length')

  if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxRequestBytes))
    error(413, 'body_too_large')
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

    if (
      !data ||
      typeof data !== 'object' ||
      Array.isArray(data) ||
      Object.keys(data).some((key) => !fields.includes(key))
    )
      error(400, 'invalid_fields')

    return data as Record<string, unknown>
  } catch (cause) {
    if (cause instanceof HttpError) throw cause

    error(400, 'invalid_json')
  } finally {
    reader.releaseLock()
  }
}

export function cursor(url: URL): [string | null, string | null] {
  const value = url.searchParams.get('cursor')

  if (value === null) return [null, null]

  const [date, id, extra] = value.split('|')

  if (
    !date ||
    !isId(id) ||
    extra !== undefined ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString() !== date
  )
    error(400, 'invalid_cursor')

  return [date, id]
}
