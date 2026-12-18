import { useEffect, useRef, useState } from 'react'
import { musicRef } from './channels'
import { isMuted, onSoundChange, setBlocked } from './sound'
import type { Locale } from './profile'
import './radio.css'

const tracks = [
  { id: '001', name: 'Hey Jude · The Beatles' },
  { id: '002', name: "I'm a Believer · The Monkees" },
]
const labels = {
  'pt-BR': ['Tocar', 'Pausar', 'Próxima faixa', 'Fechar', 'Falha no áudio. Tente novamente.'],
  en: ['Play', 'Pause', 'Next track', 'Close', 'Audio failed. Try again.'],
  ja: ['再生', '一時停止', '次の曲', '閉じる', '再生できません。もう一度お試しください。'],
}

export default function NativeRadio({ ready, hidden, locale }: {
  ready: boolean, hidden: boolean, locale: Locale
}) {
  const [open, show] = useState(false)
  const [index, select] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [failed, fail] = useState(false)
  const started = useRef(false)
  const actions = useRef({ toggle() {}, next() {} })
  const t = labels[locale]

  useEffect(() => {
    const audio = musicRef.current!
    let current = 0
    let attempt = 0
    let waiting = false
    let firstGesture = false
    function play(retry = false) {
      const token = ++attempt
      waiting = false
      firstGesture = false
      fail(false)
      setBlocked(false)
      if (!audio.src || audio.error) {
        audio.src = 'https://pub-3c087c82dabd45e39e9eb9176ecc1efe.r2.dev/tracks/' + tracks[current].id + '.mp3'
      }
      audio.play().catch(error => {
        if (token !== attempt || error.name === 'AbortError') return
        if (error.name === 'NotAllowedError') {
          waiting = true
          firstGesture = retry
          setBlocked(true)
        } else fail(true)
      })
    }
    function next() {
      current = (current + 1) % tracks.length
      select(current)
      audio.removeAttribute('src')
      play()
    }
    function toggle() {
      if (audio.paused) play()
      else { ++attempt; audio.pause() }
    }
    actions.current = { toggle, next }
    function gesture(event: Event) {
      if (!firstGesture || isMuted() || !event.isTrusted ||
          (event.target instanceof Element && event.target.closest('.mute,.radio,.radio-launch'))) return
      if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return
      play()
    }
    const unsubscribe = onSoundChange(() => {
      if (!isMuted() && waiting) play()
    })
    const active = () => setPlaying(true)
    const paused = () => setPlaying(false)
    const error = () => { fail(true); paused() }
    const end = () => { if (current + 1 < tracks.length) next(); else paused() }
    audio.addEventListener('playing', active)
    audio.addEventListener('pause', paused)
    audio.addEventListener('ended', end)
    audio.addEventListener('error', error)
    document.addEventListener('click', gesture, true)
    document.addEventListener('keydown', gesture, true)
    function start() {
      if (started.current) return
      started.current = true
      if (isMuted()) waiting = true
      else play(true)
    }
    startRef.current = start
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
  const startRef = useRef(() => {})
  useEffect(() => { if (ready) startRef.current() }, [ready])

  if (!ready || hidden) return null
  if (!open) return <button className="radio-launch" onClick={() => show(true)}>
    {failed ? '⚠ ' : ''}Classic Radio</button>
  return <aside className="radio" aria-label="Classic Radio">
    <div><strong>Classic Radio</strong><button aria-label={t[3]} onClick={() => show(false)}>×</button></div>
    <footer><span role="status">{failed ? t[4] : tracks[index].name}</span>
      <button onClick={() => actions.current.toggle()}>{playing ? t[1] : t[0]}</button>
      <button aria-label={t[2]} onClick={() => actions.current.next()}>⏭</button>
    </footer>
  </aside>
}
