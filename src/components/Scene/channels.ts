import { createRef } from 'react'

// Stable across scene recovery, camera changes and dialog unmounts.
export const audioBase = (import.meta.env.VITE_RADIO_BASE || 'https://pub-3c087c82dabd45e39e9eb9176ecc1efe.r2.dev/').replace(/\/?$/, '/')

export const musicRef = createRef<HTMLAudioElement>()
export const weatherRef = createRef<HTMLAudioElement>()
export const clockRef = createRef<HTMLAudioElement>()
export const effectRefs = Array.from({length: 4}, () => createRef<HTMLAudioElement>())
