import * as T from 'three'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'
import { names } from './coffee.mjs'

// One visit per tab. A reload or history navigation resumes it, a fresh entry starts over.
const key = 'coffee-break.visited.v1'

function restore() {
  try {
    const type = performance.getEntriesByType('navigation')[0]?.type

    if (type === 'reload' || type === 'back_forward') {
      const saved = JSON.parse(sessionStorage.getItem(key))

      if (Array.isArray(saved)) return new Set(names.filter((name) => saved.includes(name)))
    }

    sessionStorage.removeItem(key)
  } catch {
    /* Storage blocked: keep progress in this document. */
  }

  return new Set()
}

const visited = restore()

// Sample complete clickable surfaces, including separate books and cards, never their gaps.
function emitter(parts, count) {
  const bounds = new T.Box3()
  const surfaces = []
  let total = 0

  for (const part of parts)
    part.traverseVisible((mesh) => {
      if (!mesh.isMesh) return

      const sampler = new MeshSurfaceSampler(mesh).build()
      const area = sampler.distribution.at(-1)

      if (!(area > 0)) return

      bounds.expandByObject(mesh)
      total += area
      surfaces.push({ mesh, sampler, end: total })
    })

  const ray = new T.Raycaster(),
    hits = []
  const meshes = surfaces.map((s) => s.mesh)
  const reach = bounds.getSize(new T.Vector3()).length() + 0.02

  return {
    bounds: bounds.expandByScalar(0.12),
    spawn(p, toward, slot) {
      const pick = ((slot + Math.random()) * total) / count
      const { sampler, mesh } = surfaces.find((s) => pick < s.end)

      sampler.sample(p)
      p.applyMatrix4(mesh.matrixWorld)
      // Only on birth, move a buried sample to the first face of this same target.
      ray.ray.origin.copy(p).addScaledVector(toward, reach)
      ray.ray.direction.copy(toward).negate()
      hits.length = 0
      ray.intersectObjects(meshes, false, hits)

      if (hits.length) p.copy(hits[0].point)

      p.addScaledVector(toward, 0.012)
    },
  }
}

export function createDiscovery(zones, camera, canvas, stencil, slate) {
  const mark = createChecks(slate)
  const rim = stencil ? createRim(zones, canvas) : null
  const groups = new Map()
  const toward = camera.getWorldDirection(new T.Vector3()).negate()
  // Calibrated from projected silhouettes at home. Keep a floor for newsprint and separated cards.
  const count = {
    About: 23,
    Experience: 6,
    Education: 23,
    Skills: 16,
    Languages: 19,
    Projects: 21,
    Contact: 14,
    Guestbook: 16,
  }
  const particles = []

  for (const [name, parts] of zones) {
    if (visited.has(name)) continue

    const group = emitter(parts, count[name])

    groups.set(name, group)

    for (let i = 0; i < count[name]; i++) {
      const origin = new T.Vector3()

      group.spawn(origin, toward, i)
      particles.push({
        group,
        origin,
        slot: i,
        age: (i * 0.618034 + Math.random() * 0.08) % 1,
        life: 2.6 + Math.random() * 2,
        phase: Math.random() * 6.28,
      })
    }
  }

  const geometry = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(particles.length * 3), 3)
  const strength = new T.BufferAttribute(new Float32Array(particles.length), 1)

  geometry.setAttribute('position', position.setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('strength', strength.setUsage(T.DynamicDrawUsage))
  const scale = { value: 1 }
  const points = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms: { scale },
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float scale;
      attribute float strength;
      varying float light;
      void main(){
        light = strength;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_PointSize = scale * (7. + 5. * light);
      }`,
      fragmentShader: `
      varying float light;
      void main(){
        vec2 p = gl_PointCoord * 2. - 1.;
        float d = dot(p,p);
        float core = 1. - smoothstep(.0,.125,d);
        float glow = max(0.,1.-d);
        gl_FragColor = vec4(1.,.73,.32,light*(.82*core+.23*glow*glow));
      }`,
    }),
  )

  points.frustumCulled = false
  points.name = 'Discovery'
  points.renderOrder = 5
  const frustum = new T.Frustum(),
    view = new T.Matrix4()

  function advance(dt) {
    for (const p of particles) {
      if (p.group.visited) continue

      p.age += dt / p.life

      if (p.age >= 1) {
        p.age %= 1
        p.needsSpawn = true
      }
    }
  }

  function present(enabled) {
    let n = 0

    for (const p of particles) {
      if (!enabled || !p.group.visible || p.group.visited) continue
      if (p.needsSpawn) {
        p.group.spawn(p.origin, toward, p.slot)
        p.needsSpawn = false
      }

      const u = p.age,
        a = Math.sin(Math.PI * u)
      const sway = 0.014 * u * Math.sin(p.phase + 4 * u)

      position.setXYZ(
        n,
        p.origin.x + sway,
        p.origin.y + u * (0.067 + 0.009 * p.life),
        p.origin.z - sway,
      )
      strength.setX(n++, a * (0.8 + 0.19 * Math.sin(p.phase + 9 * u)))
    }

    points.visible = n > 0
    geometry.setDrawRange(0, n)
    position.needsUpdate = strength.needsUpdate = true
  }

  function refresh() {
    camera.getWorldDirection(toward).negate()
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )

    for (const group of groups.values()) group.visible = frustum.intersectsBox(group.bounds)

    rim?.resize()
    scale.value = canvas.width / canvas.clientWidth
    points.visible = particles.some((p) => p.group.visible)

    return points.visible
  }

  return {
    points,
    rim,
    visited,
    refresh,
    present,
    advance,
    visit(name) {
      if (!groups.has(name)) return

      groups.get(name).visible = false
      groups.get(name).visited = true
      groups.delete(name)
      visited.add(name)
      mark(name)
      rim?.rebuild()

      try {
        sessionStorage.setItem(key, JSON.stringify([...visited]))
      } catch {
        /* In-memory fallback. */
      }
    },
  }
}
// One stencil silhouette for all remaining targets. It stays in the cached background.
function createRim(zones, canvas) {
  const vertices = [],
    ranges = new Map()
  const v = new T.Vector3()
  let length = 0

  for (const [name, parts] of zones) {
    if (visited.has(name)) continue

    const indices = []

    for (const part of parts)
      part.traverseVisible((mesh) => {
        if (!mesh.isMesh) return

        const pos = mesh.geometry.attributes.position,
          index = mesh.geometry.index
        const base = vertices.length / 3

        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
          vertices.push(v.x, v.y, v.z)
        }
        for (let i = 0; i < (index?.count ?? pos.count); i++)
          indices.push(base + (index ? index.getX(i) : i))
      })

    length += indices.length
    ranges.set(name, indices)
  }

  const geometry = new T.BufferGeometry()

  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const index = new T.BufferAttribute(
    vertices.length / 3 > 65535 ? new Uint32Array(length) : new Uint16Array(length),
    1,
  )

  geometry.setIndex(index)
  const common = {
    transparent: true,
    depthWrite: false,
    stencilWrite: true,
    toneMapped: false,
  }
  const mask = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      ...common,
      colorWrite: false,
      depthTest: false,
      stencilRef: 1,
      stencilZPass: T.ReplaceStencilOp,
    }),
  )
  const pixel = { value: new T.Vector2() }
  const edge = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      ...common,
      stencilFunc: T.EqualStencilFunc,
      stencilRef: 0,
      stencilZPass: T.IncrementStencilOp,
      uniforms: { pixel },
      vertexShader: `
      uniform vec2 pixel;
      void main(){
        vec2 offsets[4] = vec2[4](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        // Compensate for the depth of the adjacent wall behind thin, oblique cards.
        gl_Position.z += projectionMatrix[2][2] * min(.018, 1.6 * pixel.x / projectionMatrix[0][0]);
        gl_Position.xy += pixel * offsets[gl_InstanceID] * gl_Position.w;
      }`,
      fragmentShader: 'void main(){gl_FragColor=vec4(1.,.73,.32,.48);}',
    }),
    4,
  )

  mask.renderOrder = 2
  edge.renderOrder = 3
  mask.frustumCulled = edge.frustumCulled = false

  function rebuild() {
    let n = 0

    for (const [name, indices] of ranges) {
      if (visited.has(name)) continue

      index.array.set(indices, n)
      n += indices.length
    }

    index.needsUpdate = true
    geometry.setDrawRange(0, n)
    mask.visible = edge.visible = n > 0
  }

  rebuild()

  return {
    mask,
    edge,
    rebuild,
    resize() {
      const width = Math.max(1.1, (canvas.width / canvas.clientWidth) * 1.15)

      pixel.value.set((2 * width) / canvas.width, (2 * width) / canvas.height)
    },
  }
}

// Local coordinates on the slate. Share one small chalk stamp across the menu rows.
function createChecks(slate) {
  const rows = {
    About: [-0.204, 0.102],
    Experience: [0.004, -0.038],
    Education: [-0.023, -0.178],
    Skills: [-0.226, -0.318],
    Languages: [0.696, 0.102],
    Projects: [0.585, -0.038],
    Contact: [0.585, -0.178],
    Guestbook: [0.655, -0.318],
  }
  const stamp = document.createElement('canvas')

  stamp.width = 96
  stamp.height = 80
  const ctx = stamp.getContext('2d')

  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.moveTo(5, 39)
  ctx.lineTo(14, 32)
  ctx.quadraticCurveTo(24, 38, 35, 54)
  ctx.quadraticCurveTo(62, 17, 88, 5)
  ctx.lineTo(92, 10)
  ctx.quadraticCurveTo(58, 40, 39, 73)
  ctx.lineTo(30, 74)
  ctx.closePath()
  ctx.fill()
  // Fixed grain so a restored visit looks the same after reloading.
  ctx.globalCompositeOperation = 'destination-out'
  let seed = 37

  for (let i = 0; i < 880; i++) {
    seed = (seed * 16807) % 2147483647
    ctx.globalAlpha = 0.1 + (seed % 7) * 0.1
    ctx.fillRect(seed % 96, (seed >>> 9) % 80, 1 + (seed % 3), 1.5)
  }

  const marks = new T.InstancedMesh(
    new T.PlaneGeometry(0.069, 0.0575),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(stamp),
      color: 0xe6b992,
      opacity: 0.96,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    names.length,
  )

  marks.name = 'DailySpecials_Checks'
  marks.count = 0
  marks.visible = false
  marks.raycast = () => {}
  slate.add(marks)
  const matrix = new T.Matrix4()

  function mark(name) {
    const [x, y] = rows[name]

    matrix.makeRotationZ(0.055 * Math.sin(names.indexOf(name) * 4)).setPosition(x, y, 0.031)
    marks.setMatrixAt(marks.count++, matrix)
    marks.instanceMatrix.needsUpdate = true
    marks.boundingSphere = null
    marks.visible = true
  }

  for (const name of visited) mark(name)

  return mark
}
