import { useEffect, useMemo, useRef, useState } from 'react'
import type { Locale } from './profile'
import { guestbookCopy } from './guestbookCopy'
import {
  getMessages,
  guestbookApi,
  turnstileSiteKey,
  GuestbookError,
  type Message,
  type MessagePage,
} from './guestbookApi'
import GuestbookComposer from './GuestbookComposer'
import { feedbackProps } from './formFeedback'
import { guestbookNameColor } from '../../../shared/guestbookPalette'
import './guestbook.css'

type Labels = (typeof guestbookCopy)['pt-BR']

function Note({
  message,
  formatPublishedAt,
  t,
  parent,
  children,
}: {
  message: Message
  formatPublishedAt: (publishedAt: string) => string
  t: Labels
  parent?: Message
  children?: React.ReactNode
}) {
  return (
    <article className="guestbook-note">
      <div className="guestbook-note-meta">
        <strong style={{ color: guestbookNameColor(message.name_color) }}>
          {message.name}
          {Boolean(message.is_owner) && <span className="guestbook-owner">{t.owner}</span>}
        </strong>
        <time dateTime={message.published_at}>
          {formatPublishedAt(message.published_at)}
        </time>
      </div>
      {parent && (
        <small className="guestbook-parent">
          {t.responding} {parent.name}
        </small>
      )}
      <p className="guestbook-text">{message.body}</p>
      {children && <div className="guestbook-note-actions">{children}</div>}
    </article>
  )
}

export default function Guestbook({ locale }: { locale: Locale }) {
  const t = guestbookCopy[locale]
  const formatPublishedAt = useMemo(() => {
    const date = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
    const time = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })

    return (publishedAt: string) => {
      const published = new Date(publishedAt)
      return `${date.format(published)} ${time.format(published)}`
    }
  }, [locale])
  const [root, setRoot] = useState<Message | null>(null)
  const [cursors, setCursors] = useState<Array<string | null>>([null])
  const [page, setPage] = useState<MessagePage | null>(null)
  const [failed, setFailed] = useState<false | 'load' | 'parent'>(false)
  const [revision, refresh] = useState(0)
  const [composer, setComposer] = useState<Message | null | undefined>(undefined)
  const [received, setReceived] = useState(false)
  const rootId = root?.id ?? null
  const visibleRoot = root && page ? (page.root ?? root) : null
  const cursor = cursors.at(-1) ?? null
  const canWrite = Boolean(guestbookApi && turnstileSiteKey)
  const [focusComposer, setFocusComposer] = useState(false)
  const [focusReceipt, setFocusReceipt] = useState(false)
  const opener = useRef<HTMLButtonElement | null>(null)
  const rootReply = useRef<HTMLButtonElement>(null)
  const listAnchor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!guestbookApi) return

    const controller = new AbortController()
    let active = true
    let settled = false
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort('guestbook_timeout')
    }, 12000)

    async function load() {
      try {
        const data = await getMessages(rootId, cursor, controller.signal)

        if (active && !controller.signal.aborted) {
          setFocusComposer(document.activeElement === listAnchor.current)
          setPage(data)
        }
      } catch (error) {
        if (active && (!controller.signal.aborted || timedOut)) {
          setFailed(
            error instanceof GuestbookError && error.code === 'parent_unavailable'
              ? 'parent'
              : 'load',
          )
        }
      } finally {
        settled = true
        window.clearTimeout(timeout)
      }
    }

    void load()

    return () => {
      active = false
      window.clearTimeout(timeout)

      if (!settled) controller.abort('guestbook_closed')
    }
  }, [rootId, cursor, revision])

  function cancelWrite() {
    const button = opener.current
    setComposer(undefined)
    requestAnimationFrame(() => {
      const target = button?.isConnected ? button : rootReply.current
      if (target && document.activeElement === document.body) target.focus()
    })
  }

  function resetPage() {
    listAnchor.current?.focus({ preventScroll: true })
    setPage(null)
    setFailed(false)
  }

  function openThread(message: Message, reply = false) {
    resetPage()
    setCursors([null])
    setRoot(message)
    setReceived(false)
    setComposer(reply ? message : undefined)
  }

  function back() {
    resetPage()
    setRoot(null)
    setCursors([null])
    setComposer(undefined)
    setReceived(false)
  }

  function reload() {
    resetPage()
    setReceived(false)
    refresh((value) => value + 1)
  }

  function move(next: boolean) {
    if (next && !page?.nextCursor) return
    if (!next && cursors.length < 2) return

    resetPage()
    setCursors(next ? [...cursors, page!.nextCursor] : cursors.slice(0, -1))
    listAnchor.current?.scrollIntoView({ block: 'start' })
  }

  function write(parent: Message | null, button: HTMLButtonElement) {
    opener.current = button
    setReceived(false)
    setFocusComposer(true)
    setComposer(parent)
  }

  if (!guestbookApi)
    return (
      <div className="guestbook">
        <p role="status">{t.unavailable}</p>
      </div>
    )

  return (
    <div className="guestbook">
      {root ? (
        <div className="guestbook-toolbar">
          <button onClick={back}>← {t.back}</button>
          <button onClick={reload} disabled={(!page && !failed) || composer !== undefined}>
            {t.refresh}
          </button>
        </div>
      ) : (
        <div className="guestbook-intro">
          <p>{t.welcome}</p>
          <div className="guestbook-toolbar">
            <button
              className="guestbook-primary"
              disabled={!canWrite || composer !== undefined}
              onClick={(e) => write(null, e.currentTarget)}
            >
              {t.write}
            </button>
            <button onClick={reload} disabled={(!page && !failed) || composer !== undefined}>
              {t.refresh}
            </button>
          </div>
        </div>
      )}
      {!canWrite && (
        <p className="guestbook-hint" role="status">
          {t.writeUnavailable}
        </p>
      )}
      {visibleRoot && (
        <Note message={visibleRoot} formatPublishedAt={formatPublishedAt} t={t}>
          <button
            ref={rootReply}
            disabled={!canWrite || composer !== undefined}
            onClick={(e) => write(visibleRoot, e.currentTarget)}
          >
            {t.reply}
          </button>
        </Note>
      )}
      {received && (
        <div className="guestbook-received" {...feedbackProps(focusReceipt, 'status', 'guestbook-confirmation')}>
          <span id="guestbook-confirmation">{t.received}</span>
        </div>
      )}
      {composer !== undefined && (!root || visibleRoot) && (
        <GuestbookComposer
          key={composer?.id ?? 'new'}
          locale={locale}
          parent={composer}
          focusOnOpen={focusComposer}
          close={cancelWrite}
          received={(focus) => {
            setFocusReceipt(focus)
            setComposer(undefined)
            setReceived(true)
          }}
        />
      )}
      <div role="status" className="guestbook-announcement" aria-atomic="true">
        {page && t.pageSummary(cursors.length, page.messages.length)}
      </div>
      <div
        ref={listAnchor}
        tabIndex={-1}
        className="guestbook-list"
        aria-busy={!page && !failed}
      >
        {root && <h2>{t.replies}</h2>}
        {failed ? (
          <div role="alert" className="guestbook-state">
            <p>{failed === 'parent' ? t.parentUnavailable : t.failed}</p>
            <button onClick={reload}>{t.retry}</button>
          </div>
        ) : !page ? (
          <p role="status" className="guestbook-state">
            {t.loading}
          </p>
        ) : page.messages.length === 0 ? (
          <p className="guestbook-state">
            {cursors.length > 1 ? t.emptyPage : root ? t.emptyThread : t.empty}
          </p>
        ) : (
          page.messages.map((message) => (
            <Note
              key={message.id}
              message={message}
              formatPublishedAt={formatPublishedAt}
              t={t}
              parent={
                root
                  ? message.parent_id === root.id
                    ? (visibleRoot ?? root)
                    : page.messages.find((item) => item.id === message.parent_id)
                  : undefined
              }
            >
              {root ? (
                <button
                  disabled={!canWrite || composer !== undefined}
                  onClick={(e) => write(message, e.currentTarget)}
                >
                  {t.reply}
                </button>
              ) : (
                <>
                  <button disabled={composer !== undefined} onClick={() => openThread(message)}>
                    {t.replies} ·{' '}
                    {(message.reply_count ?? 0) > 100 ? '100+' : (message.reply_count ?? 0)}
                  </button>
                  <button
                    disabled={!canWrite || composer !== undefined}
                    onClick={(e) => {
                      opener.current = e.currentTarget
                      openThread(message, true)
                    }}
                  >
                    {t.reply}
                  </button>
                </>
              )}
            </Note>
          ))
        )}
        {page && (cursors.length > 1 || page.nextCursor) && (
          <div className="guestbook-pagination">
            <button
              disabled={cursors.length === 1 || composer !== undefined}
              onClick={() => move(false)}
            >
              ← {t.previous}
            </button>
            <span>
              {t.page} {cursors.length}
            </span>
            <button
              disabled={!page.nextCursor || composer !== undefined}
              onClick={() => move(true)}
            >
              {t.next} →
            </button>
          </div>
        )}
      </div>
      {canWrite && (
        <p className="guestbook-privacy">
          {t.privacyNotice.before}
          <a
            href="https://www.cloudflare.com/privacypolicy/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.privacyNotice.privacy}
          </a>
          {t.privacyNotice.between}
          <a
            href="https://www.cloudflare.com/website-terms/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.privacyNotice.terms}
          </a>
          {t.privacyNotice.after}{' '}
          <a
            href="https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.privacyNotice.addendum}
          </a>
          .
        </p>
      )}
    </div>
  )
}
