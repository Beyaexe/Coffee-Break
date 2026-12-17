import { useEffect, useRef, useState } from 'react'
import type { Cafe } from './renderer.mjs'
import CoffeeBreak from './CoffeeBreak'

import {copy,locales,type Locale} from './profile'

function initialLanguage():Locale {
  try {return locales.find(l=>l===localStorage.getItem('coffee.language'))??'pt-BR'}
  catch {return 'pt-BR'}
}

export default function Experience() {
  const [locale,change]=useState(initialLanguage)
  const t=copy[locale]
  useEffect(()=>{
    document.documentElement.lang=locale
    try {localStorage.setItem('coffee.language',locale)} catch { /* Session only */ }
  },[locale])
  const canvas = useRef<HTMLCanvasElement>(null)
  const [cafe, setCafe] = useState<Cafe>()
  const [section, setSection] = useState<string | null>(null)
  const [message, setMessage] = useState('Preparando a cafeteria…')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function start() {
      const { mountCafe } = await import('./renderer.mjs')
      if (signal.aborted) return
      const api = await mountCafe(
        canvas.current!,
        setMessage,
        setSection,
        signal,
      )
      if (!signal.aborted) {
        setCafe(api)
        setMessage('')
      }
    }
    start().catch((error) => {
      if (signal.aborted) return
      console.error(error)
      controller.abort()
      setFailed(true)
      setMessage(
        'Não foi possível abrir a cena. Verifique a conexão e o suporte a WebGL 2.',
      )
    })
    return () => controller.abort()
  }, [])

  return (
    <>
      <canvas
        ref={canvas}
        aria-label={t.canvas}
      />
      {message && (
        <div className="loading" role="status">
          <strong>Coffee Break</strong>
          <span>{t.status[failed?4:copy['pt-BR'].status.indexOf(message)]??message}</span>
          {failed && (
            <button onClick={() => location.reload()}>{t.retry}</button>
          )}
        </div>
      )}
      {(cafe || failed) && (
        <CoffeeBreak
          cafe={cafe}
          section={section}
          locale={locale}
          change={change}
          go={cafe ? cafe.go : setSection}
        />
      )}
    </>
  )
}
