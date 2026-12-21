import * as T from 'three'

const random = (lo, hi) => lo + Math.random() * (hi - lo)
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
const count = 26

function petal() {
  // A cupped blade with a small notch, darker where it meets the stem.
  const rim = [
    [0, -0.54],
    [0.19, -0.29],
    [0.33, 0.02],
    [0.34, 0.28],
    [0.23, 0.46],
    [0.09, 0.49],
    [0, 0.38],
    [-0.1, 0.49],
    [-0.25, 0.44],
    [-0.34, 0.25],
    [-0.32, 0],
    [-0.18, -0.31],
  ]
  const xyz = [0, 0, 0],
    colors = [0.95, 0.52, 0.59],
    indices = []

  rim.forEach(([x, z], i) => {
    xyz.push(x, 0.36 * x * x + 0.19 * z * z, z)
    const t = z + 0.54

    colors.push(0.85 + 0.15 * t, 0.22 + 0.56 * t, 0.35 + 0.43 * t)
    indices.push(0, 1 + ((i + 1) % rim.length), i + 1)
  })
  const shape = new T.BufferGeometry()

  shape.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.setIndex(indices)

  return shape
}

// Keep the counter clear of the till, napkins and plants. The frontward
// drift takes floor-bound petals past the stools before seat height.
function reset(p, pool) {
  const bar = Math.random() < 0.32
  const right = Math.random() < 0.43

  p.x = right ? random(-2.18, -2.02) : random(-2.61, -2.34)
  p.y = right ? random(3.51, 3.72) : random(3.37, 3.55)
  p.z = -1.03
  p.floor = bar ? 1.0515 : 0.0015

  for (let i = 0; i < 12; i++) {
    p.tx = bar ? random(-2.13, -1.12) : random(-3.37, -1.13)
    p.tz = bar ? random(-1.11, -1.04) : random(0.09, 0.57)

    if (
      !pool.some(
        (q) => q !== p && q.floor === p.floor && (q.tx - p.tx) ** 2 + (q.tz - p.tz) ** 2 < 0.008,
      )
    )
      break
  }

  p.phase = random(0, Math.PI * 2)
  p.freq = random(9, 16)
  p.swing = random(0.1, 0.24)
  p.spin = random(-5, 5)
  p.size = random(0.054, 0.083)
  p.fall = random(3.35, 4.85) * (bar ? 0.78 : 1)
  p.life = p.fall + random(4, 7)
  p.age = 0
}

export function installPetals(scene, camera) {
  const geometry = petal()
  const alpha = new T.InstancedBufferAttribute(new Float32Array(count), 1)

  geometry.setAttribute('opacityFactor', alpha.setUsage(T.DynamicDrawUsage))
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })

  material.forceSinglePass = true
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float opacityFactor; varying float fade;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfade=opacityFactor;',
      )
    shader.fragmentShader =
      'varying float fade;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.a*=fade;',
      )
  }
  const mesh = new T.InstancedMesh(geometry, material, count)

  mesh.name = 'Sakura â€¢ PÃ©talas da entrada'
  mesh.visible = false
  mesh.raycast = () => {}
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const region = new T.Box3(new T.Vector3(-3.7, 0, -1.36), new T.Vector3(-0.72, 3.85, 0.79))

  mesh.boundingSphere = region.getBoundingSphere(new T.Sphere())
  scene.add(mesh)

  const pool = Array.from({ length: count }, () => ({}))

  pool.forEach((p, i) => {
    reset(p, pool)
    p.age = (p.life * (i + Math.random())) / count
  })
  const pose = new T.Object3D(),
    color = new T.Color()
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()

  function visible() {
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)

    return frustum.setFromProjectionMatrix(projection).intersectsBox(region)
  }

  function update(dt) {
    for (let i = 0; i < count; i++) {
      const p = pool[i]

      p.age += dt

      while (p.age >= p.life) {
        const remainder = p.age - p.life

        reset(p, pool)
        p.age = remainder
      }

      const u = Math.min(1, p.age / p.fall)
      const flutter = p.phase + u * p.freq
      const sway = Math.sin(Math.PI * u)
      const drift = 1 - (1 - u) ** 1.9
      const lift = 1 - smooth(0.86, 1, u)

      pose.position.set(
        p.x + (p.tx - p.x) * drift + p.swing * sway * Math.sin(flutter),
        p.floor + (p.y - p.floor) * (1 - u) + 0.043 * sway * Math.sin(2 * flutter),
        p.z + (p.tz - p.z) * drift + (p.floor > 1 ? 0.022 : 0.09) * sway * Math.cos(flutter),
      )
      pose.rotation.set(
        lift * (0.4 + 0.9 * Math.sin(flutter)),
        p.phase + p.spin * drift,
        lift * 0.82 * Math.cos(flutter * 1.23),
        'YXZ',
      )
      pose.scale.setScalar(p.size)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
      mesh.setColorAt(i, color.setScalar(0.59 + 0.28 * lift + 0.06 * Math.sin(p.phase)))
      alpha.setX(i, smooth(0, 0.32, p.age) * (1 - smooth(p.life - 1.1, p.life, p.age)))
    }

    alpha.needsUpdate = mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  }

  update(0)

  return {
    mesh,
    advance: update,
    present(enabled) {
      mesh.visible = enabled && visible()
    },
  }
}
