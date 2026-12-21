import * as T from 'three'

// Row-major tiles of 707_Emporio0. Reuse the original UV layout and material.
const labels = [
  ['SUL DE MINAS', 'DARK ROAST'],
  null,
  null,
  null,
  ['BLACK TEA', 'LOOSE LEAF'],
  ['CHAMOMILE', 'FLOWERS'],
  ['CERRADO', 'LIGHT ROAST'],
  ['MOGIANA', 'MEDIUM ROAST'],
  ['DEMERARA', 'CANE SUGAR'],
  ['BROWN', 'SUGAR'],
  ['OAT', 'FLOUR'],
  ['HIBISCUS', 'PETALS'],
  ['CACAO', '100% PURE'],
  ['MATCHA', 'STONE GROUND'],
  ['CINNAMON', 'GROUND'],
  ['CHAI', 'SPICE BLEND'],
]

export function pantryInk() {
  // Rasterize one reusable tile at a time. Only an R8 mask reaches the GPU.
  const tile = document.createElement('canvas')

  tile.width = 384
  tile.height = 224
  const ctx = tile.getContext('2d', { willReadFrequently: true })
  const data = new Uint8Array(1536 * 896)

  ctx.textAlign = 'center'
  ctx.strokeStyle = ctx.fillStyle = 'white'
  labels.forEach((pair, id) => {
    if (!pair) return

    ctx.clearRect(0, 0, 384, 224)
    ctx.lineWidth = 3
    ctx.strokeRect(17, 15, 350, 194)
    ctx.lineWidth = 1.5
    ctx.strokeRect(23, 21, 338, 182)
    ctx.beginPath()
    ctx.ellipse(192, 44, 10, 16, -0.24, 0, Math.PI * 2)
    ctx.moveTo(188, 29)
    ctx.bezierCurveTo(201, 38, 182, 48, 196, 59)
    ctx.stroke()
    ctx.fillRect(62, 139, 260, 3)

    for (const [i, text] of pair.entries()) {
      ctx.font = 'bold ' + (i ? 26 : 47) + 'px Georgia, serif'
      ctx.fillText(text, 192, i ? 179 : 118, 309)
    }

    const rgba = ctx.getImageData(0, 0, 384, 224).data

    for (let y = 0; y < 224; y++)
      for (let x = 0; x < 384; x++)
        data[((id >> 2) * 224 + y) * 1536 + (id % 4) * 384 + x] = rgba[(y * 384 + x) * 4 + 3]
  })
  const map = new T.DataTexture(data, 1536, 896, T.RedFormat)

  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true

  return map
}

export function applyInk(shader, map) {
  shader.uniforms.pantryMask = { value: map }
  shader.fragmentShader =
    'uniform sampler2D pantryMask;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    #include <map_fragment>
    vec2 cellUV=fract(vMapUv)*4.;
    vec2 cell=floor(cellUV);
    float id=cell.x+cell.y*4.;
    bool bag=id==0.||id==6.||id==7.;
    vec2 extent=bag?vec2(.80,.30):vec2(.30,.402);
    vec2 labelUV=(fract(cellUV)-vec2(.5,.571))/extent+.5;
    vec2 gradX=dFdx(vMapUv)/extent,gradY=dFdy(vMapUv)/extent;
    float span=max(length(gradX),length(gradY));
    if((id==0.||id>=4.) && all(lessThan(abs(labelUV-.5),vec2(.5))) && span<.05){
      float ink=textureGrad(pantryMask,(cell+labelUV)*.25,gradX,gradY).r;
      bool green=id==6.||id==8.||id==11.||id==13.;
      vec3 paper=green?vec3(.022,.046,.027):vec3(.026,.016,.012);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(paper,vec3(.98,.73,.42),ink),1.-smoothstep(.018,.05,span));
    }
  `,
    )
}
