type Travel = (elapsedMs: number) => boolean
type Ambient = {
  visible: () => boolean
  advance: (dt: number) => void
  reset: () => void
}
type Burst = {
  durationMs: number
  visible: () => boolean
  // Zero restores the approved static pose.
  sample: (progress: number) => void
  finish?: () => void
}

export function createMotion(draw: (ambientOnly: boolean) => void, signal: AbortSignal) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const bursts = new Map<Burst, number>()
  let ambient: Ambient | undefined
  let playing = false
  let pending: number | undefined
  let previous: number | undefined
  let travel: Travel | undefined
  let elapsed = 0
  let ambientDelta = 0
  let dirty = false
  let eco = false

  function schedule() {
    if (signal.aborted || document.hidden || pending !== undefined) return
    if (dirty || travel || bursts.size || playing) pending = requestAnimationFrame(tick)
    else previous = undefined
  }

  function invalidate() {
    dirty = true
    schedule()
  }

  // Camera motion redraws the full scene. Leave headroom for mobile compositing.
  const mobile = Math.min(innerWidth, innerHeight) <= 600 ||
    (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches)
  function tick(now: number) {
    if (mobile && (travel || dirty) && previous !== undefined && now - previous < 32) {
      pending = requestAnimationFrame(tick)
      return
    }
    const dt = previous === undefined ? 0 : now - previous
    previous = now
    if (travel) {
      elapsed += dt
      if (!travel(reduced.matches ? Infinity : elapsed)) travel = undefined
      dirty = true
    }
    const ambientOnly = !dirty
    if (dirty && ambient) {
      const enabled = !eco && !reduced.matches && ambient.visible()
      if (playing && !enabled) ambient.reset()
      playing = enabled
    }
    if (bursts.size || playing) {
      ambientDelta += dt
      // Cap ambient updates independently of camera input.
      const due = ambientDelta >= 1000 / 24
      if (due || dirty) {
        for (const [effect, age] of bursts) {
          const next = age + ambientDelta
          if (!effect.visible()) {
            effect.sample(0)
            bursts.delete(effect)
            dirty = true
          } else if (next >= effect.durationMs) {
            bursts.delete(effect)
            if (effect.finish) effect.finish()
            else effect.sample(0)
            dirty = true
          } else if (due) {
            effect.sample(next / effect.durationMs)
            bursts.set(effect, next)
            dirty = true
          }
        }
        if (due && playing) {
          ambient?.advance(ambientDelta / 1000)
          dirty = true
        }
        if (due) ambientDelta = 0
      }
    }
    pending = undefined
    if (dirty) {
      dirty = false
      draw(ambientOnly)
    }
    schedule()
  }

  function stopFrame() {
    if (pending !== undefined) cancelAnimationFrame(pending)
    pending = previous = undefined
  }

  function syncPreferences() {
    if (ambient) invalidate()
    if ((!eco && !reduced.matches) || !bursts.size) return
    for (const effect of bursts.keys()) effect.sample(0)
    bursts.clear()
    invalidate()
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFrame()
    else schedule()
  }, { signal })
  reduced.addEventListener('change', syncPreferences, { signal })
  signal.addEventListener('abort', stopFrame, { once: true })

  return {
    invalidate,
    ambient(effect: Ambient) {
      ambient = effect
      invalidate()
    },
    get traveling() { return Boolean(travel) },
    move(step?: Travel) {
      travel = step
      elapsed = 0
      schedule()
    },
    economy(value: boolean) {
      eco = value
      syncPreferences()
    },
    burst(effect: Burst) {
      if (signal.aborted || document.hidden || eco || reduced.matches ||
          !Number.isFinite(effect.durationMs) || effect.durationMs <= 0 ||
          !effect.visible()) return false
      if (!bursts.size) ambientDelta = 0
      bursts.set(effect, -ambientDelta)
      schedule()
      return true
    },
  }
}
