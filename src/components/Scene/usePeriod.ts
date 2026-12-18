import { useEffect, useState } from 'react'
import type { Cafe } from './renderer.mjs'


function localHour() {
  const now = new Date()
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600
}

export function usePeriod(cafe?: Cafe) {
  const [inverted, setInverted] = useState(false)
  const [hour, setHour] = useState(localHour)
  useEffect(() => {
    if (!cafe) return
    let timer: number
    function sync() {
      clearTimeout(timer)
      if (document.hidden) return
      const current = (localHour() + (inverted ? 12 : 0)) % 24
      cafe?.setHour(current)
      setHour(current)
      timer = window.setTimeout(sync, 10000 - Date.now() % 10000)
    }
    const events = ['pageshow', 'focus']
    events.forEach(name => window.addEventListener(name, sync))
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      clearTimeout(timer)
      events.forEach(name => window.removeEventListener(name, sync))
      document.removeEventListener('visibilitychange', sync)
    }
  }, [cafe, inverted])
  return { inverted, night: hour < 6 || hour >= 18, toggle: () => setInverted(value => !value) }
}
