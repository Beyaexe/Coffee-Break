import * as T from 'three'
import weights from './breeze.json'
import { createIvy } from './ivy.mjs'

// v027 weights are packed in decoded GLB order. The low nibble is the ring
// along the blade, the high nibble is a phase shared by the whole blade.
export function createFoliage(root, camera, canvas) {
  const ivy = createIvy(root, camera)
  const meshes = [...ivy.meshes]
  const groups = []
  const pixels = { value: 0 }
  const wind = new T.Vector4(0, 0, 0, 0)
  const variants = new Map()
  for (const [name, [millimeters, last, packed]] of Object.entries(weights)) {
    const mesh = root.getObjectByName(name)
    const data = atob(packed)
    if (!mesh?.visible || mesh.geometry.attributes.position.count !== data.length) continue
    const geometry = mesh.geometry
    const amplitude = millimeters / 1000
    const flex = new Float32Array(4 * data.length)
    const phase = groups.length * 2.39996
    for (let i = 0; i < data.length; i++) {
      const code = data.charCodeAt(i)
      const u = (code & 15) / last
      const angle = phase + ((code >> 4) / 15 - .5) * 1.8 + u * .22
      const scale = amplitude * u * u
      flex[4*i] = scale * Math.cos(angle)
      flex[4*i+1] = scale * Math.sin(angle)
      flex[4*i+2] = scale * Math.cos(2.2*angle)
      flex[4*i+3] = scale * Math.sin(2.2*angle)
    }
    geometry.setAttribute('flex', new T.BufferAttribute(flex, 4))
    geometry.computeBoundingSphere()
    geometry.boundingSphere.radius += amplitude * 1.15
    const box = new T.Box3().setFromObject(mesh).expandByScalar(amplitude * 1.15)
    const original = mesh.material
    if (!variants.has(original)) {
      const material = original.clone()
      material.customProgramCacheKey = () => original.customProgramCacheKey() + '/breeze'
      material.onBeforeCompile = function(shader, renderer) {
        original.onBeforeCompile.call(this, shader, renderer)
        shader.uniforms.breeze = { value: wind }
        shader.uniforms.pixelsPerMeter = pixels
        shader.vertexShader = 'attribute vec4 flex; uniform vec4 breeze; uniform float pixelsPerMeter;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', `
            #include <begin_vertex>
            float sway = dot(flex.xy, breeze.xy);
            float flutter = dot(flex.zw, breeze.zw);
            float detail = smoothstep(.50, .86, length(flex.xy)*pixelsPerMeter);
            transformed += detail * vec3(.78*sway+.22*flutter, .25*flutter, .45*dot(flex.xy,breeze.yx));
          `)
      }
      variants.set(original, material)
    }
    mesh.material = variants.get(original)
    groups.push({ mesh, box, amplitude })
    meshes.push(mesh)
  }
  const frustum = new T.Frustum(), view = new T.Matrix4()
  let t = 0, ivyVisible = false, leavesVisible = false
  return {
    meshes,
    get active() { return ivyVisible || leavesVisible },
    visible() {
      ivyVisible = ivy.visible()
      if (!ivyVisible) ivy.reset()
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      pixels.value = canvas.width * camera.zoom / (camera.right - camera.left)
      leavesVisible = false
      for (const { mesh, box, amplitude } of groups) {
        // Include subpixel foliage in the backdrop until zoom reveals its movement.
        if (amplitude * pixels.value > .5 && frustum.intersectsBox(box)) {
          mesh.layers.enable(1)
          leavesVisible = true
        } else mesh.layers.disable(1)
      }
      return ivyVisible || leavesVisible
    },
    reset() {
      ivyVisible = leavesVisible = false
      ivy.reset()
      wind.set(0,0,0,0)
    },
    advance(dt) {
      if (ivyVisible) ivy.advance(dt)
      if (!leavesVisible) return
      t += Math.min(.15, dt)
      const strength = .61 + .24*Math.sin(.55*t) + .15*Math.sin(.87*t)
      const slow = 1.36*t + .31*Math.sin(.72*t)
      const fast = 2.42*t + .19*Math.sin(1.13*t)
      const ease = strength * T.MathUtils.smoothstep(t, 0, .85)
      wind.set(Math.sin(slow), Math.cos(slow), Math.sin(fast), Math.cos(fast)).multiplyScalar(ease)
    },
  }
}

