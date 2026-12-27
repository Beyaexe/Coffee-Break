import { useSyncExternalStore } from 'react'
import type { Locale } from './profile'
import { soundOff, onIndicator, toggleMute } from './sound'
import './mute.css'

const labels = {
  'pt-BR': ['Silenciar todos os sons', 'Ativar sons'],
  'es-419': ['Silenciar todos los sonidos', 'Activar el sonido'],
  en: ['Mute all sounds', 'Unmute'],
  ja: ['すべての音を消す', 'ミュートを解除'],
}

export default function Mute({ locale }: { locale: Locale }) {
  const muted = useSyncExternalStore(onIndicator, soundOff)
  const label = labels[locale][muted ? 1 : 0]

  return (
    <button
      type="button"
      className="mute"
      title={label}
      aria-label={label}
      data-muted={muted}
      onClick={toggleMute}
    >
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 9h4l5-4v14l-5-4H3Z" />
        <path d={muted ? 'm16 9 6 6m0-6-6 6' : 'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14'} />
      </svg>
    </button>
  )
}
