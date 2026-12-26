import type { createAnimations } from './animation'

type CameraMotion = {
  active: () => boolean
  interacting: () => boolean
  touchMoved: () => boolean
  advance: (now: number) => boolean
  pause: () => void
}

// Presentation coordinator. Navigation and animation own their clocks and state.
export function createMotion(
  draw: (ambientOnly: boolean) => void,
  animations: ReturnType<typeof createAnimations>,
  signal: AbortSignal,
  mobile: boolean,
) {
  let camera: CameraMotion | undefined
  let started = false
  let dirty = true
  let pending: number | undefined
  let lastDraw = -Infinity

  function schedule() {
    if (!started || signal.aborted || document.hidden || pending !== undefined) return
    if (dirty || camera?.active() || animations.active) pending = requestAnimationFrame(tick)
  }

  function invalidate() {
    dirty = true
    schedule()
  }

  function tick(now: number) {
    // Only moving fingers need a faster response. Keep idle animation at 30 fps.
    const interval = mobile && camera?.touchMoved() ? 15.5 : 32
    if (!mobile || now - lastDraw >= interval) {
      const cameraChanged = camera?.advance(now) ?? false
      const animated = animations.sample(now)
      const sceneChanged = dirty || cameraChanged

      dirty = false

      if (sceneChanged || animated) {
        lastDraw = now
        draw(!sceneChanged)
      }
    }

    pending = undefined
    schedule()
  }

  function suspend() {
    if (pending !== undefined) cancelAnimationFrame(pending)

    pending = undefined
    lastDraw = -Infinity
    animations.pause()
    camera?.pause()
  }

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) suspend()
      else schedule()
    },
    { signal },
  )
  signal.addEventListener('abort', suspend, { once: true })

  return {
    invalidate,
    get interacting() {
      return camera?.interacting() ?? false
    },
    camera(value: CameraMotion) {
      camera = value
    },
    start() {
      started = true
      schedule()
    },
  }
}
