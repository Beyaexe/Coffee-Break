import { useEffect } from 'react'
import { bindMedia } from './sound'
import { audioBase, musicRef, weatherRef, clockRef, effectRefs } from './channels'
import { mountAmbience } from './ambience'

export default function AudioManager({ ready }: { ready: boolean }) {
  useEffect(bindMedia, [])
  useEffect(() => {
    if (ready && audioBase)
      return mountAmbience(
        musicRef.current!,
        weatherRef.current!,
        clockRef.current!,
        effectRefs.map((ref) => ref.current!),
      )
  }, [ready])

  return (
    <>
      <audio ref={musicRef} preload="none" />
      <audio ref={weatherRef} preload="none" loop />
      <audio ref={clockRef} preload="none" loop />
      {effectRefs.map((ref, index) => (
        <audio key={index} ref={ref} preload="none" />
      ))}
    </>
  )
}
