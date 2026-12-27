import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Locale } from './profile'
import { feedbackProps, holdFormFocus } from './formFeedback'
import { guestbookCopy } from './guestbookCopy'
import { GuestbookError, submitMessage, turnstileSiteKey, type Message } from './guestbookApi'
import { loadTurnstile, widgetLanguage, type Turnstile } from './turnstile'
import { guestbookPalette } from '../../../shared/guestbookPalette'

const segmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined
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
  return (
    Boolean(value.trim()) &&
    (!segmenter || count(value, max) <= max) &&
    encoder.encode(value).length <= bytes
  )
}

type Failure =
  | 'sendFailed'
  | 'rateLimited'
  | 'invalidText'
  | 'parentUnavailable'
  | 'writeUnavailable'

export default function GuestbookComposer({
  locale,
  parent,
  focusOnOpen,
  close,
  received,
}: {
  locale: Locale
  parent: Message | null
  focusOnOpen: boolean
  close: () => void
  received: (focus: boolean) => void
}) {
  const t = guestbookCopy[locale]
  const hints = {
    'pt-BR': { shortenName: 'Encurte o nome para até 60 caracteres.', name: 'Nome de até 60 caracteres.', required: 'Preencha este campo com algo além de espaços.', shorten: 'Encurte a mensagem.' },
    'es-419': { shortenName: 'Acorta el nombre a 60 caracteres o menos.', name: 'Nombre de hasta 60 caracteres.', required: 'Escribe algo más que espacios en este campo.', shorten: 'Acorta el mensaje.' },
    en: { shortenName: 'Shorten the name to 60 characters or fewer.', name: 'Name up to 60 characters.', required: 'Enter more than just spaces.', shorten: 'Shorten the message.' },
    ja: { shortenName: '名前を60文字以内に短くしてください。', name: '名前は60文字以内です。', required: '空白以外の文字を入力してください。', shorten: 'メッセージを短くしてください。' },
  }[locale]
  const [name, setName] = useState('')
  const [nameColor, setNameColor] = useState(0)
  const [body, setBody] = useState('')
  const [token, setToken] = useState('')
  const [verificationFailed, failVerification] = useState(false)
  const [verificationDiagnostic, setVerificationDiagnostic] = useState('')
  const [verificationAttempt, retryVerification] = useState(0)
  const [focusResult, setFocusResult] = useState(false)
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState<Failure>()
  const [sendDiagnostic, setSendDiagnostic] = useState('')
  const host = useRef<HTMLDivElement>(null)
  const widget = useRef<{ api: Turnstile; id: string } | null>(null)
  const pending = useRef<AbortController | null>(null)
  const attempt = useRef<{ payload: string; id: string } | null>(null)

  useEffect(() => {
    let active = true
    let generation = 0
    let size: 'normal' | 'compact' | undefined
    let density = 0
    let densityQuery: MediaQueryList | undefined
    let observer: ResizeObserver | undefined
    let stopResize: (() => void) | undefined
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

    void loadTurnstile()
      .then((api) => {
        if (!active) return

        function renderWidget() {
          if (!active || pending.current || !element!.clientWidth) return

          const nextSize = element!.clientWidth >= 302 ? 'normal' : 'compact'
          const nextDensity = window.devicePixelRatio

          if (size === nextSize && density === nextDensity && widget.current) return

          removeWidget()
          size = nextSize
          density = nextDensity
          setToken('')
          failVerification(false)
          setVerificationDiagnostic('')
          const current = generation
          const currentWidget = () => active && current === generation
          let started = performance.now()
          const failed = (code: string) => {
            if (!currentWidget()) return

            window.clearTimeout(verificationTimer)
            setToken('')
            failVerification(true)
            const elapsed = Math.round((performance.now() - started) / 1000)

            setVerificationDiagnostic(`${code} · ${nextSize} · DPR ${nextDensity} · ${elapsed}s`)
          }
          const watchVerification = () => {
            window.clearTimeout(verificationTimer)
            started = performance.now()
            verificationTimer = window.setTimeout(() => failed('CLIENT-WATCHDOG'), 30000)
          }

          try {
            watchVerification()
            const id = api.render(element!, {
              sitekey: turnstileSiteKey,
              language: widgetLanguage(locale),
              action: 'guestbook_submit',
              theme: 'dark',
              size: nextSize,
              appearance: 'interaction-only',
              'response-field': false,
              callback(value) {
                if (!currentWidget()) return

                window.clearTimeout(verificationTimer)
                setToken(value)
                failVerification(false)
                setVerificationDiagnostic('')
              },
              'error-callback': (code) => {
                const raw = String(code)

                failed(/^\d{5,8}$/.test(raw) ? `CF-${raw}` : 'CF-UNKNOWN')
              },
              'expired-callback': () => {
                if (currentWidget()) {
                  setToken('')
                  failVerification(false)
                  setVerificationDiagnostic('')
                  watchVerification()
                }
              },
              'timeout-callback': () => failed('CF-TIMEOUT'),
            })

            widget.current = { api, id }
          } catch {
            failed('CLIENT-RENDER')
          }
        }

        function scheduleRender() {
          window.clearTimeout(resizeTimer)
          resizeTimer = window.setTimeout(renderWidget, 180)
        }

        function watchDensity() {
          densityQuery?.removeEventListener('change', onDensityChange)
          densityQuery = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
          densityQuery.addEventListener('change', onDensityChange)
        }

        function onDensityChange() {
          if (!active) return

          watchDensity()
          scheduleRender()
        }

        renderWidget()
        observer = new ResizeObserver(scheduleRender)
        observer.observe(element)
        watchDensity()
        window.addEventListener('resize', scheduleRender)
        stopResize = () => {
          window.removeEventListener('resize', scheduleRender)
          densityQuery?.removeEventListener('change', onDensityChange)
        }
      })
      .catch(() => {
        if (active) {
          failVerification(true)
          setVerificationDiagnostic('CLIENT-SCRIPT-LOAD')
        }
      })

    return () => {
      active = false
      observer?.disconnect()
      stopResize?.()
      window.clearTimeout(resizeTimer)
      removeWidget()
    }
  }, [locale, verificationAttempt])

  useEffect(() => () => pending.current?.abort('guestbook_closed'), [])

  const [nameBlurred, setNameBlurred] = useState(false)
  const [bodyBlurred, setBodyBlurred] = useState(false)
  const cleanName = name.trim().normalize('NFC')
  const cleanBody = body.trim().normalize('NFC')
  const nameValid = valid(cleanName, 60, 1024)
  const bodyValid = valid(cleanBody, 450, 16384)
  const bodyCount = count(cleanBody, 450)

  const nameError = !nameValid && (nameBlurred || name.length > 0)
  const bodyError = !bodyValid && (bodyBlurred || body.length > 0)

  function restartVerification() {
    setToken('')
    failVerification(false)
    setVerificationDiagnostic('')
    retryVerification((value) => value + 1)
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (pending.current || !nameValid || !bodyValid || !token) return

    const payload = JSON.stringify([cleanName, cleanBody, parent?.id ?? null, nameColor])

    if (attempt.current?.payload !== payload) attempt.current = { payload, id: crypto.randomUUID() }

    const controller = new AbortController()

    pending.current = controller
    const ownsFocus = holdFormFocus(event.currentTarget)
    setSending(true)
    setFocusResult(false)
    setFailure(undefined)
    setSendDiagnostic('')
    const timeout = window.setTimeout(() => controller.abort('timeout'), 15000)

    try {
      await submitMessage(
        {
          name: cleanName,
          ...(nameColor ? { nameColor } : {}),
          body: cleanBody,
          parentId: parent?.id,
          submissionId: attempt.current.id,
          token,
        },
        controller.signal,
      )

      if (!controller.signal.aborted) received(ownsFocus())
    } catch (error) {
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') return

      setFocusResult(ownsFocus())
      const code = error instanceof GuestbookError ? error.code : ''

      setSendDiagnostic(
        error instanceof GuestbookError
          ? `API-${error.status} · ${/^[a-z_]{1,50}$/.test(code) ? code : 'unknown'}`
          : controller.signal.aborted
            ? 'CLIENT-SEND-TIMEOUT'
            : 'CLIENT-NETWORK',
      )
      setFailure(
        code === 'rate_limited' || code === 'daily_limit'
          ? 'rateLimited'
          : code === 'parent_unavailable'
            ? 'parentUnavailable'
            : code === 'invalid_text' || code === 'text_too_long'
              ? 'invalidText'
              : code === 'submissions_unavailable'
                ? 'writeUnavailable'
                : 'sendFailed',
      )
      restartVerification()
    } finally {
      window.clearTimeout(timeout)

      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted || controller.signal.reason === 'timeout') setSending(false)
    }
  }

  return (
    <form
      className="guestbook-composer"
      tabIndex={-1}
      aria-label={sending ? t.sending : parent ? t.reply : t.write}
      onSubmit={send}
    >
      <h2>{parent ? `${t.replyingTo} ${parent.name}` : t.write}</h2>
      <p className="guestbook-hint">{t.moderation}</p>
      <label>
        {t.name}
        <input
          style={{ color: guestbookPalette[nameColor] }}
          autoFocus={focusOnOpen}
          autoComplete="nickname"
          placeholder={t.namePlaceholder}
          value={name}
          maxLength={1024}
          required
          disabled={sending}
          aria-invalid={nameError}
          aria-describedby="guestbook-name-hint"
          onBlur={() => setNameBlurred(true)}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <small id="guestbook-name-hint" className={nameError ? 'guestbook-limit' : 'guestbook-hint'} aria-live="polite">
        {nameError ? (cleanName ? hints.shortenName : hints.required) : hints.name}
      </small>
      <fieldset className="guestbook-colors" disabled={sending}>
        <legend className="guestbook-color-label">{t.nameColor}</legend>
        <div className="guestbook-swatches">
          {guestbookPalette.map((color, index) => (
            <label key={color} className="guestbook-swatch" title={t.colorNames[index]}>
              <input
                type="radio"
                name="guestbook-name-color"
                value={index}
                checked={nameColor === index}
                onChange={() => setNameColor(index)}
                aria-label={t.colorNames[index]}
              />
              <span style={{ backgroundColor: color }} aria-hidden="true" />
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        {t.message}
        <textarea
          rows={4}
          maxLength={16384}
          value={body}
          required
          disabled={sending}
          aria-invalid={bodyError}
          onBlur={() => setBodyBlurred(true)}
          aria-describedby="guestbook-count"
          onChange={(event) => setBody(event.target.value)}
        />
      </label>
      <small
        id="guestbook-count"
        className={bodyError ? 'guestbook-limit' : 'guestbook-count'}
      >
        {bodyCount > 450 ? '450+' : bodyCount} / 450
        <span aria-live="polite">{bodyError && ' · ' + (cleanBody ? hints.shorten : hints.required)}</span>
      </small>
      <div className="guestbook-verification" ref={host} aria-label={t.verificationLabel} />
      {verificationFailed ? (
        <div className="guestbook-verification-status">
          <span role="status">{t.verifyFailed}</span>
          {verificationDiagnostic && (
            <small className="guestbook-diagnostic">
              {t.diagnostic}: {verificationDiagnostic}
            </small>
          )}
          <button type="button" onClick={(event) => {
            event.currentTarget.form?.querySelector('textarea')?.focus()
            restartVerification()
          }}>
            {t.verifyRetry}
          </button>
        </div>
      ) : (
        !token &&
        !sending && (
          <p className="guestbook-hint" role="status">
            {t.verification}
          </p>
        )
      )}
      {failure && (
        <div className="guestbook-error" {...feedbackProps(focusResult, 'alert', 'guestbook-send-error')}>
          <p id="guestbook-send-error">{t[failure]}</p>
          {sendDiagnostic && (
            <small className="guestbook-diagnostic">
              {t.diagnostic}: {sendDiagnostic}
            </small>
          )}
        </div>
      )}
      <div className="guestbook-actions">
        <button type="button" disabled={sending} onClick={close}>
          {t.cancel}
        </button>
        <button
          type="submit"
          className="guestbook-primary"
          disabled={sending || !token || !nameValid || !bodyValid}
        >
          {sending ? t.sending : t.send}
        </button>
      </div>
    </form>
  )
}
