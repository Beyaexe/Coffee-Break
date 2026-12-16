import * as T from 'three'

// The two channels interpolate between the bottom three rings in v027.
// Rebuild them after GLB decoding so UV seams and meshopt reordering are harmless.
export function createIvy(root, camera) {
  const meshes = ['HangingIvy_Leaf', 'HangingIvy_Runner'].map(name => root.getObjectByName(name))
  const bend = new T.Vector4()
  const point = new T.Vector3()
  for (const mesh of meshes) {
    const geometry = mesh.geometry
    const positions = geometry.attributes.position
    const weights = new Float32Array(positions.count * 2)
    mesh.updateWorldMatrix(true, false)
    for (let i = 0; i < positions.count; i++) {
      const h = point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld).y
      weights[2*i] = T.MathUtils.clamp((2.291-h)/.376, 0, 1)
      weights[2*i+1] = T.MathUtils.clamp((2.556-h)/.265, 0, 1)
    }
    geometry.setAttribute('ivyBend', new T.BufferAttribute(weights, 2))
    geometry.computeBoundingSphere()
    geometry.boundingSphere.radius += .03
    const original = mesh.material
    const material = original.clone()
    material.customProgramCacheKey = () => original.customProgramCacheKey() + '/ivy'
    material.onBeforeCompile = function(shader, renderer) {
      original.onBeforeCompile.call(this, shader, renderer)
      shader.uniforms.lean = { value: bend }
      shader.vertexShader = 'attribute vec2 ivyBend; uniform vec4 lean;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          transformed.xz += ivyBend.x * lean.xy + ivyBend.y * lean.zw;
        `)
    }
    mesh.material = material
  }
  const frustum = new T.Frustum(), projection = new T.Matrix4()
  const tip = new T.Box3(new T.Vector3(.24,1.89,-2.59), new T.Vector3(.61,2.56,-2.33))
  let t = 0
  return {
    meshes, bend,
    visible() {
      camera.updateMatrixWorld()
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      return frustum.setFromProjectionMatrix(projection).intersectsBox(tip)
    },
    reset() { bend.set(0,0,0,0) },
    advance(dt) {
      t += Math.min(dt, .15)
      const breath = .66 + .21*Math.sin(.57*t) + .13*Math.sin(.97*t)
      const phase = 1.53*t + .32*Math.sin(.83*t)
      const sway = .8*Math.sin(phase) + .2*Math.sin(2.67*t)
      bend.set(.021*breath*sway, .007*breath*Math.sin(1.91*t),
        .006*breath*Math.sin(phase+.38), .002*breath*Math.sin(1.91*t+.41))
    },
  }
}
