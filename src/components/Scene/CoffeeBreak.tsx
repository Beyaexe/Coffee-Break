import { useEffect, useRef, useState } from 'react'
import type { Cafe } from './renderer.mjs'

const sections = [
  ['About', 'Sobre mim'],
  ['Experience', 'Experiência'],
  ['Education', 'Formação'],
  ['Skills', 'Habilidades'],
  ['Languages', 'Idiomas'],
  ['Projects', 'Projetos'],
  ['Contact', 'Contato'],
]
const index = 'DailySpecials'

export default function CoffeeBreak({
  cafe,
  section,
}: {
  cafe: Cafe
  section: string | null
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [eco, setEco] = useState(false)
  const menu = section === index
  const visited = useRef(false)
  useEffect(() => {
    const el = dialog.current!
    if (section) visited.current = true
    if (menu) el.showModal()
    else {
      el.close()
      if (visited.current) trigger.current?.focus({ preventScroll: true })
    }
    const back = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && section && !menu) cafe.go(null)
    }
    window.addEventListener('keydown', back)
    return () => window.removeEventListener('keydown', back)
  }, [cafe, menu, section])

  return (
    <>
      <div className="dock" hidden={menu}>
        {section && (
          <button
            className="back"
            onClick={() => cafe.go(null)}
            aria-label="Voltar à vista anterior"
          >
            ←
          </button>
        )}
        {section && (
          <strong aria-live="polite">
            {sections.find(([key]) => key === section)?.[1]}
          </strong>
        )}
        <button
          ref={trigger}
          className="menu"
          aria-haspopup="dialog"
          onClick={() => cafe.go(index)}
        >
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
          Menu
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="brand"
        onCancel={(e) => {
          e.preventDefault()
          cafe.go(null)
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) cafe.go(null)
        }}
      >
        <div className="card">
          <header>
            <h1 id="brand">Coffee Break</h1>
            <button onClick={() => cafe.go(null)} aria-label="Fechar menu">
              ×
            </button>
          </header>
          <nav aria-label="Seções">
            {sections.map(([id, label]) => (
              <button key={id} onClick={() => cafe.go(id)}>
                {label}
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </nav>
          <footer>
            <button onClick={() => cafe.overview()}>Vista geral</button>
            <button
              aria-pressed={eco}
              onClick={() => {
                cafe.economy(!eco)
                setEco(!eco)
              }}
            >
              Econômico
            </button>
          </footer>
        </div>
      </dialog>
    </>
  )
}
