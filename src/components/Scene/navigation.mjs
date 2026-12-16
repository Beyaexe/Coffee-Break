import * as T from 'three'

// Azimute, elevação em graus e zoom dos enquadramentos do menu.
const shots = {
  DailySpecials: [-12, 11, 2.9],
  About: [-24, 14, 4.6],
  Experience: [-34, 56, 6.2],
  Education: [-70, 12, 3.5],
  Skills: [-21, 14, 4.1],
  Languages: [-72, 12, 5.4],
  Projects: [-69, 14, 3.5],
  Contact: [-20, 26, 5.2],
}

export function navigation({
  canvas,
  c,
  ctl,
  draw,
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
  ctl.minZoom = 0.3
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
  const items = [...batch.targets, root.getObjectByName('DailySpecials')]
  const centers = new Map(
    items.map((obj) => [
      obj.name,
      new T.Box3().setFromObject(obj).getCenter(new T.Vector3()),
    ]),
  )
  // Enquadrar as lombadas dos idiomas e manter a estante selecionável.
  const spines = items
    .find((item) => item.name === 'Languages')
    .children.filter((child) => child.name.startsWith('Languages_Stack'))
    .sort((a, b) => b.position.y - a.position.y)
    .slice(0, 4)
  if (spines.length) {
    const books = new T.Box3()
    spines.forEach((book) => books.expandByObject(book))
    centers.set('Languages', books.getCenter(new T.Vector3()))
  }
  const state = () => ({
    focus: ctl.target.clone(),
    zoom: c.zoom,
    angle: new T.Spherical().setFromVector3(c.position.clone().sub(ctl.target)),
  })
  const home = state()
  let origin = home,
    active = null,
    motion = 0,
    repaint = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function invalidate() {
    if (!motion && !repaint)
      repaint = requestAnimationFrame(() => {
        repaint = 0
        draw()
      })
  }
  function destination(name) {
    const [yaw, elevation, zoom] = shots[name]
    const angle = new T.Spherical(
      home.angle.radius,
      rad(90 - elevation),
      rad(yaw),
    )
    const focus = centers.get(name).clone()
    const mobile = innerWidth < 710 || innerHeight < 530
    const menu = name === 'DailySpecials'
    const factor = menu && mobile ? 2.05 : zoom
    const right = new T.Vector3(
      Math.cos(angle.theta),
      0,
      -Math.sin(angle.theta),
    )
    const up = new T.Vector3().setFromSpherical(angle).normalize().cross(right)
    if (menu && !mobile)
      focus.addScaledVector(
        right,
        (Math.min(c.right - c.left, (c.top - c.bottom) * 1.65) * 0.15) / factor,
      )
    focus.addScaledVector(
      up,
      (-(c.top - c.bottom) * (menu && mobile ? 0.18 : 0.055)) / factor,
    )
    return { angle, focus, zoom: factor }
  }
  function travel(to, instant = false) {
    cancelAnimationFrame(motion)
    cancelAnimationFrame(repaint)
    repaint = 0
    const from = state()
    // Escolher o caminho curto mesmo ao sair do verso da cena.
    const delta = to.angle.theta - from.angle.theta
    const endYaw =
      from.angle.theta + Math.atan2(Math.sin(delta), Math.cos(delta))
    ctl.enabled = false
    const start = performance.now()
    const step = (time) => {
      const u =
        instant || reduced.matches
          ? 1
          : T.MathUtils.clamp((time - start) / 920, 0, 1)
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
      c.zoom = Math.exp(
        lerp(Math.log(from.zoom), Math.log(to.zoom)) -
          0.16 * Math.sin(Math.PI * t),
      )
      c.lookAt(ctl.target)
      c.updateProjectionMatrix()
      draw()
      if (u < 1) motion = requestAnimationFrame(step)
      else {
        ctl.update()
        motion = 0
        ctl.enabled = active !== 'DailySpecials'
      }
    }
    motion = requestAnimationFrame(step)
  }
  function go(name) {
    if (!active && name && !motion) origin = state()
    active = name
    select(name)
    travel(name ? destination(name) : origin)
  }
  const ray = new T.Raycaster()
  function pick(x, y) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        (2 * (x - rect.left)) / rect.width - 1,
        1 - (2 * (y - rect.top)) / rect.height,
      ),
      c,
    )
    for (const { object } of ray.intersectObject(root, true)) {
      let node = object,
        found = null
      while (node?.visible) {
        if (items.includes(node)) found = node
        node = node.parent
      }
      if (node) continue
      if (found) return found
      if (!object.material.transparent || object.material.opacity > 0.55) return
    }
  }
  // Um gesto assume o controle da câmera mesmo durante uma transição.
  function takeControl() {
    if (!motion || active === 'DailySpecials') return
    cancelAnimationFrame(motion)
    motion = 0
    ctl.enabled = true
    ctl.update()
  }
  canvas.addEventListener('pointerdown', takeControl, capture)
  canvas.addEventListener('wheel', takeControl, capture)
  let tap = null
  const listen = (type, fn) => canvas.addEventListener(type, fn, { signal })
  listen('pointerdown', (e) => {
    tap =
      !motion &&
      e.isPrimary &&
      e.button === 0 &&
      !e.shiftKey &&
      !e.ctrlKey &&
      !e.metaKey
        ? e
        : null
  })
  listen('pointermove', (e) => {
    if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 6)
      tap = null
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
      motion ||
      Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6
    )
      return
    const item = pick(e.clientX, e.clientY)
    if (item) go(item.name)
  })
  function resize() {
    fitStage()
    if (active === 'DailySpecials') travel(destination(active), true)
    else invalidate()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  window.addEventListener('resize', resize, { signal })
  ctl.addEventListener('change', invalidate)
  return {
    go,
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
      observer.disconnect()
      ctl.removeEventListener('change', invalidate)
      cancelAnimationFrame(motion)
      cancelAnimationFrame(repaint)
    },
  }
}
