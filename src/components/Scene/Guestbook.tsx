import { useEffect, useRef, useState } from 'react'
import type { Locale } from './profile'
import { guestbookCopy } from './guestbookCopy'
import { getMessages, guestbookApi, turnstileSiteKey, GuestbookError, type Message, type MessagePage } from './guestbookApi'
import GuestbookComposer from './GuestbookComposer'
import './guestbook.css'

type Labels = typeof guestbookCopy['pt-BR']

function Note({message, locale, t, parent, children}: {
  message: Message; locale: Locale; t: Labels; parent?: Message; children?: React.ReactNode
}) {
  return <article className="guestbook-note">
    <div className="guestbook-note-meta">
      <strong>{message.name}{Boolean(message.is_owner) && <span className="guestbook-owner">{t.owner}</span>}</strong>
      <time dateTime={message.published_at}>{new Date(message.published_at).toLocaleDateString(locale)}</time>
    </div>
    {parent && <small className="guestbook-parent">{t.responding} {parent.name}</small>}
    <p className="guestbook-text">{message.body}</p>
    {children && <div className="guestbook-note-actions">{children}</div>}
  </article>
}

export default function Guestbook({locale}: {locale: Locale}) {
  const t = guestbookCopy[locale]
  const [root, setRoot] = useState<Message | null>(null)
  const [cursors, setCursors] = useState<Array<string | null>>([null])
  const [page, setPage] = useState<MessagePage | null>(null)
  const [failed, setFailed] = useState<false | 'load' | 'parent'>(false)
  const [revision, refresh] = useState(0)
  const [composer, setComposer] = useState<Message | null | undefined>(undefined)
  const [received, setReceived] = useState(false)
  const rootId = root?.id ?? null
  const visibleRoot = root && page ? page.root ?? root : null
  const cursor = cursors.at(-1) ?? null
  const canWrite = Boolean(guestbookApi && turnstileSiteKey)
  const composerAnchor = useRef<HTMLDivElement>(null)
  const listAnchor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!guestbookApi) return
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort('timeout'), 12000)
    void getMessages(rootId, cursor, controller.signal).then(data => {
      if (!controller.signal.aborted) setPage(data)
    }).catch(error => {
      if (!controller.signal.aborted || controller.signal.reason === 'timeout') {
        setFailed(error instanceof GuestbookError && error.code === 'parent_unavailable' ? 'parent' : 'load')
      }
    }).finally(() => window.clearTimeout(timeout))
    return () => { window.clearTimeout(timeout); controller.abort() }
  }, [rootId, cursor, revision])

  useEffect(() => {
    if (composer !== undefined) composerAnchor.current?.scrollIntoView({block: 'nearest'})
  }, [composer, visibleRoot])

  function resetPage() { setPage(null); setFailed(false) }
  function openThread(message: Message, reply = false) {
    resetPage(); setCursors([null]); setRoot(message); setReceived(false); setComposer(reply ? message : undefined)
  }
  function back() {
    resetPage(); setRoot(null); setCursors([null]); setComposer(undefined); setReceived(false)
  }
  function reload() {
    resetPage(); setReceived(false); refresh(value => value + 1)
  }
  function move(next: boolean) {
    if (next && !page?.nextCursor) return
    if (!next && cursors.length < 2) return
    resetPage()
    setCursors(next ? [...cursors, page!.nextCursor] : cursors.slice(0, -1))
    listAnchor.current?.scrollIntoView({block: 'start'})
  }
  function write(parent: Message | null) { setReceived(false); setComposer(parent) }

  if (!guestbookApi) return <div className="guestbook"><p role="status">{t.unavailable}</p></div>

  return <div className="guestbook">
    {root ? <div className="guestbook-toolbar"><button onClick={back}>← {t.back}</button><button onClick={reload} disabled={(!page && !failed) || composer !== undefined}>{t.refresh}</button></div>
      : <div className="guestbook-intro"><p>{t.welcome}</p><div className="guestbook-toolbar"><button className="guestbook-primary" disabled={!canWrite || composer !== undefined} onClick={() => write(null)}>{t.write}</button><button onClick={reload} disabled={(!page && !failed) || composer !== undefined}>{t.refresh}</button></div></div>}
    {!canWrite && <p className="guestbook-hint" role="status">{t.writeUnavailable}</p>}
    {visibleRoot && <Note message={visibleRoot} locale={locale} t={t}><button disabled={!canWrite || composer !== undefined} onClick={() => write(visibleRoot)}>{t.reply}</button></Note>}
    {received && <div role="status" className="guestbook-received">{t.received}</div>}
    {composer !== undefined && (!root || visibleRoot) && <div ref={composerAnchor}>
      <GuestbookComposer key={composer?.id ?? 'new'} locale={locale} parent={composer} close={() => setComposer(undefined)} received={() => { setComposer(undefined); setReceived(true) }}/>
    </div>}
    <div ref={listAnchor} className="guestbook-list" aria-busy={!page && !failed}>
      {root && <h2>{t.replies}</h2>}
      {failed ? <div role="alert" className="guestbook-state"><p>{failed === 'parent' ? t.parentUnavailable : t.failed}</p><button onClick={reload}>{t.retry}</button></div>
        : !page ? <p role="status" className="guestbook-state">{t.loading}</p>
        : page.messages.length === 0 ? <p className="guestbook-state">{root ? t.emptyThread : t.empty}</p>
        : page.messages.map(message => <Note key={message.id} message={message} locale={locale} t={t} parent={root ? message.parent_id === root.id ? visibleRoot ?? root : page.messages.find(item => item.id === message.parent_id) : undefined}>
          {root ? <button disabled={!canWrite || composer !== undefined} onClick={() => write(message)}>{t.reply}</button> : <>
            <button disabled={composer !== undefined} onClick={() => openThread(message)}>{t.replies} · {(message.reply_count ?? 0) > 100 ? '100+' : message.reply_count ?? 0}</button>
            <button disabled={!canWrite || composer !== undefined} onClick={() => openThread(message, true)}>{t.reply}</button>
          </>}
        </Note>)}
      {page && (cursors.length > 1 || page.nextCursor) && <div className="guestbook-pagination">
        <button disabled={cursors.length === 1 || composer !== undefined} onClick={() => move(false)}>← {t.previous}</button>
        <span>{t.page} {cursors.length}</span>
        <button disabled={!page.nextCursor || composer !== undefined} onClick={() => move(true)}>{t.next} →</button>
      </div>}
    </div>
  </div>
}
