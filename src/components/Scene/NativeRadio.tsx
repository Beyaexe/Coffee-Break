import { useEffect, useRef, useState } from 'react'
import { audioBase as base, musicRef } from './channels'
import { isMuted, onSoundChange, setBlocked } from './sound'
import type { Locale } from './profile'
import tracks from './playlist.json'
import { reorder } from './radioQueue'
import Mute from './Mute'
import './radio.css'

const labels = {
  'pt-BR': [
    'Tocar',
    'Pausar',
    'Próxima faixa',
    'Fechar',
    'Falha no áudio. Tente novamente.',
    'Faixa anterior',
    'Aleatório',
    'Fila',
    'Posição da música',
    'Abrir rádio',
    'Voltar ao player',
    'Abrir playlist',
    'Carregando…',
    'Rádio indisponível: endereço de mídia não configurado.',
  ],
  'es-419': [
    'Reproducir',
    'Pausar',
    'Siguiente pista',
    'Cerrar',
    'Error de audio. Inténtalo de nuevo.',
    'Pista anterior',
    'Aleatorio',
    'Cola de reproducción',
    'Posición de la canción',
    'Abrir la radio',
    'Volver al reproductor',
    'Abrir la lista de reproducción',
    'Cargando…',
    'Radio no disponible. Falta configurar la dirección de los archivos de audio.',
  ],
  en: [
    'Play',
    'Pause',
    'Next track',
    'Close',
    'Audio failed. Try again.',
    'Previous track',
    'Shuffle',
    'Queue',
    'Seek',
    'Open radio',
    'Back to player',
    'Open playlist',
    'Loading…',
    'Radio unavailable: media address is not configured.',
  ],
  ja: [
    '再生',
    '一時停止',
    '次の曲',
    '閉じる',
    '再生できません。もう一度お試しください。',
    '前の曲',
    'シャッフル',
    '再生キュー',
    '再生位置',
    'ラジオを開く',
    'プレーヤーに戻る',
    'プレイリストを開く',
    '読み込み中…',
    'ラジオを利用できません。メディアのURLが設定されていません。',
  ],
}
const paths = {
  play: 'M7 4l13 8-13 8Z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  next: 'M4 5l11 7-11 7zM17 5h2v14h-2z',
  prev: 'M20 5L9 12l11 7zM5 5h2v14H5z',
  shuffle: 'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3M15 8q1-2 3-2h3m-3-3 3 3-3 3',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  close: 'M6 6l12 12M18 6 6 18',
  link: 'M6 18 18 6M7 6h11v11',
  wave: 'M3 10v4M7.5 6v12M12 3v18M16.5 8v8M21 10v4',
}

function icon(name: keyof typeof paths) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={['play', 'pause', 'next', 'prev'].includes(name) ? 'currentColor' : 'none'}
    >
      <path d={paths[name]} />
    </svg>
  )
}

function time(s: number) {
  return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
}

function Progress({ duration, label }: { duration: number; label: string }) {
  const [pos, update] = useState(() => musicRef.current?.currentTime || 0)

  useEffect(() => {
    const audio = musicRef.current!
    const tick = () => update(audio.currentTime)

    audio.addEventListener('timeupdate', tick)

    return () => audio.removeEventListener('timeupdate', tick)
  }, [])

  return (
    <div className="tuning">
      <input
        type="range"
        min="0"
        max={duration}
        step=".1"
        value={pos}
        style={{ backgroundSize: Math.min(100, (pos / duration) * 100) + '% 3px, 100% 3px' }}
        aria-label={label}
        aria-valuetext={time(pos) + ' / ' + time(duration)}
        onChange={(e) => {
          const s = e.target.valueAsNumber

          musicRef.current!.currentTime = s
          update(s)
        }}
      />
      <div>
        <span>{time(pos)}</span>
        <span>{time(duration)}</span>
      </div>
    </div>
  )
}

export default function NativeRadio({
  ready,
  hidden,
  locale,
  focused,
  onReturn,
  onOpenChange,
}: {
  focused: boolean
  onReturn: () => void
  onOpenChange: (open: boolean) => void
  ready: boolean
  hidden: boolean
  locale: Locale
}) {
  const [bar, show] = useState(false)
  const open = bar || focused
  const launcher = useRef<HTMLButtonElement>(null)
  const focusAfterReturn = useRef(false)
  const close = () => {
    dialog.current?.close()
    focusAfterReturn.current = true
    show(false)
    setList(false)

    if (focused) onReturn()
  }
  const [list, setList] = useState(false)
  const [queue, setQueue] = useState(() =>
    reorder(
      tracks.map((_, i) => i),
      true,
    ),
  )
  const [cursor, setCursor] = useState(0)
  const [shuffle, setShuffle] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [failed, fail] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const actions = useRef({
    toggle() {},
    go(_pos: number, _pick?: boolean) {
      void _pos
      void _pick
    },
    mix() {},
    start() {},
  })
  const order = useRef(queue)
  const t = labels[locale]
  const station = locale === 'es-419' ? 'Radio clásica' : 'Classic Radio'
  const track = tracks[queue[cursor]]
  const visible = ready && !hidden

  useEffect(() => {
    onOpenChange(open && visible)
  }, [open, visible, onOpenChange])
  useEffect(() => {
    if (!base) return

    const audio = musicRef.current!

    audio.volume = 0.75
    let pos = 0,
      attempt = 0
    let waiting = false,
      firstGesture = false,
      started = false,
      random = true

    function play(retry = false) {
      const token = ++attempt

      waiting = false
      firstGesture = false
      fail(false)
      setBlocked(false)
      setLoading(true)
      const url = base + tracks[order.current[pos]].src
      // Replacing src aborts the old media request. Only indices stay in history.
      if (audio.getAttribute('src') !== url || audio.error) audio.src = url

      audio.play().catch((error) => {
        if (token !== attempt || error.name === 'AbortError') return

        setLoading(false)

        if (error.name === 'NotAllowedError') {
          waiting = true
          firstGesture = retry
          setBlocked(true)
        } else fail(true)
      })
    }

    function go(i: number, pick = false) {
      if (i < 0 || i >= tracks.length) return
      if (pick && i > pos + 1) {
        // Bring a requested song forward without discarding unheard tracks.
        const ids = [...order.current]

        ids.splice(pos + 1, 0, ...ids.splice(i, 1))
        order.current = ids
        setQueue(ids)
        i = pos + 1
      }

      pos = i
      setCursor(i)
      play()
    }

    function mix() {
      random = !random
      const ids = order.current

      order.current = [...ids.slice(0, pos + 1), ...reorder(ids.slice(pos + 1), random)]
      setQueue(order.current)
      setShuffle(random)
    }

    function toggle() {
      if (audio.paused) play()
      else {
        ++attempt
        audio.pause()
        setLoading(false)
      }
    }

    function start() {
      if (started) return

      started = true

      if (isMuted()) waiting = true
      else play(true)
    }

    actions.current = { toggle, go, mix, start }

    function gesture(event: Event) {
      if (
        !firstGesture ||
        isMuted() ||
        !event.isTrusted ||
        (event.target instanceof Element && event.target.closest('.mute,.station'))
      )
        return
      if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return

      play()
    }

    const unsubscribe = onSoundChange(() => {
      if (!isMuted() && waiting) play()
    })
    const active = () => {
      setPlaying(true)
      setLoading(false)
    }
    const paused = () => setPlaying(false)
    const error = () => {
      fail(true)
      setLoading(false)
      paused()
    }
    const end = () => {
      paused()
      go(pos + 1)
    }

    audio.addEventListener('playing', active)
    audio.addEventListener('pause', paused)
    audio.addEventListener('ended', end)
    audio.addEventListener('error', error)
    document.addEventListener('click', gesture, true)
    document.addEventListener('keydown', gesture, true)

    return () => {
      ++attempt
      unsubscribe()
      audio.removeEventListener('playing', active)
      audio.removeEventListener('pause', paused)
      audio.removeEventListener('ended', end)
      audio.removeEventListener('error', error)
      document.removeEventListener('click', gesture, true)
      document.removeEventListener('keydown', gesture, true)
    }
  }, [])
  useEffect(() => {
    if (ready) actions.current.start()
  }, [ready])
  useEffect(() => {
    if (focusAfterReturn.current && !open && visible) {
      // Wait for the scene panel to finish restoring its own focus.
      const frame = requestAnimationFrame(() => {
        focusAfterReturn.current = false
        if (!document.querySelector('dialog[open]')) launcher.current?.focus({ preventScroll: true })
      })

      return () => cancelAnimationFrame(frame)
    }
    const el = dialog.current

    if (!el || !open || !visible) return

    el.showModal()

    return () => el.close()
  }, [open, visible])
  useEffect(() => {
    if (list && open)
      dialog.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'center' })
  }, [list, open, cursor])

  if (!visible) return null

  const status = !base ? t[13] : failed ? t[4] : loading ? t[12] : track.title

  return (
    <>
      <button
        ref={launcher}
        className="radio-launch"
        aria-label={station + ' · ' + t[9] + ' · ' + status + (base ? ' · ' + track.artist : '')}
        aria-haspopup="dialog"
        onClick={() => {
          setList(false)
          show(true)
        }}
      >
        {icon(playing ? 'wave' : 'play')}
        <span>
          <b>{station}</b>
          <small>{status}</small>
        </span>
      </button>
      {open && (
        <dialog
          className={focused ? 'station tuned' : 'station'}
          ref={dialog}
          aria-labelledby="station-title"
          onCancel={(e) => {
            e.preventDefault()
            close()
          }}
          onKeyDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              const b = e.currentTarget.getBoundingClientRect()

              if (
                e.clientX < b.left ||
                e.clientX > b.right ||
                e.clientY < b.top ||
                e.clientY > b.bottom
              )
                close()
            }
          }}
        >
          <div className="station-head">
            <h2 id="station-title">Coffee Break Radio</h2>
            <button aria-label={t[3]} onClick={close}>
              {icon('close')}
            </button>
          </div>
          {!base ? (
            <div className="station-body">
              <p role="status">{status}</p>
            </div>
          ) : (
            <div className="station-body">
              <div className="station-name">
                {list ? t[7] : station} · {cursor + 1} / {queue.length}
              </div>
              {list ? (
                <div className="station-list">
                  {queue.map((id, i) => (
                    <button
                      key={id}
                      aria-current={i === cursor}
                      onClick={() => {
                        if (i !== cursor) actions.current.go(i, true)

                        setList(false)
                        dialog.current?.querySelector<HTMLButtonElement>('.list-switch')?.focus()
                      }}
                    >
                      <span>{i + 1}</span>
                      <span>
                        {tracks[id].title}
                        <small>{tracks[id].artist}</small>
                      </span>
                      <small>{time(tracks[id].duration)}</small>
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <div className="sleeve">
                    {icon('wave')}
                    <img
                      key={track.id}
                      src={base + track.cover}
                      alt=""
                      decoding="async"
                      onError={(e) => (e.currentTarget.hidden = true)}
                    />
                  </div>
                  <div className="station-song" aria-live="polite">
                    <strong>{track.title}</strong>
                    <span>{track.artist}</span>
                  </div>
                </>
              )}
              <Progress key={track.id} duration={track.duration} label={t[8]} />
              {(loading || failed) && <small role="status">{status}</small>}
              <div className="transport">
                <button
                  aria-label={t[6]}
                  title={t[6]}
                  aria-pressed={shuffle}
                  onClick={() => actions.current.mix()}
                >
                  {icon('shuffle')}
                </button>
                <button
                  aria-label={t[5]}
                  disabled={!cursor}
                  onClick={() => actions.current.go(cursor - 1)}
                >
                  {icon('prev')}
                </button>
                <button
                  className="station-play"
                  aria-label={t[playing || loading ? 1 : 0]}
                  onClick={() => actions.current.toggle()}
                >
                  {icon(playing || loading ? 'pause' : 'play')}
                </button>
                <button
                  aria-label={t[2]}
                  disabled={cursor === queue.length - 1}
                  onClick={() => actions.current.go(cursor + 1)}
                >
                  {icon('next')}
                </button>
                <button
                  className="list-switch"
                  aria-label={t[list ? 10 : 7]}
                  aria-expanded={list}
                  onClick={() => setList(!list)}
                >
                  {icon('list')}
                </button>
              </div>
            </div>
          )}
          <div className="station-foot">
            <Mute locale={locale} />
            {base && (
              <span>
                <i data-live={playing} /> {locale === 'es-419' ? 'AL AIRE' : 'ON AIR'} · 87.5 FM
              </span>
            )}
            <a
              aria-label={t[11]}
              title={t[11]}
              href="https://music.youtube.com/playlist?list=PLYcMfEx1O5bCqQrbSKg396YgjFjIVRl0D"
              target="_blank"
              rel="noreferrer"
            >
              {icon('link')}
            </a>
          </div>
        </dialog>
      )}
    </>
  )
}
