import { installMapTouch, touchProfile } from './touch.mjs'
import * as T from 'three'
import { hiddenStories } from './coffee.mjs'

// Azimuth and elevation. Framing is calculated from the projected geometry.
const shots = {
  CoffeeBreak_Radio: [-69, 20],
  DailySpecials: [-9, 8],
  About: [-24, 14],
  Experience: [-34, 61],
  Education: [-73, 10],
  Skills: [-16, 12],
  Languages: [-69, 13],
  Projects: [-58, 11],
  Contact: [-20, 26],
  Guestbook: [-16, 28],
  Anime: [-69, 13],
  Gaming: [-69, 13],
  Cinema: [-69, 13],
}

export function overviewZoom(canvas) {
  const aspect = canvas.clientWidth / canvas.clientHeight

  return T.MathUtils.clamp(1 / Math.pow(aspect, 0.78), 1, 1.85)
}

export function navigation({
  canvas,
  c,
  ctl,
  motion,
  root,
  batch,
  fitStage,
  select,
  signal,
  setEco,
}) {
  const rad = T.MathUtils.degToRad
  // Para restaurar a órbita frontal, descomente os quatro limites abaixo.
  // ctl.minAzimuthAngle = rad(-78)
  // ctl.maxAzimuthAngle = rad(-4)
  // ctl.minPolarAngle = rad(28)
  // ctl.maxPolarAngle = rad(82)
  ctl.enablePan = true
  ctl.screenSpacePanning = true
  ctl.zoomToCursor = true
  ctl.minZoom = 0.88
  ctl.maxZoom = 80
  ctl.rotateSpeed = 1.22
  ctl.zoomSpeed = 3
  // A pinça já mede uma razão de distâncias e exige menos aceleração.
  const capture = { capture: true, signal }

  canvas.addEventListener(
    'wheel',
    () => {
      ctl.zoomSpeed = 3
    },
    capture,
  )
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      ctl.zoomSpeed = event.pointerType === 'touch' ? 1.25 : 3
    },
    capture,
  )
  ctl.enabled = true
  const items = [
    ...batch.targets,
    root.getObjectByName('DailySpecials'),
    root.getObjectByName('CoffeeBreak_Radio'),
  ].filter(Boolean)
  // The four stacked books and the five upright volumes share one shelf.
  const shelf = items.find((item) => item.name === 'Languages')
  const books = new Set(
    shelf.children.filter((child) =>
      /^Languages_(Stack(00[1-3])?|Book(00[89]|01[0-2]))$/.test(child.name.replace('.', '')),
    ),
  )
  const stories = new Map()
  for (const [name, objectNames] of Object.entries(hiddenStories)) {
    const parts = objectNames.map((objectName) => root.getObjectByName(objectName)).filter(Boolean)
    if (parts.length) stories.set(name, parts)
  }
  const storyTargets = new Map([...stories].flatMap(([name, parts]) => parts.map((part) => [part, name])))
  const frames = new Map()
  const destinations = new Map(items.map((item) => [item.name, [item]]))
  for (const [name, parts] of stories) destinations.set(name, parts)

  for (const [name, objects] of destinations) {
    const item = objects[0]
    const [yaw, elevation] = shots[name]
    const angle = new T.Spherical(c.position.distanceTo(ctl.target), rad(90 - elevation), rad(yaw))
    const right = new T.Vector3(Math.cos(angle.theta), 0, -Math.sin(angle.theta))
    const forward = new T.Vector3().setFromSpherical(angle).normalize()
    const up = forward.clone().cross(right)
    const basis = new T.Matrix4().makeBasis(right, up, forward)
    const bounds = new T.Box3(),
      point = new T.Vector3()
    const local = new T.Matrix4(),
      inverse = basis.clone().transpose()
    // Project once per destination. The drawing buffer and DPR do not affect this.
    // Keep the full hit areas, framing only the central diploma and language stack.
    let parts = objects

    if (item === shelf) parts = [...books].filter((book) => book.name.startsWith('Languages_Stack'))
    if (item.name === 'Education') {
      const diploma = item.children.find((child) => /^Education_Diploma\.?001$/.test(child.name))

      if (diploma) parts = [diploma]
    }
    // Frame the box and tabletop, rather than the full pedestal; the hit area stays intact.
    const guestbookOrigin = item.name === 'Guestbook' ? item.matrixWorld.clone().invert() : null
    const boxSpace = new T.Matrix4(),
      boxPoint = new T.Vector3()

    for (const part of parts) {
      part.traverseVisible((mesh) => {
        if (!mesh.isMesh) return

        local.multiplyMatrices(inverse, mesh.matrixWorld)
        const pos = mesh.geometry.attributes.position

        if (guestbookOrigin) boxSpace.multiplyMatrices(guestbookOrigin, mesh.matrixWorld)
        for (let i = 0; i < pos.count; i++) {
          point.fromBufferAttribute(pos, i)

          if (guestbookOrigin && boxPoint.copy(point).applyMatrix4(boxSpace).y < -0.06) continue

          bounds.expandByPoint(point.applyMatrix4(local))
        }
      })
    }

    frames.set(name, {
      angle,
      right,
      up,
      center: bounds.getCenter(new T.Vector3()).applyMatrix4(basis),
      size: bounds.getSize(new T.Vector3()),
    })
  }

  let preset = 'home'
  const state = () => ({
    preset,
    focus: ctl.target.clone(),
    zoom: c.zoom,
    angle: new T.Spherical().setFromVector3(c.position.clone().sub(ctl.target)),
  })
  const home = state()
  // Bound manual navigation in world space, independently of zoom and orbit.
  const shopBounds = new T.Box3().setFromObject(root)
  const boundedFocus = new T.Vector3()
  const manualArea = new T.Box3()
  let origin = home,
    active = null
  const { invalidate } = motion
  let step,
    elapsed = 0,
    previous
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  function move(next) {
    step = next
    elapsed = 0
    previous = undefined
    invalidate()
  }

  const traveling = () => Boolean(step)
  const pointers = new Set()
  let lastWheel = -Infinity

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      pointers.add(event.pointerId)
    },
    capture,
  )
  window.addEventListener(
    'pointerup',
    (event) => {
      pointers.delete(event.pointerId)
    },
    capture,
  )
  window.addEventListener(
    'pointercancel',
    (event) => {
      pointers.delete(event.pointerId)
    },
    capture,
  )
  window.addEventListener('blur', () => pointers.clear(), { signal })
  canvas.addEventListener(
    'wheel',
    () => {
      lastWheel = performance.now()
    },
    capture,
  )
  // OrbitControls applies each wheel step synchronously between our two listeners.
  let easing
  const fromPosition = c.position.clone(), fromTarget = ctl.target.clone()
  let fromZoom
  canvas.addEventListener('wheel', () => {
    if (easing && easing.zoom === c.zoom) easing = undefined
    fromPosition.copy(c.position)
    fromTarget.copy(ctl.target)
    fromZoom = c.zoom
  }, capture)
  canvas.addEventListener('wheel', () => {
    if (reduced.matches || traveling() || !ctl.enabled || fromZoom === c.zoom) return
    const goal = T.MathUtils.clamp(
      ((easing?.zoom ?? fromZoom) * c.zoom) / fromZoom, ctl.minZoom, ctl.maxZoom,
    )
    const ratio = (1 / goal - 1 / fromZoom) / (1 / c.zoom - 1 / fromZoom)
    easing = {
      zoom: goal,
      pos: fromPosition.clone().lerp(c.position, ratio),
      target: fromTarget.clone().lerp(ctl.target, ratio),
      time: performance.now(),
    }
    c.position.copy(fromPosition)
    ctl.target.copy(fromTarget)
    c.zoom = fromZoom
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }, { signal })
  canvas.addEventListener('pointerdown', () => { easing = undefined }, capture)
  let flushTouch
  motion.camera({
    active: () => traveling() || !!easing,
    interacting: () => traveling() || pointers.size > 0 || performance.now() - lastWheel < 200,
    pause() {
      previous = undefined
    },
    advance(now) {
      flushTouch?.()
      if (step) easing = undefined
      if (easing) {
        const t = Math.min(1, Math.max(0.04, (now - easing.time) / 125))
        const a = 1 - (1 - t) ** 2
        const z = Math.exp(T.MathUtils.lerp(Math.log(fromZoom), Math.log(easing.zoom), a))
        const k = easing.zoom === fromZoom ? a : (1 / z - 1 / fromZoom) / (1 / easing.zoom - 1 / fromZoom)
        c.position.lerpVectors(fromPosition, easing.pos, k)
        ctl.target.lerpVectors(fromTarget, easing.target, k)
        c.zoom = z
        c.updateProjectionMatrix()
        c.updateMatrixWorld()
        if (t === 1) {
          previousZoom = c.zoom
          easing = undefined
        }
        return true
      }
      if (!step) return false
      if (previous !== undefined) elapsed += now - previous

      previous = now

      if (!step(reduced.matches ? Infinity : elapsed)) step = undefined

      return true
    },
  })
  // A language change can resize an open dialog without resizing the canvas.
  let panelChanged = false,
    panelHeight = 0
  const panelObserver = new ResizeObserver(([entry]) => {
    if (!entry.target.open || !preset || preset !== active) return

    const height = entry.target.offsetHeight

    panelChanged = height !== panelHeight

    if (panelChanged && !traveling()) travel({ preset }, true)
  })

  function destination(name) {
    if (name === 'home') return { ...home, zoom: overviewZoom(canvas) }

    const { angle, right, up, center, size } = frames.get(name)
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    const menu = name === 'DailySpecials'
    // Use the space left by the real dialog or dock, including safe-area margins.
    const overlay = canvas.parentElement.querySelector(
      name === 'CoffeeBreak_Radio' ? '.station' : 'dialog:not(.station)',
    )
    const panel = overlay?.open ? overlay : null

    panelChanged = false

    if (panel) {
      panel.style.removeProperty('translate')
      panel.style.removeProperty('margin-bottom')
      panelHeight = panel.offsetHeight
      panelObserver.observe(panel)
    }

    const rect = overlay?.getBoundingClientRect()
    const below = !rect?.width || Math.abs(rect.left + rect.right - width) < 2
    const freeW = below ? width : rect.left
    const freeH = below ? rect?.top || height - 72 : height
    const fill =
      name === 'CoffeeBreak_Radio'
        ? 0.58
        : name === 'Guestbook'
          ? 0.72
          : name === 'Projects'
            ? 0.94
            : menu
              ? 0.88
              : name === 'Languages'
                ? 0.92
                : name === 'Education'
                  ? 0.81
                  : 0.86
    const pixels = Math.min((freeW * fill) / size.x, (freeH * 0.8) / size.y)
    const zoom = T.MathUtils.clamp((pixels * (c.right - c.left)) / width, ctl.minZoom, ctl.maxZoom)
    const unit = (c.right - c.left) / (width * zoom)
    // Preserve the original zoom. Only move the framing centre, leaving
    // clearance above and below the projected object in portrait layouts.
    let lift = 0

    if (panel && below && height >= width) {
      const preferred = 0.029 * height + 0.37 * (0.7 * height - rect.height)
      const clearance = freeH - size.y / unit - 0.1 * freeH

      lift = Math.max(0, Math.round(Math.min(preferred, 0.104 * height, clearance)))

      if (name === 'Guestbook') {
        // Preserve the layout offset without transforming Turnstile's cross-origin iframe.
        const bottom = parseFloat(getComputedStyle(panel).marginBottom) || 0

        panel.style.marginBottom = `${bottom + lift}px`
      } else panel.style.translate = `0 -${lift}px`
    }

    const focus = center
      .clone()
      .addScaledVector(right, (width - freeW) * 0.5 * unit)
      .addScaledVector(up, -(height - freeH + lift) * 0.5 * unit)

    return { angle, focus, zoom, preset: name }
  }

  function travel(view, instant = false) {
    const from = state()

    preset = view.preset
    // Resolve on the first frame, after React has opened or closed the dialog.
    let to
    // Escolher o caminho curto mesmo ao sair do verso da cena.
    const targetAngle = view.angle ?? frames.get(preset).angle
    const delta = targetAngle.theta - from.angle.theta
    const endYaw = from.angle.theta + Math.atan2(Math.sin(delta), Math.cos(delta))

    ctl.enabled = false
    move((elapsed) => {
      if (!to || (panelChanged && preset && preset === active)) {
        to = preset ? destination(preset) : view
      }

      const u = instant ? 1 : T.MathUtils.clamp(elapsed / 920, 0, 1)
      const t = u * u * u * (10 - 15 * u + 6 * u * u)
      const lerp = (a, b) => T.MathUtils.lerp(a, b, t)

      ctl.target.lerpVectors(from.focus, to.focus, t)
      c.position
        .setFromSphericalCoords(
          home.angle.radius,
          lerp(from.angle.phi, to.angle.phi),
          lerp(from.angle.theta, endYaw),
        )
        .add(ctl.target)
      const easedZoom = lerp(Math.log(from.zoom), Math.log(to.zoom))

      c.zoom = Math.max(ctl.minZoom, Math.exp(easedZoom - 0.16 * Math.sin(Math.PI * t)))
      c.lookAt(ctl.target)
      c.updateProjectionMatrix()

      if (u === 1) {
        ctl.update()
        ctl.enabled = active !== 'DailySpecials'
      }

      return u < 1
    })
  }

  let beforeMenu = null

  function go(name) {
    // Fechar o menu recupera a vista exata, inclusive após um deslocamento manual.
    if (name === 'DailySpecials' || name === 'CoffeeBreak_Radio')
      beforeMenu = { section: active, view: { ...state(), preset: null } }
    if (!name && (active === 'DailySpecials' || active === 'CoffeeBreak_Radio') && beforeMenu) {
      active = beforeMenu.section
      select(active)
      travel(beforeMenu.view)
      beforeMenu = null

      return
    }
    if (!active && name && !traveling()) origin = state()

    active = name
    select(name)
    // Preserve HTML access if an older GLB lacks the optional Guestbook object.
    if (name && !frames.has(name)) return

    travel(name ? { preset: name } : origin)
  }

  const ray = new T.Raycaster()

  function pick(x, y) {
    const rect = canvas.getBoundingClientRect()

    ray.setFromCamera(
      new T.Vector2((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height),
      c,
    )

    for (const { object } of ray.intersectObject(root, true)) {
      let node = object,
        found = null

      while (node?.visible) {
        if (items.includes(node) || storyTargets.has(node)) found = node

        node = node.parent
      }
      if (node) continue
      if (found === shelf) {
        let book = object

        while (book && book.parent !== shelf) book = book.parent
        if (!books.has(book)) return
      }
      if (found) return found
      if (!object.material.transparent || object.material.opacity > 0.55) return
    }
  }
  // Um gesto assume o controle da câmera mesmo durante uma transição.
  function takeControl() {
    if (!traveling() || active === 'DailySpecials') return

    preset = null
    move()
    ctl.enabled = true
    ctl.update()
  }

  canvas.addEventListener('pointerdown', takeControl, capture)
  canvas.addEventListener('wheel', takeControl, capture)
  // O acerto direto prevalece. Só testar a margem perto dos dois alvos pequenos.
  const areas = items
    .filter((o) => ['Experience', 'Projects', 'CoffeeBreak_Radio', 'Guestbook'].includes(o.name))
    .map((o) => ({ object: o, bounds: new T.Box3().setFromObject(o) }))

  function nearby(x, y) {
    const rect = canvas.getBoundingClientRect()
    const projection = new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)

    for (const { object, bounds } of areas) {
      const box = bounds.clone().applyMatrix4(projection)
      const px = ((x - rect.left) / rect.width) * 2 - 1
      const py = 1 - ((y - rect.top) / rect.height) * 2
      const dx = ((T.MathUtils.clamp(px, box.min.x, box.max.x) - px) * rect.width) / 2
      const dy = ((T.MathUtils.clamp(py, box.min.y, box.max.y) - py) * rect.height) / 2

      if (Math.hypot(dx, dy) > 12) continue
      // Confirmar visibilidade na cena real, sem selecionar através das paredes.
      for (const [u, v] of [
        [8, 0],
        [-8, 0],
        [0, 8],
        [0, -8],
        [7, 7],
        [7, -7],
        [-7, 7],
        [-7, -7],
      ]) {
        if (pick(x + u, y + v) === object) return object
      }
    }
  }

  let completed = null
  let tap = null
  // Run after takeControl in capture, before the native OrbitControls handlers.
  if (touchProfile === 'map') {
    flushTouch = installMapTouch(canvas, c, ctl, signal, (event) => {
      tap = null
      completed = event
    })
  }

  const listen = (type, fn) => canvas.addEventListener(type, fn, { signal })

  listen('pointerdown', (e) => {
    completed = null
    tap =
      !traveling() && e.isPrimary && e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey
        ? e
        : null
  })
  listen('pointermove', (e) => {
    if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 6) tap = null
  })
  listen('pointercancel', () => {
    tap = null
  })
  listen('pointerup', (e) => {
    const start = tap

    tap = null

    if (
      !start ||
      start.pointerId !== e.pointerId ||
      traveling() ||
      Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6
    )
      return

    completed = e
  })
  // Esperar o clique do próprio gesto antes de abrir o diálogo.
  listen('click', () => {
    const e = completed

    completed = null

    if (!e) return

    const item =
      pick(e.clientX, e.clientY) ??
      (e.pointerType === 'touch' ? nearby(e.clientX, e.clientY) : null)

    if (item) go(storyTargets.get(item) ?? item.name)
  })

  function resize() {
    fitStage()

    if (preset) travel(preset === 'home' ? home : { preset }, true)
    else invalidate()
  }
  // A monitor or emulated DPR change can leave the CSS viewport unchanged.
  function watchDensity() {
    const query = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)

    query.addEventListener(
      'change',
      () => {
        fitStage()
        invalidate()
        watchDensity()
      },
      { signal, once: true },
    )
  }

  watchDensity()
  const observer = new ResizeObserver(resize)

  observer.observe(canvas)
  window.addEventListener('resize', resize, { signal })
  let previousZoom = c.zoom
  const shift = new T.Vector3()

  function cameraChanged() {
    // Recentrar só no fim do afastamento, mantendo o ângulo escolhido.
    if (!traveling() && c.zoom < previousZoom && c.zoom < 1.3) {
      const range = Math.min(previousZoom, 1.3) - ctl.minZoom
      const weight = 1 - (c.zoom - ctl.minZoom) / range

      shift.subVectors(home.focus, ctl.target).multiplyScalar(weight)
      ctl.target.add(shift)
      c.position.add(shift)
      c.updateMatrixWorld()
    }

    // Reserve some space around the focus in overview, then allow close inspection.
    const inset = Math.min(1.2, ((c.top - c.bottom) * 0.20) / c.zoom)

    manualArea.copy(shopBounds).expandByScalar(-inset)
    if (!traveling() && !manualArea.containsPoint(ctl.target)) {
      manualArea.clampPoint(ctl.target, boundedFocus)
      shift.subVectors(boundedFocus, ctl.target)
      ctl.target.copy(boundedFocus)
      c.position.add(shift)
      c.updateMatrixWorld()
    }

    previousZoom = c.zoom

    if (!traveling()) preset = null

    invalidate()
  }

  ctl.addEventListener('change', cameraChanged)

  return {
    zones: new Map(batch.targets.map((item) => [item.name, item === shelf ? books : [item]])),
    go,
    invalidate,
    economy(value) {
      setEco(value)
      fitStage()
      invalidate()
    },
    overview() {
      active = null
      origin = home
      select(null)
      travel(home)
    },
    dispose() {
      panelObserver.disconnect()
      observer.disconnect()
      ctl.removeEventListener('change', cameraChanged)
    },
  }
}
