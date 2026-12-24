import './diagnostic.css'
import Period from './Period'
import { usePeriod } from './usePeriod'
import NativeRadio from './NativeRadio'
import Mute from './Mute'
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Cafe, Phase } from './renderer.mjs'
import CoffeeBreak from './CoffeeBreak'
import DiscoveryCounter from './DiscoveryCounter'
import Reward from './Reward'
import { synchronizeReward } from './rewardApi'
import { initialDiscoveries, storeDiscoveries } from './storyDiscovery'
import { isStory, storyCategories } from './littleThingsContent'
import { copy, locales, type Locale } from './profile'

function initialLanguage(): Locale {
  try {
    return locales.find((l) => l === localStorage.getItem('coffee.language')) ?? 'pt-BR'
  } catch {
    return 'pt-BR'
  }
}

// Keep a failed tab from restarting both WebGL and a video decoder on retry.
const reportKey = 'coffee-break.last-failure'

function previousReport(): string[] {
  try {
    const data = JSON.parse(sessionStorage.getItem(reportKey) ?? 'null')

    if (data && Date.now() - data.time < 1800000 && Array.isArray(data.lines))
      return data.lines.slice(0, 2)
  } catch {
    /* Storage can be unavailable in private browsing. */
  }

  return []
}

const safeKey = 'coffee-break.graphics.safe'

function safeSession() {
  try {
    return sessionStorage.getItem(safeKey) === '1'
  } catch {
    return false
  }
}

function rememberSafe(value: boolean) {
  try {
    if (value) sessionStorage.setItem(safeKey, '1')
    else sessionStorage.removeItem(safeKey)
  } catch {
    /* React state still covers in-page recovery. */
  }
}

type Failure = 'network' | 'init' | 'load' | 'gpu'

type View = Phase | 'recovering' | 'ready' | Failure

export default function Experience({ onReady }: { onReady: (ready: boolean) => void }) {
  const [locale, change] = useState(initialLanguage)
  const t = copy[locale]

  useEffect(() => {
    document.documentElement.lang = locale

    try {
      localStorage.setItem('coffee.language', locale)
    } catch {
      /* Session only */
    }
  }, [locale])

  const canvas = useRef<HTMLCanvasElement>(null)
  const [cafe, setCafe] = useState<Cafe>()
  const period = usePeriod(cafe)
  const [section, setSection] = useState<string | null>(null)
  const [radioModal, setRadioModal] = useState(false)
  const [discoveries, setDiscoveries] = useState(initialDiscoveries)
  const [rewardOpen, setRewardOpen] = useState(false)
  const markRedeemed = useCallback(() => setDiscoveries((previous) => previous.redeemed ? previous : { ...previous, redeemed: true }), [])

  useEffect(() => storeDiscoveries(discoveries), [discoveries])

  const { browserId, found, redeemed } = discoveries
  useEffect(() => {
    if (!found.length || redeemed) return
    const controller = new AbortController()
    void synchronizeReward(browserId, found, controller.signal).catch(() => {
      // Discovery remains available offline. The reward retries synchronization on open.
    })
    return () => controller.abort()
  }, [browserId, found, redeemed])

  function navigate(name: string | null) {
    if (cafe) cafe.go(name)
    else setSection(name)

    if (!name && isStory(section) && discoveries.found.length === storyCategories.length && !discoveries.reward) {
      setDiscoveries((previous) => ({ ...previous, reward: true }))
      setRewardOpen(true)
    }
  }

  useEffect(() => {
    cafe?.rainModal(Boolean(section) || radioModal || rewardOpen)
  }, [cafe, section, radioModal, rewardOpen])
  const [view, setView] = useState<View>('starting')

  useEffect(() => {
    onReady(view === 'ready')
  }, [view, onReady])
  const [diagnostic, setDiagnostic] = useState<string[]>([])
  const [eco, setEco] = useState(safeSession)
  const [generation, setGeneration] = useState(0)
  const changeEco = (value: boolean) => {
    setEco(value)

    if (!value) rememberSafe(false)
    // A recovery context cannot change its antialiasing or model in place.
    if (!value && canvas.current?.dataset.model === 'coffee-break-safe') {
      setCafe(undefined)
      setView('starting')
      setGeneration((current) => current + 1)
      return
    }
    cafe?.economy(value)
  }
  const resume = useEffectEvent((api: Cafe, reduced: boolean) => {
    if (reduced) api.economy(true)

    if (section) api.go(section)
  })

  useEffect(() => {
    const el = canvas.current!
    let attempt = new AbortController()
    let waiting = false
    let timer: number | undefined
    let recovered = false
    let stopped = false

    let phase: string = 'starting'
    let target = 'overview'
    let history = previousReport()

    function record(reason: string, error?: unknown) {
      const model = el.dataset.model ?? 'init'
      const radio = document.querySelector('audio')?.paused ? 'paused' : 'active'
      const detail =
        error instanceof Error
          ? [error.message, error.cause instanceof Error && error.cause.message]
              .filter(Boolean)
              .join(' · ')
          : String(error || '')
      const clean = detail.replace(/https?:\/\/[^\s]+/g, '[URL]').slice(0, 160)
      const lines = [
        new Date().toTimeString().slice(0, 8) + ' · ' + reason,
        clean,
        [phase, el.dataset.boot, target, el.dataset.frame, el.dataset.zoom].filter(Boolean).join(' · '),
        model + ' · ' + el.width + '×' + el.height + ' · R2 ' + radio,
      ]

      history = [lines.filter(Boolean).join('\n'), ...history].slice(0, 3)
      setDiagnostic(history)

      try {
        const time = Date.now()
        sessionStorage.setItem(reportKey, JSON.stringify({ time, lines: history }))
        // Preserve just the last technical summary across tabs, without URLs.
        localStorage.setItem(reportKey, JSON.stringify({
          time, reason, phase, stage: el.dataset.boot, model, width: el.width, height: el.height,
          frame: el.dataset.frame, zoom: el.dataset.zoom,
        }))
      } catch {
        /* In memory only. */
      }
    }

    function protect() {
      rememberSafe(true)
      setEco(true)
    }

    function fail(kind: Failure, error: unknown) {
      if (kind === 'gpu') protect()
      if (!waiting) record(kind, error)

      setSection(null)
      console.error('[Coffee Break]', kind, error)
      attempt.abort()
      setCafe(undefined)
      setView(kind)
    }

    function lost(event?: Event) {
      event?.preventDefault()

      if (stopped || waiting) return

      record(
        recovered ? 'WebGL · loss-2' : 'WebGL · loss-1',
        (event as WebGLContextEvent | undefined)?.statusMessage || 'webglcontextlost',
      )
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
          record('timeout', 'WebGL restore > 12 s')
          fail('gpu', 'WebGL restoration timeout')
        }
      }, 12000)
    }

    async function start(rebuilding: boolean) {
      const { signal } = attempt

      phase = 'starting'
      el.dataset.boot = 'module'
      delete el.dataset.frame
      delete el.dataset.zoom

      try {
        const { mountCafe } = await import('./renderer.mjs')

        signal.throwIfAborted()
        const reduced = rebuilding || (generation === 0 && safeSession())
        const api = await mountCafe(
          el,
          (next) => {
            phase = next

            if (!signal.aborted && !rebuilding) setView(next)
          },
          (name) => {
            target = name ?? 'overview'
            setSection(name)
            if (isStory(name)) {
              setDiscoveries((previous) => previous.found.includes(name)
                ? previous
                : { ...previous, found: [...previous.found, name] })
            }
          },
          signal,
          reduced,
          (error) => {
            if (signal.aborted) return
            if ((error as { code?: string })?.code === 'context-lost') lost()
            else fail('gpu', error)
          },
        )

        if (signal.aborted) return
        if (reduced || generation > 0) resume(api, reduced)

        phase = 'ready'
        setCafe(api)
        setView('ready')
      } catch (error) {
        if (signal.aborted) return

        const code = (error as { code?: string })?.code

        if (code === 'context-lost') return lost()

        const moduleFailure =
          error instanceof TypeError &&
          /dynamically imported|module script|importing a module/i.test(error.message)
        const kind =
          code === 'network' || moduleFailure
            ? 'network'
            : code === 'gpu' || phase === 'lighting'
              ? 'gpu'
              : phase === 'starting'
                ? 'init'
                : 'load'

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
  }, [generation])

  const failed = ['network', 'init', 'load', 'gpu'].includes(view)

  return (
    <>
      <canvas key={generation} ref={canvas} aria-label={t.canvas} />
      {view !== 'ready' && (
        <div className={failed || view === 'recovering' ? 'loading shelter' : 'loading'} role="status" data-phase={view}>
          <div className="notice">
            <strong>Coffee Break</strong>
            <span>{t.status[view]}</span>
            {failed && diagnostic.length > 0 && (
              <details className="crash-log">
                <summary>
                  {locale === 'pt-BR' ? 'Diagnóstico' : locale === 'ja' ? '診断' : 'Diagnostics'} ·
                  CB-04
                </summary>
                {view === 'gpu' && diagnostic[0].includes('webglcontextlost') && (
                  <p>
                    {locale === 'pt-BR'
                      ? 'O navegador perdeu o contexto gráfico e não informou a causa.'
                      : locale === 'ja'
                        ? '描画コンテキストが失われました。原因は不明です。'
                        : 'Graphics context lost. The browser did not report a cause.'}
                  </p>
                )}
                {diagnostic.map((entry, i) => (
                  <pre key={i}>{entry}</pre>
                ))}
              </details>
            )}
            {failed && <button onClick={() => location.reload()}>{t.retry}</button>}
          </div>
        </div>
      )}
      {view === 'ready' && !section && !rewardOpen && (
        <>
          <Period locale={locale} {...period} />
          <Mute locale={locale} />
        </>
      )}
      <NativeRadio
        ready={view === 'ready'}
        locale={locale}
        focused={section === 'CoffeeBreak_Radio'}
        onOpenChange={setRadioModal}
        onReturn={() => cafe?.go(null)}
        hidden={rewardOpen || (!!section && section !== 'CoffeeBreak_Radio')}
      />
      {(cafe || failed || view === 'recovering') && (
        <CoffeeBreak
          cafe={cafe}
          section={section === 'CoffeeBreak_Radio' ? null : section}
          locale={locale}
          change={change}
          eco={eco}
          setEco={changeEco}
          go={navigate}
        />
      )}
      {view === 'ready' && !section && !radioModal && !rewardOpen && discoveries.found.length > 0 && (
        <DiscoveryCounter
          progress={discoveries}
          locale={locale}
          onReward={() => setRewardOpen(true)}
          onToggle={() => setDiscoveries((previous) => ({ ...previous, minimized: !previous.minimized }))}
        />
      )}
      {!section && rewardOpen && (
        <Reward locale={locale} change={change} close={() => setRewardOpen(false)}
          progress={discoveries} onRedeemed={markRedeemed}
        />
      )}
    </>
  )
}
