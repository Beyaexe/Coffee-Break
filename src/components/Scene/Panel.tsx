import Mute from './Mute'
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { copy, locales, type Locale } from './profile'
import './panel.css'

export default function Panel({
  page,
  title,
  locale,
  change,
  close,
  children,
}: {
  page: string | null
  title: string
  locale: Locale
  change: (lang: Locale) => void
  close: () => void
  children: ReactNode
}) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const t = copy[locale]

  useLayoutEffect(() => {
    const el = dialog.current!

    el.style.removeProperty('translate')
    el.style.removeProperty('margin-bottom')

    if (!page) {
      if (el.open) {
        el.close()
        document.querySelector<HTMLButtonElement>('.menu')?.focus({ preventScroll: true })
      }

      return
    }
    if (!el.open) el.showModal()

    el.scrollTop = 0
    heading.current?.focus({ preventScroll: true })
  }, [page])

  return (
    <dialog
      ref={dialog}
      className={
        page === 'Reward'
          ? 'reader reward-reader'
          : page === 'Projects'
          ? 'reader projects-reader'
          : page === 'Guestbook'
            ? 'reader guestbook-reader'
            : page && page !== 'DailySpecials'
              ? ['Anime', 'Gaming', 'Cinema'].includes(page)
                ? `reader little-things-reader ${page.toLowerCase()}-reader`
                : 'reader'
              : ''
      }
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="card">
        <header>
          <h1 ref={heading} tabIndex={-1} id={titleId}>
            {title}
          </h1>
          <select
            aria-label={t.language}
            value={locale}
            onChange={(e) => change(e.target.value as Locale)}
          >
            {locales.map((l, i) => (
              <option key={l} lang={l} value={l}>
                {['Português', 'Español', 'English', '日本語'][i]}
              </option>
            ))}
          </select>
          <Mute locale={locale} />
          <button onClick={close} aria-label={t.close}>
            ×
          </button>
        </header>
        {page && page !== 'DailySpecials' ? (
          <div
            key={page}
            className="reading-area"
            tabIndex={0}
            role="region"
            aria-labelledby={titleId}
          >
            {children}
          </div>
        ) : (
          children
        )}
      </div>
    </dialog>
  )
}
