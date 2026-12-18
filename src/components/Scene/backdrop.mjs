import { strips } from './windowLight.mjs'
import * as T from 'three'

// Cache both light conditions after tone mapping. Only rebuild after a camera or
// scene change. WebGL2 depth texture avoids CPU readback and per-petal raycasts.
export function createBackdrop(renderer, scene, camera, foliage, daylight) {
  // Layer 1 draws the moving meshes with the same lights as the full scene.
  const moving = 1
  scene.traverse(o => { if (o.isLight) o.layers.enable(moving) })
  for (const mesh of foliage) mesh.layers.enable(moving)
  const halos = scene.children.filter(o => o.isSprite)
  const projected = new T.Box3(), center = new T.Vector3(), view = new T.Matrix4()
  const areas = foliage.map(mesh => new T.Box3().setFromObject(mesh).expandByScalar(.03))

  // Composite only overlapping halos after the leaves so the lamp keeps its glow.
  function separateHalos() {
    camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    for (const halo of halos) {
      halo.layers.disable(moving)
      // From behind, glazing and the wall must composite over the glow.
      if (!halo.visible || camera.matrixWorld.elements[10] <= 0) continue
      halo.getWorldPosition(center).applyMatrix4(view)
      const dx = halo.scale.x * camera.projectionMatrix.elements[0] / 2
      const dy = halo.scale.y * camera.projectionMatrix.elements[5] / 2
      if (areas.some((area, index) => {
        if (!foliage[index].layers.isEnabled(moving)) return false
        projected.copy(area).applyMatrix4(view)
        return center.z <= projected.max.z &&
          center.x + dx >= projected.min.x && center.x - dx <= projected.max.x &&
          center.y + dy >= projected.min.y && center.y - dy <= projected.max.y
      })) {
        halo.layers.enable(moving)
        halo.visible = false
      }
    }
  }
  const depthOnly = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  const worldFromClip = new T.Matrix4()
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: { ...daylight.uniforms, worldFromClip:{value:worldFromClip}, sunlight: daylight.amount, lit: { value: null }, image: { value: null }, depth: { value: null } },
    depthFunc: T.AlwaysDepth,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: strips + `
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
  }))
  quad.frustumCulled = false
  let image, lit, target, valid = false

  function release() {
    valid = false
    image?.dispose()
    lit?.dispose()
    lit = undefined
    quad.material.uniforms.lit.value = null
    target?.dispose()
    image = target = undefined
    quad.material.uniforms.image.value = quad.material.uniforms.depth.value = null
  }

  function capture(mesh, dust, notes) {
    const { width, height } = renderer.domElement
    if (!target || target.width !== width || target.height !== height) {
      release()
      lit = new T.FramebufferTexture(width, height)
      quad.material.uniforms.lit.value = lit
      image = new T.FramebufferTexture(width, height)
      target = new T.WebGLRenderTarget(width, height, {
        depthTexture: new T.DepthTexture(width, height),
        format: T.RedFormat,
      })
      quad.material.uniforms.image.value = image
      quad.material.uniforms.depth.value = target.depthTexture
    }
    const hidden = []
    const showNotes = notes?.visible
    if(notes) notes.visible=false
    const dustVisible = dust.visible
    dust.visible = false
    const petalsVisible = mesh.visible
    mesh.visible = false
    for (const part of foliage) if (part.layers.isEnabled(moving)) part.visible = false
    separateHalos()
    const current = daylight.amount.value
    const strength = daylight.uniforms.streak.value.w
    daylight.uniforms.streak.value.w = 0
    worldFromClip.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    try {
      daylight.set(0)
      renderer.render(scene, camera)
      renderer.copyFramebufferToTexture(image)
      daylight.set(1)
      renderer.render(scene, camera)
      renderer.copyFramebufferToTexture(lit)
      scene.traverseVisible(o => {
        if (o.isSprite || (o.isMesh && o.material.depthWrite === false)) hidden.push(o)
      })
      for (const o of hidden) o.visible = false
      scene.overrideMaterial = depthOnly
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      valid = true
    } finally {
      daylight.uniforms.streak.value.w = strength
      daylight.set(current)
      renderer.setRenderTarget(null)
      scene.overrideMaterial = null
      for (const o of hidden) o.visible = true
      for (const part of foliage) part.visible = true
      if(notes) notes.visible=showNotes
      dust.visible = dustVisible
      mesh.visible = petalsVisible
      for (const halo of halos) if (halo.layers.isEnabled(moving)) halo.visible = true
    }
  }

  return {
    invalidate() { valid = false },
    release,
    draw(mesh, dust, notes) {
      if (!valid) capture(mesh, dust, notes)
      renderer.render(quad, camera)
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
        renderer.autoClear = true
      }
    },
    dispose() {
      release()
      quad.geometry.dispose()
      quad.material.dispose()
      depthOnly.dispose()
    },
  }
}

