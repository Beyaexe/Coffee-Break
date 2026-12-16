import { useEffect, useRef, useState } from 'react'
import type { Cafe } from './renderer.mjs'
import CoffeeBreak from './CoffeeBreak'

export default function Experience() {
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
        aria-label="Cafeteria 3D. Arraste para explorar ou use o Menu."
      />
      {message && (
        <div className="loading" role="status">
          <strong>Coffee Break</strong>
          <span>{message}</span>
          {failed && (
            <button onClick={() => location.reload()}>Tentar de novo</button>
          )}
        </div>
      )}
      {cafe && <CoffeeBreak cafe={cafe} section={section} />}
    </>
  )
}
