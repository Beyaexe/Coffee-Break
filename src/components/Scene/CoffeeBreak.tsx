import { lazy, Suspense } from 'react'
import type { Cafe } from './renderer.mjs'
import Panel from './Panel'
import Resume from './Resume'
import LittleThings from './LittleThings'
import { getStory } from './littleThingsContent'
import { copy, ids, type Locale } from './profile'

const index = 'DailySpecials'
const Guestbook = lazy(() => import('./Guestbook'))

export default function CoffeeBreak({
  cafe,
  section,
  go,
  locale,
  change,
  eco,
  setEco,
}: {
  eco: boolean
  setEco: (value: boolean) => void
  cafe?: Cafe
  section: string | null
  go: (name: string | null) => void
  locale: Locale
  change: (lang: Locale) => void
}) {
  const t = copy[locale]
  const menu = section === index
  const page = section
  const story = getStory(page, locale)
  const close = () => go(null)

  return (
    <>
      <div className="dock" hidden={!!page}>
        {section && (
          <button className="back" onClick={() => close()} aria-label={t.back}>
            ←
          </button>
        )}
        {section && (
          <strong aria-live="polite">{t.labels[ids.findIndex((id) => id === section)]}</strong>
        )}
        <button className="menu" aria-haspopup="dialog" onClick={() => go(index)}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M7 2v4m5-4v4" />
          </svg>
          {t.menu}
        </button>
      </div>
      <Panel
        page={page}
        title={menu ? 'Coffee Break' : story?.title ?? t.labels[ids.findIndex((id) => id === page)]}
        locale={locale}
        change={change}
        close={close}
      >
        {menu ? (
          <>
            <nav aria-label={t.menu}>
              {ids.map((id, i) => (
                <button key={id} onClick={() => go(id)}>
                  {t.labels[i]}
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </nav>
            <footer>
              <button disabled={!cafe} onClick={() => cafe?.overview()}>
                {t.overview}
              </button>
              <button
                disabled={!cafe}
                aria-pressed={eco}
                onClick={() => {
                  cafe?.economy(!eco)
                  setEco(!eco)
                }}
              >
                {t.eco}
              </button>
            </footer>
          </>
        ) : story ? (
          <LittleThings story={story} locale={locale} />
        ) : page === 'Guestbook' ? (
          <Suspense fallback={<p role="status">{t.guestbookLoading}</p>}>
            <Guestbook locale={locale} />
          </Suspense>
        ) : (
          page && <Resume key={page} page={page} locale={locale} />
        )}
      </Panel>
    </>
  )
}
