import * as T from 'three'

const random = (lo, hi) => lo + Math.random() * (hi - lo)
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
const count = 26

function petal() {
  // A cupped blade with a small notch, darker where it meets the stem.
  const rim = [[0,-.54],[.19,-.29],[.33,.02],[.34,.28],[.23,.46],
    [.09,.49],[0,.38],[-.1,.49],[-.25,.44],[-.34,.25],[-.32,0],[-.18,-.31]]
  const xyz = [0,0,0], colors = [.95,.52,.59], indices = []
  rim.forEach(([x,z],i) => {
    xyz.push(x,.36*x*x+.19*z*z,z)
    const t = z+.54
    colors.push(.85+.15*t,.22+.56*t,.35+.43*t)
    indices.push(0,1+(i+1)%rim.length,i+1)
  })
  const shape = new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  shape.setIndex(indices)
  return shape
}

// Keep the counter clear of the till, napkins and plants. The frontward
// drift takes floor-bound petals past the stools before seat height.
function reset(p, pool) {
  const bar = Math.random() < .32
  const right = Math.random() < .43
  p.x = right ? random(-2.18, -2.02) : random(-2.61, -2.34)
  p.y = right ? random(3.51, 3.72) : random(3.37, 3.55)
  p.z = -1.03
  p.floor = bar ? 1.0515 : .0015
  for (let i = 0; i < 12; i++) {
    p.tx = bar ? random(-2.13, -1.12) : random(-3.37, -1.13)
    p.tz = bar ? random(-1.11, -1.04) : random(.09, .57)
    if (!pool.some(q => q !== p && q.floor === p.floor &&
      (q.tx-p.tx)**2 + (q.tz-p.tz)**2 < .008)) break
  }
  p.phase = random(0, Math.PI * 2)
  p.freq = random(9, 16)
  p.swing = random(.10, .24)
  p.spin = random(-5, 5)
  p.size = random(.054, .083)
  p.fall = random(3.35, 4.85) * (bar ? .78 : 1)
  p.life = p.fall + random(4, 7)
  p.age = 0
}

export function installPetals(scene, camera, { burst }, signal) {
  const geometry = petal()
  const alpha = new T.InstancedBufferAttribute(new Float32Array(count), 1)
  geometry.setAttribute('opacityFactor', alpha.setUsage(T.DynamicDrawUsage))
  const material = new T.MeshBasicMaterial({
    vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false,
  })
  material.forceSinglePass = true
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float opacityFactor; varying float fade;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfade=opacityFactor;')
    shader.fragmentShader = 'varying float fade;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=fade;')
  }
  const mesh = new T.InstancedMesh(geometry, material, count)
  mesh.name = 'Sakura • Pétalas da entrada'
  mesh.visible = false
  mesh.raycast = () => {}
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const region = new T.Box3(new T.Vector3(-3.7, 0, -1.36), new T.Vector3(-.72, 3.85, .79))
  mesh.boundingSphere = region.getBoundingSphere(new T.Sphere())
  scene.add(mesh)

  const pool = Array.from({ length: count }, () => ({}))
  pool.forEach((p, i) => {
    reset(p, pool)
    p.age = p.life * (i + Math.random()) / count
  })
  const pose = new T.Object3D(), color = new T.Color()
  const frustum = new T.Frustum(), projection = new T.Matrix4()
  function visible() {
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    return frustum.setFromProjectionMatrix(projection).intersectsBox(region)
  }
  function update(dt) {
    mesh.visible = true
    for (let i = 0; i < count; i++) {
      const p = pool[i]
      p.age += dt
      if (p.age >= p.life) reset(p, pool)
      const u = Math.min(1, p.age / p.fall)
      const flutter = p.phase + u*p.freq
      const sway = Math.sin(Math.PI*u)
      const drift = 1 - (1-u)**1.9
      const lift = 1 - smooth(.86, 1, u)
      pose.position.set(
        p.x + (p.tx-p.x)*drift + p.swing*sway*Math.sin(flutter),
        p.floor + (p.y-p.floor)*(1-u) + .043*sway*Math.sin(2*flutter),
        p.z + (p.tz-p.z)*drift + (p.floor > 1 ? .022 : .09)*sway*Math.cos(flutter),
      )
      pose.rotation.set(lift*(.4+.9*Math.sin(flutter)), p.phase+p.spin*drift,
        lift*.82*Math.cos(flutter*1.23), 'YXZ')
      pose.scale.setScalar(p.size)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
      mesh.setColorAt(i, color.setScalar(.59+.28*lift+.06*Math.sin(p.phase)))
      alpha.setX(i, smooth(0,.32,p.age)*(1-smooth(p.life-1.1,p.life,p.age)))
    }
    alpha.needsUpdate = mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let eco = false, active = false, timer, last = 0
  function start() {
    clearTimeout(timer)
    if (active || eco || reduced.matches || signal.aborted || document.hidden) return
    active = burst(stream)
    if (!active) timer = setTimeout(start, 800)
  }
  const stream = {
    durationMs: 60000, visible,
    sample(progress) {
      if (!progress) {
        mesh.visible = active = false
        last = 0
        timer = setTimeout(start, 800)
        return
      }
      const now = progress * 60
      update(Math.min(.15, now - last))
      last = now
    },
    finish() {
      active = false
      last = 0
      timer = setTimeout(start, 0)
    },
  }
  document.addEventListener('visibilitychange', start, { signal })
  reduced.addEventListener('change', start, { signal })
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  start()
  return { mesh, economy(value) { eco = value; start() } }
}
