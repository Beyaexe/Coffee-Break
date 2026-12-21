import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Locale } from './profile'
import { guestbookCopy } from './guestbookCopy'
import { GuestbookError, submitMessage, turnstileSiteKey, type Message } from './guestbookApi'
import { loadTurnstile, type Turnstile } from './turnstile'

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : undefined
const encoder = new TextEncoder()

function count(value: string, max: number) {
  if (!segmenter) return Math.min(Array.from(value).length, max + 1)
  let length = 0
  for (const segment of segmenter.segment(value)) {
    if (segment.segment && ++length > max) break
  }
  return length
}

function valid(value: string, max: number, bytes: number) {
  return Boolean(value.trim()) && (!segmenter || count(value, max) <= max) && encoder.encode(value).length <= bytes
}

type Failure = 'sendFailed' | 'rateLimited' | 'invalidText' | 'parentUnavailable' | 'writeUnavailable'

export default function GuestbookComposer({locale, parent, close, received}: {
  locale: Locale; parent: Message | null; close: () => void; received: () => void
}) {
  const t = guestbookCopy[locale]
  const [name, setName] = useState('')
  const [body, setBody] = useState('')
  const [token, setToken] = useState('')
  const [verificationFailed, failVerification] = useState(false)
  const [verificationAttempt, retryVerification] = useState(0)
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState<Failure>()
  const host = useRef<HTMLDivElement>(null)
  const widget = useRef<{api: Turnstile; id: string} | null>(null)
  const pending = useRef<AbortController | null>(null)
  const attempt = useRef<{payload: string; id: string} | null>(null)

  useEffect(() => {
    let active = true
    let generation = 0
    let size: 'normal' | 'compact' | undefined
    let observer: ResizeObserver | undefined
    let resizeTimer: number | undefined
    let verificationTimer: number | undefined
    const element = host.current
    if (!element) return

    function removeWidget() {
      generation++
      window.clearTimeout(verificationTimer)
      if (widget.current) widget.current.api.remove(widget.current.id)
      widget.current = null
    }

    void loadTurnstile().then(api => {
      if (!active) return
      function renderWidget() {
        if (!active || pending.current || !element!.clientWidth) return
        const nextSize = element!.clientWidth >= 302 ? 'normal' : 'compact'
        if (size === nextSize && widget.current) return
        removeWidget()
        size = nextSize
        setToken('')
        failVerification(false)
        const current = generation
        const currentWidget = () => active && current === generation
        const failed = () => {
          if (!currentWidget()) return
          window.clearTimeout(verificationTimer)
          setToken('')
          failVerification(true)
        }
        const watchVerification = () => {
          window.clearTimeout(verificationTimer)
          verificationTimer = window.setTimeout(failed, 30000)
        }
        try {
          const id = api.render(element!, {
            sitekey: turnstileSiteKey, action: 'guestbook_submit', theme: 'dark', size: nextSize,
            appearance: 'interaction-only', 'response-field': false,
            callback(value) {
              if (!currentWidget()) return
              window.clearTimeout(verificationTimer)
              setToken(value)
              failVerification(false)
            },
            'error-callback': failed,
            'expired-callback': () => { if (currentWidget()) { setToken(''); watchVerification() } },
            'timeout-callback': failed,
          })
          widget.current = {api, id}
          watchVerification()
        } catch { failed() }
      }
      renderWidget()
      observer = new ResizeObserver(() => {
        window.clearTimeout(resizeTimer)
        resizeTimer = window.setTimeout(renderWidget, 180)
      })
      observer.observe(element)
    }).catch(() => { if (active) failVerification(true) })
    return () => {
      active = false
      observer?.disconnect()
      window.clearTimeout(resizeTimer)
      removeWidget()
    }
  }, [verificationAttempt])

  useEffect(() => () => pending.current?.abort(), [])

  const cleanName = name.trim().normalize('NFC')
  const cleanBody = body.trim().normalize('NFC')
  const nameValid = valid(cleanName, 60, 1024)
  const bodyValid = valid(cleanBody, 450, 16384)
  const bodyCount = count(cleanBody, 450)

  function restartVerification() {
    setToken('')
    failVerification(false)
    retryVerification(value => value + 1)
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || !nameValid || !bodyValid || !token) return
    const payload = JSON.stringify([cleanName, cleanBody, parent?.id ?? null])
    if (attempt.current?.payload !== payload) attempt.current = {payload, id: crypto.randomUUID()}
    const controller = new AbortController()
    pending.current = controller
    setSending(true)
    setFailure(undefined)
    const timeout = window.setTimeout(() => controller.abort('timeout'), 15000)
    try {
      await submitMessage({name: cleanName, body: cleanBody, parentId: parent?.id, submissionId: attempt.current.id, token}, controller.signal)
      if (!controller.signal.aborted) received()
    } catch (error) {
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') return
      const code = error instanceof GuestbookError ? error.code : ''
      setFailure(code === 'rate_limited' || code === 'daily_limit' ? 'rateLimited'
        : code === 'parent_unavailable' ? 'parentUnavailable'
        : code === 'invalid_text' || code === 'text_too_long' ? 'invalidText'
        : code === 'submissions_unavailable' ? 'writeUnavailable' : 'sendFailed')
      restartVerification()
    } finally {
      window.clearTimeout(timeout)
      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted || controller.signal.reason === 'timeout') setSending(false)
    }
  }

  return <form className="guestbook-composer" onSubmit={send}>
    <h2>{parent ? `${t.replyingTo} ${parent.name}` : t.write}</h2>
    <p className="guestbook-hint">{t.moderation}</p>
    <label>{t.name}
      <input autoComplete="nickname" placeholder={t.namePlaceholder} value={name} maxLength={1024} required disabled={sending}
        aria-invalid={name.length > 0 && !nameValid} onChange={event => setName(event.target.value)} />
    </label>
    <label>{t.message}
      <textarea rows={4} maxLength={16384} value={body} required disabled={sending}
        aria-invalid={body.length > 0 && !bodyValid} aria-describedby="guestbook-count" onChange={event => setBody(event.target.value)} />
    </label>
    <small id="guestbook-count" className={bodyCount > 450 && segmenter ? 'guestbook-limit' : 'guestbook-count'}>{bodyCount > 450 ? '450+' : bodyCount} / 450</small>
    <div className="guestbook-verification" ref={host} aria-label={t.verificationLabel} />
    {verificationFailed ? <div className="guestbook-verification-status"><span role="status">{t.verifyFailed}</span><button type="button" onClick={restartVerification}>{t.verifyRetry}</button></div>
      : !token && !sending && <p className="guestbook-hint" role="status">{t.verification}</p>}
    {failure && <p role="alert" className="guestbook-error">{t[failure]}</p>}
    <div className="guestbook-actions">
      <button type="button" disabled={sending} onClick={close}>{t.cancel}</button>
      <button type="submit" className="guestbook-primary" disabled={sending || !token || !nameValid || !bodyValid}>{sending ? t.sending : t.send}</button>
    </div>
  </form>
}
