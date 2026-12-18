import { useEffect } from 'react'
import { bindMedia } from './sound'
import { musicRef, ambienceRef, effectsRef } from './channels'

export default function AudioManager() {
  useEffect(bindMedia, [])
  return (
    <>
      <audio ref={musicRef} preload="none" />
      <audio ref={ambienceRef} preload="none" loop />
      <audio ref={effectsRef} preload="none" />
    </>
  )
}
