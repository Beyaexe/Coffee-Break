// The original profile leaves every pointer event to OrbitControls.
export const touchProfile = 'map' // 'map' | 'orbit'

function pair(a, b) {
  const dx = b.clientX - a.clientX
  const dy = b.clientY - a.clientY

  return {
    x: (a.clientX + b.clientX) / 2,
    y: (a.clientY + b.clientY) / 2,
    distance: Math.hypot(dx, dy),
    angle: Math.atan2(dy, dx),
    firstY: a.clientY,
    secondY: b.clientY,
  }
}

function delta(angle, previous) {
  return Math.atan2(Math.sin(angle - previous), Math.cos(angle - previous))
}

export function installMapTouch(canvas, camera, controls, signal, complete) {
  const fingers = new Map()
  let first, previous, mode, pinching, twisting, pending
  const capture = { capture: true, signal }

  function resetBaseline() {
    const [a, b] = fingers.values()

    first = previous = b ? pair(a, b) : a
    mode = null
    pinching = twisting = false
  }

  function zoomAt(point, ratio) {
    const rect = canvas.getBoundingClientRect()
    const zoom = Math.max(controls.minZoom, Math.min(controls.maxZoom, camera.zoom * ratio))
    const scale = camera.zoom / zoom

    if (scale === 1) return
    // Orthographic projection: move the pinch anchor back to its original pixel.
    controls.pan(
      (point.x - rect.left - rect.width / 2) * (scale - 1),
      (point.y - rect.top - rect.height / 2) * (scale - 1),
    )
    controls.dollyIn(scale)
  }

  function applyPair() {
    pending = undefined

    if (fingers.size !== 2 || !controls.enabled) return

    const next = pair(...fingers.values())

    if (next.distance < 18 || previous.distance < 18) {
      resetBaseline()

      return
    }

    const dy1 = next.firstY - first.firstY
    const dy2 = next.secondY - first.secondY
    const vertical = Math.abs(next.y - first.y)
    // Classify from both fingers together, never from a single pointermove.
    if (!mode) {
      if (
        dy1 * dy2 > 0 &&
        vertical > 9 &&
        vertical > Math.abs(next.x - first.x) &&
        Math.abs(dy1 - dy2) < vertical * 0.65 &&
        Math.abs(next.distance - first.distance) < 8
      )
        mode = 'tilt'
      else if (
        Math.abs(next.distance - first.distance) > 5 ||
        Math.abs(delta(next.angle, first.angle)) > 0.07
      )
        mode = 'transform'
      else return
    }
    if (mode === 'tilt') {
      controls.rotateUp(((next.y - previous.y) * Math.PI) / canvas.clientHeight)
    } else {
      pinching ||= Math.abs(next.distance - first.distance) > 5
      twisting ||= Math.abs(delta(next.angle, first.angle)) > 0.07

      if (pinching) zoomAt(next, (next.distance / previous.distance) ** 1.25)
      if (twisting) controls.rotateLeft(-delta(next.angle, previous.angle))
    }

    previous = next
  }

  function flush() {
    if (pending === undefined) return

    cancelAnimationFrame(pending)
    applyPair()
  }

  function down(e) {
    if (e.pointerType !== 'touch') return

    e.stopImmediatePropagation()
    complete(null)

    if (!controls.enabled) return

    flush()
    fingers.set(e.pointerId, e)
    canvas.setPointerCapture(e.pointerId)
    resetBaseline()

    if (fingers.size === 1 && e.isPrimary) mode = 'tap'
  }

  function move(e) {
    if (!fingers.has(e.pointerId)) return

    e.stopImmediatePropagation()
    fingers.set(e.pointerId, e)

    if (!controls.enabled) return
    if (fingers.size === 1) {
      if (mode !== 'pan') {
        if (Math.hypot(e.clientX - first.clientX, e.clientY - first.clientY) <= 6) return

        mode = 'pan'
      }

      controls.pan(e.clientX - previous.clientX, e.clientY - previous.clientY)
      previous = e
    } else if (fingers.size === 2 && pending === undefined) {
      pending = requestAnimationFrame(applyPair)
    }
  }

  function end(e) {
    if (!fingers.has(e.pointerId)) return

    e.stopImmediatePropagation()
    flush()

    if (
      mode === 'tap' &&
      e.type === 'pointerup' &&
      controls.enabled &&
      Math.hypot(e.clientX - first.clientX, e.clientY - first.clientY) <= 6
    ) {
      complete(e)
    }

    fingers.delete(e.pointerId)
    resetBaseline()
  }

  function cancel() {
    if (pending !== undefined) cancelAnimationFrame(pending)

    pending = undefined
    fingers.clear()
    resetBaseline()
    complete(null)
  }

  canvas.addEventListener('pointerdown', down, capture)
  canvas.addEventListener('pointermove', move, capture)

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, end, capture)
  }

  window.addEventListener('blur', cancel, { signal })
  document.addEventListener('visibilitychange', cancel, { signal })
  signal.addEventListener('abort', cancel, { once: true })

  return flush
}
