import * as T from 'three'

// Preserve the exact post-tonemapping canvas. Only rebuild after a camera or
// scene change. WebGL2 depth texture avoids CPU readback and per-petal raycasts.
export function createBackdrop(renderer, scene, camera) {
  const depthOnly = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: { image: { value: null }, depth: { value: null } },
    depthFunc: T.AlwaysDepth,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
      uniform sampler2D image, depth;
      void main(){
        ivec2 p = ivec2(gl_FragCoord.xy);
        gl_FragColor = texelFetch(image,p,0);
        gl_FragDepth = texelFetch(depth,p,0).r;
      }`,
  }))
  quad.frustumCulled = false
  let image, target, valid = false

  function release() {
    valid = false
    image?.dispose()
    target?.dispose()
    image = target = undefined
    quad.material.uniforms.image.value = quad.material.uniforms.depth.value = null
  }

  function capture(mesh) {
    const { width, height } = renderer.domElement
    if (!target || target.width !== width || target.height !== height) {
      release()
      image = new T.FramebufferTexture(width, height)
      target = new T.WebGLRenderTarget(width, height, {
        depthTexture: new T.DepthTexture(width, height),
        format: T.RedFormat,
      })
      quad.material.uniforms.image.value = image
      quad.material.uniforms.depth.value = target.depthTexture
    }
    const hidden = []
    mesh.visible = false
    try {
      renderer.render(scene, camera)
      renderer.copyFramebufferToTexture(image)
      scene.traverseVisible(o => {
        if (o.isMesh && o.material.depthWrite === false) hidden.push(o)
      })
      for (const o of hidden) o.visible = false
      scene.overrideMaterial = depthOnly
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      valid = true
    } finally {
      renderer.setRenderTarget(null)
      scene.overrideMaterial = null
      for (const o of hidden) o.visible = true
      mesh.visible = true
    }
  }

  return {
    invalidate() { valid = false },
    release,
    draw(mesh) {
      if (!valid) capture(mesh)
      renderer.render(quad, camera)
      renderer.autoClear = false
      try { renderer.render(mesh, camera) }
      finally { renderer.autoClear = true }
    },
    dispose() {
      release()
      quad.geometry.dispose()
      quad.material.dispose()
      depthOnly.dispose()
    },
  }
}
