type Effects = {
  advance: (seconds: number) => void
  reset: () => void
}

// Active scene time. Pausing is a user/document policy, never a camera or
// rendering decision. The next sample consumes all elapsed active time.
export function createAnimations(signal: AbortSignal) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let economy = false
  let effects: Effects | undefined
  let previous: number | undefined
  let elapsed = 0
  let enabled = !reduced.matches
  let notify = () => {}

  function refresh() {
    const next = !economy && !reduced.matches

    if (enabled === next) return

    enabled = next
    previous = undefined

    if (!enabled) effects?.reset()

    notify()
  }

  reduced.addEventListener('change', refresh, { signal })

  return {
    get active() {
      return enabled && Boolean(effects)
    },
    get elapsed() {
      return elapsed
    },
    connect(callbacks: Effects, redraw: () => void) {
      effects = callbacks
      notify = redraw

      if (!enabled) effects.reset()
    },
    economy(value: boolean) {
      economy = value
      refresh()
    },
    pause() {
      previous = undefined
    },
    sample(now: number) {
      if (!enabled || !effects || signal.aborted) return false

      const dt = previous === undefined ? 0 : Math.max(0, (now - previous) / 1000)

      previous = now
      elapsed += dt
      effects.advance(dt)

      return true
    },
  }
}
