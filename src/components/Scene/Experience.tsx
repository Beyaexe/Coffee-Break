import { bindMedia } from './sound'
import Period from './Period'
import { usePeriod } from './usePeriod'
import Radio from './Radio.tsx'
import Mute from './Mute'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Cafe, Phase } from './renderer.mjs'
import CoffeeBreak from './CoffeeBreak'
import { copy, locales, type Locale } from './profile'

function initialLanguage(): Locale {
  try { return locales.find(l => l === localStorage.getItem('coffee.language')) ?? 'pt-BR' }
  catch { return 'pt-BR' }
}

// Keep a failed tab from restarting both WebGL and a video decoder on retry.
const safeKey = 'coffee-break.graphics.safe'
function safeSession() {
  try { return sessionStorage.getItem(safeKey) === '1' } catch { return false }
}
function rememberSafe(value: boolean) {
  try {
    if (value) sessionStorage.setItem(safeKey, '1')
    else sessionStorage.removeItem(safeKey)
  } catch { /* React state still covers in-page recovery. */ }
}

type Failure = 'network' | 'init' | 'load' | 'gpu'
type View = Phase | 'recovering' | 'ready' | Failure

export default function Experience() {
  const [locale, change] = useState(initialLanguage)
  const t = copy[locale]
  useEffect(bindMedia, [])
  useEffect(() => {
    document.documentElement.lang = locale
    try { localStorage.setItem('coffee.language', locale) } catch { /* Session only */ }
  }, [locale])

  const canvas = useRef<HTMLCanvasElement>(null)
  const [cafe, setCafe] = useState<Cafe>()
  const period = usePeriod(cafe)
  const [section, setSection] = useState<string | null>(null)
  const [view, setView] = useState<View>('starting')
  const [safe, setSafe] = useState(safeSession)
  const [eco, setEco] = useState(safeSession)
  const changeEco = (value: boolean) => {
    setEco(value)
    if (!value) rememberSafe(false)
  }
  const resume = useEffectEvent((api: Cafe) => {
    api.economy(true)
    if (section) api.go(section)
  })

  useEffect(() => {
    const el = canvas.current!
    let attempt = new AbortController()
    let waiting = false
    let timer: number | undefined
    let recovered = false
    let stopped = false

    function protect() {
      rememberSafe(true)
      setSafe(true)
      setEco(true)
    }

    function fail(kind: Failure, error: unknown) {
      if (kind === 'gpu') protect()
      console.error('[Coffee Break]', kind, error)
      attempt.abort()
      setCafe(undefined)
      setView(kind)
    }

    function lost(event?: Event) {
      event?.preventDefault()
      if (stopped || waiting) return
      protect()
      waiting = true
      attempt.abort()
      setCafe(undefined)
      if (recovered) {
        stopped = true
        fail('gpu', 'Repeated WebGL loss')
        return
      }
      setView('recovering')
      timer = window.setTimeout(() => {
        if (waiting) {
          stopped = true
          fail('gpu', 'WebGL restoration timeout')
        }
      }, 12000)
    }

    async function start(rebuilding: boolean) {
      const { signal } = attempt
      let phase: string = 'starting'
      try {
        const { mountCafe } = await import('./renderer.mjs')
        signal.throwIfAborted()
        const reduced = rebuilding || safeSession()
        const api = await mountCafe(el, next => {
          phase = next
          if (!signal.aborted && !rebuilding) setView(next)
        }, setSection, signal, reduced)
        if (signal.aborted) return
        if (reduced) resume(api)
        setCafe(api)
        setView('ready')
      } catch (error) {
        if (signal.aborted) return
        const code = (error as {code?: string})?.code
        if (code === 'context-lost') return lost()
        const moduleFailure = error instanceof TypeError &&
          /dynamically imported|module script|importing a module/i.test(error.message)
        const kind = code === 'network' || moduleFailure ? 'network'
          : code === 'gpu' || phase === 'lighting' ? 'gpu'
          : phase === 'starting' ? 'init' : 'load'
        fail(kind, error)
      }
    }

    function restored() {
      if (!waiting || stopped) return
      waiting = false
      window.clearTimeout(timer)
      recovered = true
      attempt = new AbortController()
      setView('recovering')
      void start(true)
    }

    el.addEventListener('webglcontextlost', lost)
    el.addEventListener('webglcontextrestored', restored)
    void start(false)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      el.removeEventListener('webglcontextlost', lost)
      el.removeEventListener('webglcontextrestored', restored)
      attempt.abort()
    }
  }, [])

  const failed = ['network', 'init', 'load', 'gpu'].includes(view)
  return (
    <>
      <canvas ref={canvas} aria-label={t.canvas} />
      {view !== 'ready' && (
        <div className="loading" role="status" data-phase={view}>
          <strong>Coffee Break</strong>
          <span>{t.status[view]}</span>
          {failed && <button onClick={() => location.reload()}>{t.retry}</button>}
        </div>
      )}
      {view === 'ready' && (!section || section === 'Projects') && (
        <>
          <Period locale={locale} {...period} />
          <Mute locale={locale} />
        </>
      )}
      {view === 'ready' && cafe && <Radio cafe={cafe} autoOpen={!safe} locale={locale} hidden={!!section && section !== 'Projects'} />}
      {(cafe || failed || view === 'recovering') && (
        <CoffeeBreak cafe={cafe} section={section} locale={locale} change={change}
          eco={eco} setEco={changeEco} go={cafe ? cafe.go : setSection} />
      )}
    </>
  )
}
