import { useEffect, useState } from 'react'
import type { Cafe } from './renderer.mjs'
import { setAmbienceHour } from './ambience'

function localHour(timestamp = Date.now()) {
  const now = new Date(timestamp)

  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600
}

function isNight(hour: number) {
  return hour < 6 || hour >= 18
}

export function usePeriod(cafe?: Cafe) {
  const [inverted, setInverted] = useState(false)
  const [night, setNight] = useState(() => isNight(localHour()))

  useEffect(() => {
    if (!cafe) return
    const currentCafe = cafe

    let timer: number
    let lastSample = -1
    let firstSync = true

    function sync() {
      clearTimeout(timer)

      if (document.hidden) return

      const now = Date.now()
      const sample = Math.floor(now / 10000) * 10000

      if (sample !== lastSample) {
        const current = (localHour(firstSync ? now : sample) + (inverted ? 12 : 0)) % 24

        currentCafe.setHour(current, firstSync)
        firstSync = false
        setNight(isNight(current))
        setAmbienceHour(current)
        lastSample = sample
      }

      timer = window.setTimeout(sync, 10000 - (Date.now() % 10000))
    }

    const events = ['pageshow', 'focus']

    events.forEach((name) => window.addEventListener(name, sync))
    document.addEventListener('visibilitychange', sync)
    sync()

    return () => {
      clearTimeout(timer)
      events.forEach((name) => window.removeEventListener(name, sync))
      document.removeEventListener('visibilitychange', sync)
    }
  }, [cafe, inverted])

  return { inverted, night, toggle: () => setInverted((value) => !value) }
}
