// Opt-in with ?renderDebug=1. No GPU queries or per-frame allocation otherwise.
export function createRenderDiagnostics(renderer, canvas) {
  if (new URLSearchParams(location.search).get('renderDebug') !== '1') return null

  const gl = renderer.getContext()
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const capacity = 1800
  const frames = new Array(capacity)
  const pending = []
  let written = 0
  let lastStart
  let disposed = false

  function poll() {
    if (!timer || !pending.length) return

    const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT)
    while (pending.length) {
      const { query, row } = pending[0]
      if (!disjoint && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) break
      if (!disjoint) row.gpuMs = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
      gl.deleteQuery(query)
      pending.shift()
    }
  }

  const api = {
    clear() {
      frames.fill(undefined)
      written = 0
      lastStart = undefined
    },
    snapshot() {
      if (!disposed) poll()
      const start = Math.max(0, written - capacity)
      return {
        timerQuery: Boolean(timer),
        model: canvas.dataset.model,
        frames: Array.from({ length: written - start }, (_, i) => ({ ...frames[(start + i) % capacity] })),
      }
    },
  }
  window.coffeeRenderDebug = api

  return {
    measure(draw, context) {
      poll()
      const start = performance.now()
      const programs = renderer.info.programs.length
      const query = timer && pending.length < 8 ? gl.createQuery() : null
      if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
      try {
        draw()
      } finally {
        if (query) gl.endQuery(timer.TIME_ELAPSED_EXT)
        const row = {
          ...context,
          start,
          gapMs: lastStart === undefined ? null : start - lastStart,
          cpuMs: performance.now() - start,
          mode: canvas.dataset.frame,
          width: canvas.width,
          height: canvas.height,
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          newPrograms: renderer.info.programs.length - programs,
        }
        lastStart = start
        frames[written++ % capacity] = row
        if (query) pending.push({ query, row })
      }
    },
    dispose() {
      disposed = true
      for (const { query } of pending) gl.deleteQuery(query)
      pending.length = 0
      if (window.coffeeRenderDebug === api) delete window.coffeeRenderDebug
    },
  }
}
