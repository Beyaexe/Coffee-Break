import { createRef } from 'react'

// Stable across scene recovery, camera changes and dialog unmounts.
function configuredAudioBase(): string {
  const value = import.meta.env.VITE_RADIO_BASE?.trim()

  if (!value) return ''
  try {
    const url = new URL(value)
    const local = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)

    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return ''
    if (url.username || url.password || url.search || url.hash) return ''

    return url.href.replace(/\/+$/, '') + '/'
  } catch {
    return ''
  }
}

export const audioBase = configuredAudioBase()

export const musicRef = createRef<HTMLAudioElement>()
export const weatherRef = createRef<HTMLAudioElement>()
export const clockRef = createRef<HTMLAudioElement>()
export const effectRefs = Array.from({ length: 4 }, () => createRef<HTMLAudioElement>())
