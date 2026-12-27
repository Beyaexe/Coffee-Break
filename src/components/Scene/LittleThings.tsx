import type { Locale } from './profile'
import './little-things.css'

import type { Story } from './littleThingsContent'

const labels = {
  'pt-BR': ['Meu favorito', 'Nota pessoal'],
  'es-419': ['Mi favorito', 'Nota personal'],
  en: ['My Favorite', 'Personal Note'],
  ja: ['一番のお気に入り', '個人的なメモ'],
}

export default function LittleThings({ story, locale }: { story: Story; locale: Locale }) {
  const [favorites, note] = labels[locale]
  const noteParagraphs = typeof story.note === 'string' ? [story.note] : story.note
  return (
    <article className="little-story">
      <div className="story-intro">
        <span className="story-mark" aria-hidden="true">
          <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
            {story.category === 'Anime' ? (
              <><path d="M7 26c0-3 6-5 13-5s13 2 13 5-6 5-13 5-13-2-13-5Z"/><path d="M12 22v-5a8 8 0 0 1 16 0v5M12 19h16M6 12l3 1m22 0 3-1"/></>
            ) : story.category === 'Gaming' ? (
              <><path d="M12 13h16c3 0 5 2 6 6l2 7c1 4-3 6-6 3l-5-5H15l-5 5c-3 3-7 1-6-3l2-7c1-4 3-6 6-6Z"/><path d="M10 20h8m-4-4v8m12-5h.2m4 3h.2"/></>
            ) : (
              <><rect x="7" y="10" width="26" height="23" rx="3"/><path d="M7 17h26M14 10l4 7m7-7 4 7M17 22l7 3.5-7 3.5Z"/></>
            )}
          </svg>
        </span>
        <span className="story-subtitle">{story.subtitle}</span>
      </div>
      <div className="story-copy">
        {story.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
      <section className="story-favorites">
        <h2>{favorites}</h2>
        {story.category === 'Cinema' ? (
          story.favorites.map((line) => <p key={line}>{line}</p>)
        ) : (
          <ul>{story.favorites.map((work) => <li key={work}>{work}</li>)}</ul>
        )}
      </section>
      <aside className="story-note">
        <h2>{note}</h2>
        {noteParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </aside>
    </article>
  )
}
