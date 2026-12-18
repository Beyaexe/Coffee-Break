import { createRef } from 'react'

// Stable across scene recovery, camera changes and dialog unmounts.
export const musicRef = createRef<HTMLAudioElement>()
export const ambienceRef = createRef<HTMLAudioElement>()
export const effectsRef = createRef<HTMLAudioElement>()
