import * as T from 'three'
import depth from './windowDepth.json'

// Linear RGB. A time-of-day resolver or a manual override can supply the
// same profile. The ray direction belongs to the bake, not to the clock.
export const daylight = {
  sky: [.52, .56, 1], clearSky: [1, .78, .55],
  diffuse: 1, clearDiffuse: 1.24,
  beam: [1, .64, .32], power: 2.4,
  seconds: 31, floor: .045, peak: .96,
}

// Each byte stores the first opaque hit along a ray through the v027 opening.
// Build a small filtered visibility volume once, with broader edges at distance.
function transmission() {
  const data = atob(depth)
  const w = 96, h = 120, slices = 48, stride = w*h
  const pixels = new Uint8Array(stride*slices)
  const row = w+1, sums = new Uint32Array(row*(h+1))
  for (let k=0; k<slices; k++) {
    const d = (k+.5)*6/slices
    const radius = Math.min(4, 1+Math.floor(d*.4))
    for (let y=0; y<h; y++) {
      let sum = 0
      for (let x=0; x<w; x++) {
        const limit = data.charCodeAt(y*w+x)/42.5
        if (limit > .22 && d <= limit+.14) sum++
        sums[(y+1)*row+x+1] = sums[y*row+x+1]+sum
      }
    }
    for (let y=0; y<h; y++) {
      const a = Math.max(0,y-radius)*row, b = Math.min(h,y+radius+1)*row
      for (let x=0; x<w; x++) {
        const l = Math.max(0,x-radius), r = Math.min(w,x+radius+1)
        const lit = sums[b+r]-sums[b+l]-sums[a+r]+sums[a+l]
        pixels[k*stride+y*w+x] = Math.round(255*lit/(2*radius+1)**2)
      }
    }
  }
  const map = new T.Data3DTexture(pixels,w,h,slices)
  map.format = T.RedFormat
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export const windowFill = `
  float distanceIn = wp.z + 2.96;
  vec3 rayCoord = vec3((wp.xy + distanceIn*vec2(.29,.52) - vec2(1.195,.84))/vec2(1.6,2.), distanceIn/6.);
  if (windowTint.r + windowTint.g + windowTint.b > .0 && distanceIn > .22 && all(lessThan(abs(rayCoord-.5), vec3(.5)))) {
    float transmissionAtPoint = texture(windowLight, rayCoord).r;
    vec3 lightDir = mat3(viewMatrix)*normalize(vec3(.29,.52,-1.));
    float incidence = max(0.,dot(normal,lightDir));
    reflectedLight.indirectDiffuse += material.diffuseColor * windowTint * transmissionAtPoint * incidence * occlusion;
  }
`

export function createWindowLight(scene, camera, profile = daylight) {
  const lamp = scene.children.find(o => o.isRectAreaLight && o.name.includes('Crepúsculo'))
  const initial = lamp.intensity
  const tint = new T.Color(), sky = new T.Color(), clear = new T.Color()
  const beam = new T.Color()
  const amount = { value: 0 }
  const map = transmission()
  const uniforms = { windowLight: { value: map }, windowTint: { value: tint } }
  const area = new T.Box3(new T.Vector3(-.6,0,-3), new T.Vector3(2.94,2.85,2.6))
  const frustum = new T.Frustum(), view = new T.Matrix4()
  let elapsed = 0, active = false
  function set(value) {
    amount.value = value
    const diffuse = T.MathUtils.lerp(profile.diffuse, profile.clearDiffuse, value)
    lamp.intensity = initial * diffuse
    lamp.color.copy(sky).lerp(clear, diffuse > 0 ? profile.clearDiffuse * value / diffuse : 0)
    tint.copy(beam).multiplyScalar(profile.power * value)
  }
  function configure(next) {
    if (!(next.seconds > 0 && next.floor >= 0 && next.peak <= 1 && next.floor <= next.peak))
      throw new RangeError('Perfil de luz externa inválido')
    profile = next
    sky.fromArray(next.sky)
    clear.fromArray(next.clearSky)
    beam.fromArray(next.beam)
    set(amount.value)
  }
  configure(profile)
  return {
    set, amount, uniforms,
    dispose() { map.dispose() },
    wrap(plants, invalidate) {
      return {
        meshes: plants.meshes,
        get active() { return active || plants.active },
        changeProfile(next) { configure(next); invalidate() },
        visible() {
          const green = plants.visible()
          view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
          active = frustum.setFromProjectionMatrix(view).intersectsBox(area)
          return active || green
        },
        reset() { active = false; elapsed = 0; set(0); plants.reset() },
        advance(dt) {
          plants.advance(dt)
          if (!active) return
          elapsed += Math.min(dt,.15)
          const phase = elapsed * 2*Math.PI/profile.seconds
          const open = .5-.5*Math.cos(phase + .28*Math.sin(phase*1.63))
          const sun = T.MathUtils.smoothstep(open,.06,.91)
          set(T.MathUtils.lerp(profile.floor, profile.peak, sun) * T.MathUtils.smoothstep(elapsed,0,2))
        },
      }
    },
  }
}
