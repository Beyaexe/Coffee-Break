import { strips } from './windowLight.mjs'
import * as T from 'three'

// Cache both light conditions after tone mapping. Only rebuild after a camera or
// scene change. WebGL2 depth texture avoids CPU readback and per-petal raycasts.
export function createBackdrop(renderer, scene, camera, foliage, daylight, weather = [], lod = [], reduced = false) {
  // Layer 1 draws the moving meshes with the same lights as the full scene.
  const moving = 1

  scene.traverse((o) => {
    if (o.isLight) o.layers.enable(moving)
  })

  for (const mesh of foliage) mesh.layers.enable(moving)
  for (const mesh of weather) mesh.layers.enable(moving)

  const halos = scene.children.filter((o) => o.isSprite)
  const projected = new T.Box3(),
    center = new T.Vector3(),
    view = new T.Matrix4()
  const areas = foliage.map((mesh) => new T.Box3().setFromObject(mesh).expandByScalar(0.03))

  // Composite only overlapping halos after the leaves so the lamp keeps its glow.
  function separateHalos(hide) {
    camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)

    for (const halo of halos) {
      halo.layers.disable(moving)
      // From behind, glazing and the wall must composite over the glow.
      if (!halo.visible || camera.matrixWorld.elements[10] <= 0) continue

      halo.getWorldPosition(center).applyMatrix4(view)
      const dx = (halo.scale.x * camera.projectionMatrix.elements[0]) / 2
      const dy = (halo.scale.y * camera.projectionMatrix.elements[5]) / 2

      if (
        areas.some((area, index) => {
          if (!foliage[index].layers.isEnabled(moving)) return false

          projected.copy(area).applyMatrix4(view)

          return (
            center.z <= projected.max.z &&
            center.x + dx >= projected.min.x &&
            center.x - dx <= projected.max.x &&
            center.y + dy >= projected.min.y &&
            center.y - dy <= projected.max.y
          )
        })
      ) {
        halo.layers.enable(moving)
        hide(halo)
      }
    }
  }

  const depthMaterials = new Map()

  function depthMaterial(material) {
    // Static, opaque surfaces share a cheap depth shader per face orientation.
    // Preserve actual materials for depth rules that the simple shader cannot
    // reproduce. All foliage with vertex deformation is excluded from capture.
    if (
      !material.depthWrite ||
      !material.depthTest ||
      material.depthFunc !== T.LessEqualDepth ||
      material.alphaTest > 0 ||
      material.alphaHash ||
      material.polygonOffset ||
      material.clippingPlanes?.length ||
      material.transparent
    )
      return material

    const side = material.side

    if (!depthMaterials.has(side)) {
      depthMaterials.set(side, new T.MeshBasicMaterial({ side, colorWrite: false }))
    }

    return depthMaterials.get(side)
  }

  // Only static, opaque faces can reject fragments before the lighting pass.
  // Keep positions and indices only, in one draw independent of material count.
  function buildOccluders() {
    const dynamic = new Set([...foliage, ...weather, ...lod])
    const positions = []
    const indices = []
    const point = new T.Vector3()

    scene.updateMatrixWorld()
    if (reduced) return new T.BufferGeometry()
    scene.traverseVisible((o) => {
      const m = o.material
      if (
        !o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.morphTargetInfluences ||
        dynamic.has(o) || o.name === 'CoffeeBreak_Radio' || Array.isArray(m) ||
        !m.visible || m.side === T.BackSide || m.stencilWrite || depthMaterial(m) === m ||
        o.matrixWorld.determinant() <= 0
      ) return

      const g = o.geometry
      if (!g.boundingSphere) g.computeBoundingSphere()
      if (g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < 0.24) return

      const offset = positions.length / 3
      const attr = g.attributes.position
      for (let i = 0; i < attr.count; i++) {
        point.fromBufferAttribute(attr, i).applyMatrix4(o.matrixWorld)
        positions.push(point.x, point.y, point.z)
      }
      const end = Math.min(g.index?.count ?? attr.count, g.drawRange.start + g.drawRange.count)
      for (let i = g.drawRange.start; i < end; i++) {
        indices.push(offset + (g.index ? g.index.getX(i) : i))
      }
    })

    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    return geometry
  }

  const geometry = buildOccluders()
  // Bias away from the camera to tolerate rounding in world-space positions.
  const solid = new T.MeshBasicMaterial({
    colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 8,
  })
  const depthScene = new T.Scene()
  depthScene.add(new T.Mesh(geometry, solid))

  function renderFull() {
    if (renderer.shadowMap.needsUpdate || !geometry.index?.count) {
      return renderer.render(scene, camera)
    }

    const autoClear = renderer.autoClear
    depthScene.background = scene.background
    renderer.render(depthScene, camera)
    try {
      scene.background = null
      renderer.autoClear = false
      renderer.render(scene, camera)
    } finally {
      scene.background = depthScene.background
      renderer.autoClear = autoClear
    }
  }

  const worldFromClip = new T.Matrix4()
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        ...daylight.uniforms,
        worldFromClip: { value: worldFromClip },
        sunlight: daylight.amount,
        lit: { value: null },
        image: { value: null },
        depth: { value: null },
      },
      depthFunc: T.AlwaysDepth,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        strips +
        `
      uniform mat4 worldFromClip;
      uniform float fade;
      uniform sampler2D image, depth, lit;
      uniform float sunlight;
      void main(){
        ivec2 p = ivec2(gl_FragCoord.xy);
        vec4 a = texelFetch(image,p,0), b = texelFetch(lit,p,0);
        float z = texelFetch(depth,p,0).r;
        float s = sunlight;
        if (streak.w > 0. && z < 1. && s > .001) {
          vec3 ndc = vec3(gl_FragCoord.xy/vec2(textureSize(depth,0)),z)*2.-1.;
          vec3 wp = (worldFromClip*vec4(ndc,1.)).xyz;
          float d = wp.z+2.96;
          vec3 ray = vec3((wp.xy + d*orbit.xy-vec2(1.195,.84))/vec2(1.6,2.),d/6.);
          if(d>.22 && all(lessThan(abs(ray-.5), vec3(.5)))) {
            float mask = visibilityAt(ray.xy,d);
            s *= mix(1.,softness(ray),fade*smoothstep(.0,.35,mask));
          }
        }
        gl_FragColor = sqrt(mix(a*a,b*b,s));
        gl_FragDepth = z;
      }`,
    }),
  )

  quad.frustumCulled = false
  let image,
    lit,
    target,
    stage = 0,
    valid = false,
    depthValid = false

  // Retain at most the other mobile resolution. Rebuild its contents on every swap.
  let spare

  function switchResolution() {
    stage = 0
    valid = depthValid = false
    const previous = target ? { image, lit, target } : undefined

    image = spare?.image
    lit = spare?.lit
    target = spare?.target
    spare = previous
    quad.material.uniforms.lit.value = lit ?? null
    quad.material.uniforms.image.value = image ?? null
    quad.material.uniforms.depth.value = target?.depthTexture ?? null
  }

  function release() {
    if (spare) {
      spare.image.dispose()
      spare.lit.dispose()
      spare.target.dispose()
      spare = undefined
    }
    stage = 0
    valid = depthValid = false
    image?.dispose()
    lit?.dispose()
    lit = undefined
    quad.material.uniforms.lit.value = null
    target?.dispose()
    image = target = undefined
    quad.material.uniforms.image.value = quad.material.uniforms.depth.value = null
  }

  function allocate() {
    const { width, height } = renderer.domElement

    if (!target || target.width !== width || target.height !== height) {
      if (target) release()
      lit = new T.FramebufferTexture(width, height)
      quad.material.uniforms.lit.value = lit
      image = new T.FramebufferTexture(width, height)
      target = new T.WebGLRenderTarget(width, height, {
        depthTexture: new T.DepthTexture(width, height),
      })
      quad.material.uniforms.image.value = image
      quad.material.uniforms.depth.value = target.depthTexture
    }

  }

  // Compile precisely the depth variants used by the first backdrop capture.
  function prepareDepth() {
    allocate()
    const saved = renderer.getRenderTarget()
    const group = new T.Group()
    const seen = new Set()
    const omit = new Set([...weather, ...foliage])
    scene.traverseVisible((o) => {
      if (!o.isMesh || omit.has(o)) return
      const material = o.material
      if (!Array.isArray(material) && !material.depthWrite) return
      const depth = o.name === 'CoffeeBreak_Radio' ? material :
        Array.isArray(material) ? material.map(depthMaterial) : depthMaterial(material)
      const key = [o.isInstancedMesh, o.geometry.attributes.color?.itemSize, depth.uuid].join('/')
      if (seen.has(key) && !Array.isArray(depth)) return
      seen.add(key)
      const item = Object.create(o)
      item.material = depth
      item.children = []
      group.children.push(item)
    })
    try {
      renderer.compile(quad, camera, scene)
      renderer.setRenderTarget(target)
      renderer.compile(group, camera, scene)
    } finally {
      renderer.setRenderTarget(saved)
    }
  }

  function capture(mesh, dust, notes) {
    allocate()
    const hidden = new Map()
    const materials = new Map()

    function hide(object) {
      if (!hidden.has(object)) hidden.set(object, object.visible)

      object.visible = false
    }

    if (notes) hide(notes)
    for (const mesh of weather) hide(mesh)

    hide(dust)
    hide(mesh)

    for (const part of foliage) if (part.layers.isEnabled(moving)) hide(part)

    separateHalos(hide)
    const previousTarget = renderer.getRenderTarget()
    const previousOverride = scene.overrideMaterial
    const current = daylight.amount.value
    const strength = daylight.uniforms.streak.value.w

    if (stage !== 0) daylight.uniforms.streak.value.w = 0
    worldFromClip.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)

    try {
      // Show current lighting while rebuilding the two endpoints, one per frame.
      // Both samplers read lit until image and lit belong to the same view.
      if (stage) daylight.set(stage - 1)
      renderFull()
      renderer.copyFramebufferToTexture(stage === 1 ? image : lit)
      stage++
      quad.material.uniforms.image.value = stage === 3 ? image : lit
      if (!depthValid) {
        // Preserve each surface's face culling and depth rules. A generic
        // DoubleSide override turns the invisible back of Vista — Sakura into
        // an occluder at the window. Keep the radio's animated key shader.
        scene.traverseVisible((o) => {
          if (o.isSprite || (o.isMesh && !Array.isArray(o.material) && !o.material.depthWrite)) {
            hide(o)
          } else if (o.isMesh && o.name !== 'CoffeeBreak_Radio') {
            const original = o.material

            materials.set(o, original)
            o.material = Array.isArray(original)
              ? original.map(depthMaterial)
              : depthMaterial(original)
          }
        })
        scene.overrideMaterial = null
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
        depthValid = true
      }
      valid = stage === 3
    } finally {
      daylight.uniforms.streak.value.w = strength
      daylight.set(current)
      renderer.setRenderTarget(previousTarget)
      scene.overrideMaterial = previousOverride

      for (const [object, material] of materials) object.material = material
      for (const [object, visible] of hidden) object.visible = visible
    }
  }

  return {
    renderFull,
    prepareDepth,
    invalidate() {
      stage = 0
      valid = depthValid = false
    },
    invalidateLighting() {
      stage = 0
      valid = false
    },
    state() {
      return valid ? 'ready' : depthValid ? 'color-invalid' : 'invalid'
    },
    release,
    switchResolution,
    draw(mesh, dust, notes) {
      if (!valid) capture(mesh, dust, notes)

      renderer.render(quad, camera)
      const autoClear = renderer.autoClear

      renderer.autoClear = false
      const mask = camera.layers.mask
      const background = scene.background

      try {
        dust.layers.enable(moving)
        mesh.layers.enable(moving)
        camera.layers.set(moving)
        scene.background = null
        renderer.render(scene, camera)
      } finally {
        scene.background = background
        camera.layers.mask = mask
        renderer.autoClear = autoClear
      }
    },
    dispose() {
      release()
      geometry.dispose()
      solid.dispose()
      quad.geometry.dispose()
      quad.material.dispose()

      for (const material of depthMaterials.values()) material.dispose()
    },
  }
}
