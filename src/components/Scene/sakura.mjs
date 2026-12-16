import * as T from 'three'

// Apply one continuous field to the merged wood, pedicels and instanced flowers.
// The three small-angle rotations use the branch forks in v027 as pivots.
const sway = `
  #include <begin_vertex>
  mat4 localToScene = modelMatrix;
  #ifdef USE_INSTANCING
    localToScene = modelMatrix * instanceMatrix;
  #endif
  vec3 p = (localToScene * vec4(transformed,1.)).xyz;
  float low = (1. - smoothstep(-3.73,-3.39,p.x))*smoothstep(1.36,1.99,p.y);
  float crown = smoothstep(2.32,3.44,p.y);
  float reach = smoothstep(-3.12,-1.75,p.x);
  // Keep the lantern knot and the flower beside the rafter at rest.
  float clearance = smoothstep(.39,.69,distance(p,vec3(-2.493,3.606,-1.69)))
                  * smoothstep(.22,.51,distance(p,vec3(-2.075,3.23,-2.105)));
  float a = p.y - 1.37;
  float b = p.y - 2.32;
  float c = p.x + 2.83;
  vec3 shift = vec3(a,-p.x-3.36,-.38*a) * (low * branchWind.x)
             + clearance * (vec3(b,-p.x-3.38,.5*b) * (crown * branchWind.y)
             + vec3(0.,-.45*c,-c) * (reach * branchWind.z));
  // v027 has uniform flower scales and translation-only merged branches.
  #ifdef USE_INSTANCING
    transformed += (shift * mat3(instanceMatrix)) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
  #else
    transformed += shift;
  #endif
`

export function withSakura(foliage, root, camera) {
  const wind = new T.Vector3()
  const meshes = []
  const materials = new Map()
  const area = new T.Box3()
  root.getObjectByName('Sakura').traverseVisible(mesh => {
    if (!mesh.isMesh) return
    const sources = mesh.userData.sources ?? [mesh.name]
    if (!sources.every(name => /^Sakura(?:06_(Flor|Pedicelos)|_(Branch|Entry|Twig))/.test(name))) return
    const original = mesh.material
    if (!materials.has(original)) {
      const material = original.clone()
      material.customProgramCacheKey = () => original.customProgramCacheKey() + '/sakura'
      material.onBeforeCompile = function(shader, renderer) {
        original.onBeforeCompile.call(this, shader, renderer)
        shader.uniforms.branchWind = { value: wind }
        shader.vertexShader = 'uniform vec3 branchWind;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', sway)
      }
      materials.set(original, material)
    }
    mesh.material = materials.get(original)
    meshes.push(mesh)
    area.expandByObject(mesh)
    const bounds = mesh.isInstancedMesh ? mesh : mesh.geometry
    bounds.computeBoundingSphere()
    bounds.boundingSphere.radius += .035
  })
  area.expandByScalar(.035)
  area.min.y = 1.36
  const view = new T.Matrix4(), frustum = new T.Frustum()
  let visible = false, time = 0
  return {
    meshes: [...foliage.meshes, ...meshes],
    get active() { return visible || foliage.active },
    visible() {
      const plants = foliage.visible()
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      visible = frustum.setFromProjectionMatrix(view).intersectsBox(area)
      if (!visible) wind.setScalar(0)
      for (const mesh of meshes) {
        if (visible) mesh.layers.enable(1)
        else mesh.layers.disable(1)
      }
      return visible || plants
    },
    reset() {
      visible = false
      wind.setScalar(0)
      foliage.reset()
    },
    advance(dt) {
      foliage.advance(dt)
      if (!visible) return
      time += Math.min(.15, dt)
      const gust = (.68 + .21*Math.sin(.55*time) + .11*Math.sin(.87*time)) *
        T.MathUtils.smoothstep(time, 0, 1)
      const wave = 1.18*time + .32*Math.sin(.72*time)
      wind.set(
        .009*(.78*Math.sin(wave+.56)+.22*Math.sin(time*2.11)),
        .005*Math.sin(wave),
        .008*(.82*Math.sin(wave-.48)+.18*Math.sin(1.94*time)),
      ).multiplyScalar(gust)
    },
  }
}
