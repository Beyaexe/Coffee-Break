import { createRenderDiagnostics } from './renderDiagnostics.mjs'
import { needsLightingCapture } from './lightingCadence.mjs'
import { pantryInk, applyInk } from './pantry.mjs'
import { installRadio } from './radio3d.mjs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { prepare } from './coffee.mjs'
import rig from './rig.json'
import { navigation, overviewZoom } from './navigation.mjs'
import { loadLightMaps, createWindowLight, windowFill, strips } from './windowLight.mjs'
import { withSakura } from './sakura.mjs'
import { createFoliage } from './foliage.mjs'
import { createBackdrop } from './backdrop.mjs'
import { createDiscovery } from './discovery.mjs'
import { installPetals } from './petals.mjs'
import { createAnimations } from './animation.ts'
import { createMotion } from './motion.ts'
import { visitClimate } from './weather.ts'
import { installRain } from './rain.mjs'

// Um renderizador por canvas. O cancelamento libera os recursos ao desmontar a cena.
export async function mountCafe(canvas, status, select, signal, reduced = false, onRenderError) {
  const mobile =
    Math.min(innerWidth, innerHeight) <= 600 ||
    (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches)
  const model = reduced ? 'coffee-break-safe' : mobile ? 'coffee-break-mobile' : 'coffee-break'

  canvas.dataset.model = model
  const scene = new T.Scene()
  const cleanup = []
  const bitmaps = new Set()

  function closeBitmaps() {
    for (const image of bitmaps) image.close()

    bitmaps.clear()
  }

  const release = () => {
    cleanup.reverse().forEach((fn) => fn())
    const resources = new Set()

    scene.traverse((o) => {
      if (o.geometry) resources.add(o.geometry)
      if (o.shadow) resources.add(o.shadow)
      if (o.isInstancedMesh) resources.add(o)
      for (const mat of [o.material].flat().filter(Boolean)) {
        resources.add(mat)

        for (const x of Object.values(mat)) if (x?.isTexture) resources.add(x)
      }
    })

    for (const x of resources) x.dispose()

    closeBitmaps()
  }

  signal.addEventListener('abort', release, { once: true })
  const failure = (code, message, cause) => Object.assign(new Error(message, { cause }), { code })

  status('starting')
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js')

  signal.throwIfAborted()
  canvas.dataset.boot = 'download'
  status('downloading')
  const url = new URL(import.meta.env.BASE_URL + `models/${model}.glb`, document.baseURI)
  const radioFile = fetch(new URL('radio.glb', url), { signal })
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .catch(() => null)
  const menuPatchFile = new T.TextureLoader()
    .loadAsync(new URL('daily-guestbook.webp', url).href)
    .then((texture) => {
      if (signal.aborted) {
        texture.dispose()

        return null
      }

      cleanup.push(() => texture.dispose())
      texture.colorSpace = T.SRGBColorSpace
      texture.flipY = false
      texture.anisotropy = 4

      return texture
    })
    .catch(() => null)
  let bytes, lightMaps

  try {
    const modelFile = fetch(url, { signal }).then((response) => {
      if (!response.ok) throw Error('HTTP ' + response.status)
      return response.arrayBuffer()
    })
    const files = await Promise.all([modelFile, loadLightMaps(signal)])

    bytes = files[0]
    lightMaps = files[1]
  } catch (cause) {
    throw failure('network', 'Scene download failed', cause)
  }

  signal.throwIfAborted()
  status('loading')
  const loader = new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder)
  let missingResource = false
  // GLTFLoader can resolve with null maps after an image decoding error.
  loader.manager.onError = () => {
    missingResource = true
  }
  canvas.dataset.boot = 'decode'
  const { scene: root } = await loader.parseAsync(bytes, new URL('.', url).href)

  bytes = null
  // GLTFLoader can share a decoded ImageBitmap between many materials.
  root.traverse((o) => {
    if (!o.material) return
    for (const material of [o.material].flat()) {
      for (const map of Object.values(material)) {
        if (map?.isTexture && typeof map.image?.close === 'function') bitmaps.add(map.image)
      }
    }
  })

  if (signal.aborted) closeBitmaps()
  signal.throwIfAborted()
  scene.add(root)
  if (missingResource || !root.children.length) throw Error('Incomplete GLB')

  // Do not reserve a drawing buffer for a pending transfer or an invisible tab.
  canvas.dataset.boot = 'context'
  function frame() {
    signal.throwIfAborted()
    return new Promise((resolve, reject) => {
      const id = requestAnimationFrame(() => {
        signal.removeEventListener('abort', cancel)
        resolve()
      })
      function cancel() {
        cancelAnimationFrame(id)
        reject(signal.reason)
      }
      signal.addEventListener('abort', cancel, { once: true })
    })
  }

  await frame()
  signal.throwIfAborted()
  status('starting')
  const antialias = !reduced || !mobile
  const context =
    canvas.getContext('webgl2', { antialias, stencil: true }) ??
    canvas.getContext('webgl2', { antialias }) ??
    canvas.getContext('webgl2', { antialias: false })

  if (!context) throw Error('Ative o WebGL 2 para visitar a cafeteria.')

  const stencil = !!context.getContextAttributes()?.stencil
  const r = new T.WebGLRenderer({ canvas, context, antialias, stencil })
  const gl = r.getContext()
  function checkContext() {
    signal.throwIfAborted()

    if (gl.isContextLost()) throw failure('context-lost', 'WebGL context lost')
  }

  let shaderFailed = false

  r.debug.onShaderError = (context, program) => {
    shaderFailed = true
    console.error(context.getProgramInfoLog(program))
  }



  r.toneMapping = T.AgXToneMapping
  r.info.autoReset = false
  signal.addEventListener('abort', () => r.dispose(), { once: true })
  checkContext()
  status('loading')

  scene.background = new T.Color(0x151618)
  const V = (a) => new T.Vector3(...a)
  const w = rig.width / 2,
    h = (w * 818) / 1320,
    c = new T.OrthographicCamera(-w, w, h, -h, 0.01, 80)

  c.position.copy(V(rig.cam.pos))
  c.up.copy(V(rig.cam.up))
  c.lookAt(c.position.clone().add(V(rig.cam.dir)))
  const target = c.position.clone().addScaledVector(V(rig.cam.dir), 15)

  c.up.set(0, 1, 0)
  c.lookAt(target)
  c.updateProjectionMatrix()

  const ctl = new OrbitControls(c, canvas)

  cleanup.push(() => ctl.dispose())
  ctl.target.copy(target)
  ctl.update()
  ctl.enabled = false
  let preview = false
  let closeDetail = false
  let eco = reduced
  let radioActive = !reduced && !mobile

  let lastWidth = 0, lastHeight = 0
  function fitStage() {
    const width = Math.max(1, canvas.clientWidth),
      height = Math.max(1, canvas.clientHeight)
    if (mobile && lastWidth && (lastWidth !== width || lastHeight !== height)) backdrop.release()
    lastWidth = width
    lastHeight = height
    const compact = mobile || Math.min(width, height) <= 600
    // Economy stops idle draws. Only WebGL recovery has a separate pixel cap.
    const limit = compact ? 1080 : 1920
    const pixels = reduced
      ? compact ? 460000 : 1250000
      : compact
        ? radioActive
          ? 460000
          : closeDetail
            ? 830000
            : 610000
        : 2073600
    const scale = Math.min(
      devicePixelRatio,
      compact ? 2 : 3,
      limit / Math.min(width, (height * 1320) / 818),
      Math.sqrt(pixels / (width * height)),
    )
    const rw = Math.max(1, Math.round(width * scale)),
      rh = Math.max(1, Math.round(height * scale))

    preview = false
    if (canvas.width !== rw || canvas.height !== rh) r.setSize(rw, rh, false)
    // Em telas largas, ampliar o campo lateral sem cortar o topo ou a base.
    const aspect = width / height

    c.top = Math.max(w / aspect, h * 1.08)
    c.right = c.top * aspect
    c.left = -c.right
    c.bottom = -c.top
    c.updateProjectionMatrix()
  }

  c.zoom = overviewZoom(canvas)
  fitStage()
  // Materiais, iluminação indireta, mapa de contato e vidros aprovados na Web 07.8 R2.
  const mats = new Set()

  root.traverse((o) => {
    if (o.material) mats.add(o.material)
  })
  const physical = new Map([...mats].filter((m) => m.transmission).map((m) => [m, m.transmission]))

  for (const m of mats) {
    if (m.transmission) {
      {
        m.transmission = 0
        m.transparent = true
        m.opacity = m.name.includes('Vitrine') ? 0.09 : m.name.includes('Cristal') ? 0.14 : 0.77
        m.depthWrite = false
        m.side = T.FrontSide
      }
    }
  }

  const menuPatch = await menuPatchFile

  checkContext()
  const slateMaterial = root.getObjectByName('DailySpecials_Slate')?.material
  const batch = prepare(root)
  const ink = reduced ? null : pantryInk()

  if (ink) cleanup.push(() => ink.dispose())

  const data = await radioFile

  checkContext()
  const receiver =
    data &&
    (await new GLTFLoader()
      .parseAsync(data, '')
      .then((g) => g.scene.getObjectByName('CoffeeBreak_Radio'))
      .catch(() => null))

  checkContext()

  if (receiver) {
    root.add(receiver)
    receiver.updateWorldMatrix(true, false)
    mats.add(receiver.material)
  }
  for (const m of mats) {
    if (m.map) m.map.anisotropy = 4
    if (m.sheen) m.sheen *= 0.12
    if (m.emissiveMap || /CS708/.test(m.name)) m.emissiveIntensity *= 1.24

    const labeled = ink && m.name.includes('Emporio') && m.metalness === 0
    const patchSlate = menuPatch && m === slateMaterial
    // The metallic channel contributes zero. Keep the packed roughness map.
    if (labeled) m.metalnessMap = null

    m.onBeforeCompile = (shader) => {
      if (labeled) applyInk(shader, ink)
      if (patchSlate) {
        shader.uniforms.guestbookMenuPatch = { value: menuPatch }
        shader.fragmentShader = 'uniform sampler2D guestbookMenuPatch;\n' + shader.fragmentShader
        // A small patch over the original atlas, preserving every other illustrated surface.
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D(map, vMapUv);
  vec2 patchUV = (vMapUv * 3072.0 - vec2(810.0, 680.0)) / vec2(600.0, 170.0);
  if (all(greaterThanEqual(patchUV, vec2(0.0))) && all(lessThanEqual(patchUV, vec2(1.0)))) {
    vec2 edge = min(patchUV, 1.0 - patchUV) * vec2(600.0, 170.0);
    sampledDiffuseColor = mix(sampledDiffuseColor, texture2D(guestbookMenuPatch, patchUV), smoothstep(0.0, 3.0, min(edge.x, edge.y)));
  }
  diffuseColor *= sampledDiffuseColor;
#endif
`,
        )
      }

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        `
 #include <tonemapping_fragment>
 gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(1.08,1.12,1.135));
 `,
      )

      if (/Vitrine|Cristal/.test(m.name))
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float edge=pow(1.-abs(normal.z),3.);
 diffuseColor.a+=.39*edge;
 outgoingLight+=vec3(.42,.49,.59)*edge;
 #include <opaque_fragment>`,
        )
    }
    m.customProgramCacheKey = () =>
      patchSlate
        ? 'guestbook-menu'
        : /Vitrine|Cristal/.test(m.name)
          ? 'edge'
          : labeled
            ? 'pantry'
            : 'regular'
  }

  canvas.dataset.boot = 'environment'
  status('lighting')
  await frame()
  checkContext()
  const gen = new T.PMREMGenerator(r),
    room = new RoomEnvironment(),
    env = gen.fromScene(room, 0.04)

  cleanup.push(() => env.dispose())
  scene.environment = env.texture
  scene.environmentIntensity = 0.085
  room.dispose()
  gen.dispose()
  await frame()
  checkContext()
  scene.add(new T.HemisphereLight(0xffe4f5, 0xff9673, 0.32))
  const buf = document.createElement('canvas')

  buf.width = buf.height = 128
  const ctx = buf.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)

  for (const [x, a] of [
    [0, 0.39],
    [0.22, 0.22],
    [0.5, 0.065],
    [1, 0],
  ])
    g.addColorStop(x, 'rgba(255,255,255,' + a + ')')

  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const glow = new T.SpriteMaterial({
    map: new T.CanvasTexture(buf),
    color: 0xff9834,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })

  RectAreaLightUniformsLib.init()
  r.shadowMap.enabled = true
  r.shadowMap.autoUpdate = false
  r.shadowMap.needsUpdate = true
  root.traverse((o) => {
    if (o.isMesh) {
      o.receiveShadow = true
      o.castShadow =
        !o.material.transparent && !o.material.transmission && !o.material.name.includes('Vista')
    }
  })

  for (const l of rig.lights) {
    const col = new T.Color(...l.color),
      power = l.power / (4 * Math.PI)
    let light

    if (l.type === 'AREA')
      light = new T.RectAreaLight(col, l.power / (Math.PI * l.size * l.sy), l.size, l.sy)
    else if (l.type === 'SPOT' || l.name === 'Teste.010') {
      light = new T.SpotLight(col, power, 0, l.angle / 2 || 1.23, l.angle ? 0.86 : 0.4)
      light.target.position.copy(l.angle ? V(l.pos).add(V(l.dir)) : new T.Vector3(0, 0, 0))
      scene.add(light.target)
      light.castShadow = true
      light.shadow.mapSize.setScalar(reduced ? 512 : 1024)
      light.shadow.normalBias = 0.009
      light.shadow.bias = -0.0003
    } else light = new T.PointLight(col, power)

    light.position.copy(V(l.pos))

    if (l.type === 'AREA') {
      light.up.copy(V(l.up))
      light.lookAt(V(l.pos).add(V(l.dir)))
    }

    {
      if (l.type === 'POINT') {
        light.distance = l.name === 'Teste.008' ? 4 : 2.25

        if (/00[12456]$/.test(l.name)) {
          const halo = new T.Sprite(glow)

          halo.position.copy(light.position)
          halo.scale.setScalar(0.96)
          scene.add(halo)
        }
      }
      if (l.type === 'AREA') light.intensity *= l.name.includes('Vitrine') ? 1.35 : 0.78
      if (l.name === 'Teste.010') light.intensity *= 0.8
    }
    light.name = l.name
    scene.add(light)
  }

  const lights = scene.children.filter((x) => x.isLight),
    lamps = scene.children.filter((x) => x.isSprite)
  const initialLights = lights.map((x) => [
    x.intensity,
    x.color.clone(),
    x.distance,
    x.groundColor?.clone(),
  ])
  const originals = [...mats].map((x) => [x, x.emissiveIntensity])
  const rgb = { value: new T.Vector3() },
    albedo = { value: 0 }
  const receivers = new Set(
    [...mats].filter((m) =>
      /Ladrilho|Junta do piso|Lã alta|Lã crua|Fio coco|Fibra curta/.test(m.name),
    ),
  )

  const contactCam = new T.OrthographicCamera(-4, 4, 4, -4, 0.002, 1.25)

  contactCam.position.set(0, -0.002, 0)
  contactCam.up.set(0, 0, 1)
  contactCam.lookAt(0, 0, 0)
  const mask = new T.WebGLRenderTarget(768, 768),
    temp = new T.WebGLRenderTarget(768, 768, { depthBuffer: false }),
    blur = temp.clone()
  const proxy = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying float h;
void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
p=modelMatrix*p;h=p.y;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying float h;void main(){gl_FragColor=vec4(exp(-max(h-.017,0.)*24.),exp(-max(h,0.)*2.7),0.,1.);}`,
  })
  const quad = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const filter = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { src: { value: null }, axis: { value: new T.Vector2() } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
uniform sampler2D src;uniform vec2 axis;varying vec2 v;
void main(){
 vec2 accum=vec2(0.);float w=0.;
 for(int i=-16;i<=16;i++){
 float k=float(i);float a=exp(-k*k*.014);
 accum.r+=texture2D(src,v+axis*k*.48).r*a;
 accum.g+=texture2D(src,v+axis*k*2.35).g*a;w+=a;
 }
 gl_FragColor=vec4(accum/w,0.,1.);
}`,
  })

  quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), filter))

  function updateContact() {
    const hidden = [],
      bg = scene.background,
      shadow = r.shadowMap.needsUpdate

    r.shadowMap.needsUpdate = false
    scene.traverseVisible((o) => {
      if (
        o.isSprite ||
        (o.isMesh &&
          (/^(FloorSurface|Plinth|DiningRug|WelcomeMat)/.test(o.name) ||
            receivers.has(o.material) ||
            o.material.transparent ||
            new T.Box3().setFromObject(o).min.y > 1.2))
      )
        hidden.push(o)
    })

    for (const o of hidden) o.visible = false

    scene.background = new T.Color(0)
    scene.overrideMaterial = proxy
    r.info.reset()
    r.setRenderTarget(mask)
    canvas.dataset.boot = 'contact'
    r.render(scene, contactCam)
    scene.overrideMaterial = null
    scene.background = bg

    for (const o of hidden) o.visible = true

    filter.uniforms.src.value = mask.texture
    filter.uniforms.axis.value.set(1 / 768, 0)
    r.setRenderTarget(temp)
    r.render(quad, flat)
    filter.uniforms.src.value = temp.texture
    filter.uniforms.axis.value.set(0, 1 / 768)
    r.setRenderTarget(blur)
    r.render(quad, flat)
    r.setRenderTarget(null)
    mask.dispose()
    temp.dispose()
    r.shadowMap.needsUpdate = shadow
  }

  updateContact()

  const shelfFill = { value: 0 },
    rugFill = { value: 1 },
    occ = { value: 0 },
    wide = { value: 0 },
    fall = { value: 0 },
    bounce = { value: 0 }
  const fillCode =
    'vec3 wp=((vec4(geometryPosition,1.)-viewMatrix[3])*viewMatrix).xyz;\nfloat edgeX=smoothstep(2.34,3.52,abs(wp.x+.15));\nfloat edgeFront=smoothstep(1.33,2.83,wp.z);\nfloat side=max(edgeX*.86,edgeFront*smoothstep(-.66,1.,wp.x));\nfloat interior=1.-uFall*side;\nfloat occlusion=1.;\nif(uGround>.5 && wp.y<.07 && wp.y>-.008){\n vec2 contact=texture2D(uContact,wp.xz*.125+.5).rg;\n occlusion=1.-min(.97,contact.x*uOcc+contact.y*uWide*(uGround>1.5?uRug:1.))*(1.-smoothstep(.02,.07,wp.y));\n}\nvec3 tint=mix(vec3(1.),vec3(.68,.65,1.04),side*uFall);\nreflectedLight.indirectDiffuse*=tint*interior;\nreflectedLight.indirectSpecular*=mix(vec3(1.),tint*interior,.8);\nvec3 delta=wp-vec3(.564,.726,1.938);\nfloat lamp=1./(1.+dot(delta,delta)*8.);\ndelta=wp-vec3(-3.279,.205,-.906);\nlamp+=1./(1.+dot(delta,delta)*9.);\ndelta=wp-vec3(2.718,.933,-2.471);\nlamp+=.7/(1.+dot(delta,delta)*10.);\nfloat back=smoothstep(.45,2.8,-wp.z)*smoothstep(.2,1.15,wp.y);\nreflectedLight.indirectDiffuse+=material.diffuseColor*uBounce*(vec3(.34,.099,.027)*lamp+vec3(.09,.028,.012)*back);\nvec3 shelfDist=(wp-vec3(2.78,1.51,1.79))*vec3(2.9,1.15,1.48);reflectedLight.indirectDiffuse+=material.diffuseColor*vec3(.39,.214,.11)*uShelves*exp(-dot(shelfDist,shelfDist));reflectedLight.indirectDiffuse*=occlusion;\nreflectedLight.indirectSpecular*=mix(1.,occlusion,.75);\r\n'
  // Preservar o laço das luzes de área no GLSL em vez de repetir seu corpo.
  // Se o trecho do Three.js mudar, manter o código original da biblioteca.
  const lightChunk = T.ShaderChunk.lights_fragment_begin.replace(
    /#pragma unroll_loop_start\s*(for \( int i = 0; i < NUM_RECT_AREA_LIGHTS; i \+\+ \) \{[^{}]*\})\s*#pragma unroll_loop_end/,
    '$1',
  )

  for (const mat of mats) {
    const prev = mat.onBeforeCompile

    mat.onBeforeCompile = function (s, ...args) {
      prev.call(this, s, ...args)
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', lightChunk)
      Object.assign(s.uniforms, daylight.uniforms, {
        uShelves: shelfFill,
        uRug: rugFill,
        uGround: {
          value: receivers.has(mat) ? (/Lã/.test(mat.name) ? 2 : 1) : 0,
        },
        uContact: { value: blur.texture },
        uFall: fall,
        uOcc: occ,
        uWide: wide,
        uBounce: bounce,
      })
      s.fragmentShader =
        strips +
        'uniform vec3 windowTint;uniform sampler2D uContact;uniform float uShelves,uRug,uGround,uOcc,uWide,uFall,uBounce;\n' +
        s.fragmentShader.replace(
          '#include <aomap_fragment>',
          '#include <aomap_fragment>\n' + fillCode + windowFill,
        )
      s.uniforms.uGrade = rgb
      s.uniforms.uAlbedo = albedo
      s.fragmentShader =
        'uniform vec3 uGrade;uniform float uAlbedo;\n' +
        s.fragmentShader
          .replace('vec3(1.08,1.12,1.135)', 'uGrade')
          .replace(
            '#include <opaque_fragment>',
            'outgoingLight=mix(outgoingLight,diffuseColor.rgb,uAlbedo);\n#include <opaque_fragment>',
          )
    }
  }

  const tuned = {
    reach: true,
    soft: true,
    top: 1,
    front: 0.68,
    range: 3.5,
    points: 1.4,
    arm: 0.38,
    env: 0.075,
    bar: 1.32,
    cake: 1.16,
    fall: 0.46,
    bounce: 0.4,
    grade: [1.072, 1.125, 1.135],
    cool: true,
    hemi: 0.37,
    reading: 0.72,
    entry: 1.2,
    corner: 1.45,
    desk: 0.88,
  }
  const candidate = {
    rug: 0.2,
    shelf: 0.35,
    reach: true,
    soft: true,
    top: 1.05,
    front: 0.79,
    range: 2.76,
    points: 1.4,
    arm: 0.22,
    env: 0.072,
    bar: 1.32,
    cake: 1.16,
    fall: 0.365,
    bounce: 0.46,
    grade: [1.026, 1.116, 1.17],
    cool: true,
    hemi: 0.42,
    reading: 0.72,
    entry: 1.2,
    corner: 1.45,
    desk: 0.82,
    occ: 1.18,
    wide: 3.2,
    radius: 5.5,
    local: 0.87,
    ceil: 0.6,
    factors: [
      1.25, 1.1, 0.55, 0.4, 0.96, 0.7, 1.02, 0.67, 0.43, 0.92, 1.1, 1.25, 0.55, 0.56, 0.97, 0.86,
      0.88, 0.55,
    ],
  }

  const localShadow = lights.filter((l) => l.isPointLight && /00[123456]$/.test(l.name))

  for (const l of localShadow) {
    if (!/00[356]$/.test(l.name)) continue

    l.castShadow = true
    l.shadow.mapSize.setScalar(256)
    l.shadow.camera.near = l.name === 'Teste.005' ? 0.325 : 0.22
    l.shadow.camera.far = 3.5
    l.shadow.camera.updateProjectionMatrix()
    l.shadow.bias = -0.00065
    l.shadow.normalBias = 0.009
    l.shadow.radius = 3.25
  }

  function balance(p) {
    for (const l of localShadow) {
      l.distance = l.castShadow ? 3.5 : (p.range ?? 2.45)
      l.shadow.intensity = p.local ?? 0.88
      l.shadow.radius = p.radius ?? 3.25

      if (l.name === 'Teste.005') l.intensity *= p.reading ?? 1
      if (l.name === 'Teste.006') l.intensity *= p.entry ?? 1
      if (l.name === 'Teste.004') l.intensity *= p.desk ?? 1
      if (l.name === 'Teste.003') l.intensity *= p.corner ?? 1
    }
    for (const l of lights)
      if (l.isSpotLight && l.name === 'Teste.010') l.shadow.intensity = p.ceil ?? 0.66
  }

  function apply(p) {
    shelfFill.value = p.shelf ?? 0
    rugFill.value = p.rug ?? 1
    occ.value = p.occ || 0
    wide.value = p.wide || 0
    fall.value = p.fall || 0
    bounce.value = p.bounce || 0
    rgb.value.fromArray(p.grade || [1.08, 1.12, 1.135])
    albedo.value = +!!p.albedo
    scene.environmentIntensity = p.noenv ? 0 : (p.env ?? 0.085)

    for (const [x, v] of originals) if (v !== undefined) x.emissiveIntensity = p.noemit ? 0 : v
    for (const x of lamps) x.visible = !p.nohalo

    lights.forEach((l, i) => {
      const [power, color, range, ground] = initialLights[i]

      l.intensity = power
      l.color.copy(color)

      if (range != null) l.distance = range
      if (l.isHemisphereLight) {
        l.groundColor.copy(ground)

        if (p.cool) {
          l.color.setRGB(0.46, 0.44, 1)
          l.groundColor.setRGB(0.32, 0.145, 0.085)
          l.intensity = p.hemi ?? 0.36
        }
        if (p.noenv) l.intensity = 0
      }
      if (l.isSpotLight) {
        const top = l.name === 'Teste.010'

        if (top && p.reach) {
          l.distance = 0
          l.shadow.camera.far = 10
          l.shadow.camera.updateProjectionMatrix()
          l.intensity *= p.top ?? 1
        }
        if (!top) l.intensity *= p.front ?? 1

        l.shadow.intensity = p.noshadow || p.off === l.name ? 0 : 1
        l.shadow.normalBias = 0.004
        l.shadow.bias = -0.00014
        l.shadow.radius = p.soft ? (top ? 5.5 : 2.4) : 1
      }
      if (l.isPointLight || l.isRectAreaLight) {
        if (p.unlimited && l.isPointLight) l.distance = 0
        if (p.nolocal) l.intensity = 0
      }
      if (l.name.includes('Crepúsculo')) l.intensity *= p.window ?? 1
      if (l.isPointLight) {
        if (p.range && /^Teste\.00[123456]$/.test(l.name)) l.distance = p.range
        if (p.points && /^Teste\.00[123456]$/.test(l.name)) l.intensity *= p.points
        if (l.name === 'Teste.009') l.intensity *= p.arm ?? 1
        if (l.name === 'Teste.008') l.intensity *= p.blue ?? 1
        if (l.name === 'Teste.007' && p.petals) l.distance = p.petals
      }
      if (l.name.includes('Bancada')) l.intensity *= p.bar ?? 1
      if (l.name.includes('Vitrine')) l.intensity *= p.cake ?? 1
      if (p.neutral) {
        l.color.setRGB(1, 1, 1)

        if (l.groundColor) l.groundColor.setRGB(1, 1, 1)
      }
    })
    balance(p)

    if (p.factors) lights.forEach((l, i) => (l.intensity *= p.factors[i]))

    r.toneMappingExposure = p.exposure ?? 1
  }

  apply(candidate)

  const surfaces = new Set(mats),
    byName = (n) => root.getObjectByName(n)

  root.traverse((o) => {
    if (o.isMesh) surfaces.add(o.material)
  })
  const snapshot = [...surfaces].map((m) => [
    m,
    {
      roughness: m.roughness,
      metalness: m.metalness,
      sheen: m.sheen,
      opacity: m.opacity,
      side: m.side,
      transparent: m.transparent,
      depthWrite: m.depthWrite,
      emissiveIntensity: m.emissiveIntensity,
    },
  ])
  const front = { value: 1 },
    reflection = { value: 0 },
    leaf = { value: 0 },
    bean = { value: 0 }

  for (const m of surfaces) {
    const previous = m.onBeforeCompile,
      cache = m.customProgramCacheKey()
    const edge = /Vitrine|Cristal/.test(m.name)

    if (!edge) continue

    m.customProgramCacheKey = () => cache + 'Glass75'
    m.onBeforeCompile = function (s, ...rest) {
      previous.call(this, s, ...rest)

      if (edge) {
        Object.assign(s.uniforms, { uAngular: front, uGlass: reflection })
        s.fragmentShader =
          'uniform float uAngular,uGlass;\n' +
          s.fragmentShader
            .replace('diffuseColor.a+=.39*edge;', 'diffuseColor.a+=uAngular*.39*edge;')
            .replace(
              'outgoingLight+=vec3(.42,.49,.59)*edge;',
              `
 outgoingLight+=uAngular*vec3(.42,.49,.59)*edge;
 vec3 R75=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
 float long75=1.-smoothstep(.014,.065,abs(R75.y-.56));
 float light75=pow(max(dot(R75,normalize(vec3(-.46,.38,.79))),0.),18.);
 float catch75=long75*.5+light75*.35;
 outgoingLight+=uGlass*(vec3(.71,.82,1.)*(catch75+edge*.22)+reflectedLight.indirectSpecular*2.);
 diffuseColor.a+=uGlass*(.22*catch75+.075*edge);`,
            )
      }
    }
  }

  const glazes = [],
    bulbs = []

  root.traverseVisible((o) => {
    if (o.isMesh && physical.has(o.material)) glazes.push(o)
    if (o.isMesh && /Core$|Bulb$|PaperLantern\d_Shade/.test(o.name)) bulbs.push(o)
  })
  const originalLamps = lamps.map((x) => [x, x.position.clone(), x.scale.clone()])
  const panel = glazes.filter((x) => x.name.includes('Glazing_')),
    hopper = byName('Grinder_Hopper_Clear')
  const centers = originalLamps.map(
    ([x, pos]) =>
      bulbs
        .map((o) => new T.Box3().setFromObject(o).getCenter(new T.Vector3()))
        .sort((a, b) => a.distanceTo(pos) - b.distanceTo(pos))[0] || pos,
  )
  const proposed = {
    glass: 1,
    cloth: 1,
    glow: 1,
    pbr: 1,
    hot: 1.18,
    halo: 1.26,
    food: 1,
  }
  let haloActive = false

  function configure(v) {
    front.value = v.trans || v.reflectOnly ? 0 : 1
    reflection.value = v.glass || v.reflectOnly ? 1 : 0
    leaf.value = v.plants ? 1 : 0
    bean.value = v.beans ? 1 : 0

    for (const [m, s] of snapshot) {
      const n = m.name

      if (s.roughness !== undefined) m.roughness = s.roughness
      if (s.sheen !== undefined) m.sheen = s.sheen
      if (s.emissiveIntensity !== undefined) m.emissiveIntensity = s.emissiveIntensity
      if (physical.has(m)) {
        const was = m.transmission > 0

        m.transmission = v.trans ? physical.get(m) : 0
        m.opacity = v.trans ? 1 : s.opacity
        m.depthWrite = !!v.trans
        m.transparent = !v.trans
        m.side = v.trans || v.double ? T.DoubleSide : s.side

        if (v.glass)
          m.opacity = n.includes('Vitrine') ? 0.058 : n.includes('Cristal') ? 0.112 : s.opacity
        if (was !== !!v.trans || v.double || m.userData.wasDouble) m.needsUpdate = true

        m.userData.wasDouble = !!v.double
      }
      if (v.pbr) {
        if (/Tampo encerado/.test(n)) m.roughness *= 0.87
        if (/Inox escovado/.test(n)) m.roughness = Math.min(0.75, s.roughness * 1.13 + 0.025)
        if (/Junta do piso/.test(n)) m.roughness = Math.min(1, s.roughness + 0.04)
        if (/Ladrilho/.test(n)) m.roughness *= 0.93
        if (/Ganache|CremaII/.test(n)) m.roughness = Math.min(1, s.roughness * (v.food ?? 1.14))
      }
      if (v.cloth && s.sheen)
        m.sheen = Math.min(1, s.sheen * (/Moletom|Malha/.test(n) ? 3.4 : /Couro/.test(n) ? 1 : 1.8))
      if (v.glow && /Opalina|Lâmpada/.test(n)) m.emissiveIntensity *= v.hot ?? 1.2
      if (v.glow && /Skills/.test(n)) m.emissiveIntensity *= 0.83
    }
    if (hopper) hopper.visible = !v.noShell

    originalLamps.forEach(([x, pos, scale], i) => {
      x.position.copy(v.glow ? centers[i] : pos)
      x.scale.copy(scale).multiplyScalar(v.glow ? 1.28 : 1)
      x.visible = !v.nohalo
    })
    glow.opacity = v.glow ? (v.halo ?? 1.2) : 1
    glow.color.set(v.glow ? 0xffa44b : 0xff9834)
    haloActive = !!v.glow

    if (v.glow)
      originalLamps.forEach(([x, pos, scale], i) => {
        x.scale.copy(scale).multiplyScalar(i < 2 ? 0.97 : 1.14)
        x.position.addScaledVector(c.position.clone().sub(target).normalize(), v.shift ?? 0.19)
      })
    if (v.bellyOff) {
      for (const m of surfaces) if (m.name.includes('Barriga')) m.emissiveIntensity = 0
    }
    if (v.stripOff) {
      for (const m of surfaces) if (/Cafe$|Fita/.test(m.name)) m.emissiveIntensity = 0
    }
  }

  configure(proposed)
  const toward = new T.Vector3()

  function orientLamps() {
    if (!haloActive) return

    c.getWorldDirection(toward).negate()
    originalLamps.forEach(([x], i) =>
      x.position.copy(centers[i]).addScaledVector(toward, i < 2 ? 0.205 : 0.19),
    )
  }

  cleanup.push(() => {
    blur.dispose()
    proxy.dispose()
    filter.dispose()
    quad.traverse((o) => o.geometry?.dispose())
  })
  const daylight = createWindowLight(scene, c, lightMaps, mobile ? 32 : 96, mobile)

  cleanup.push(daylight.dispose)
  const animations = createAnimations(signal)
  const motion = createMotion(drawSafely, animations, signal, mobile)

  animations.economy(eco)
  const plants = withSakura(createFoliage(root, c, canvas), root, c)
  const foliage = daylight.wrap(plants)
  const radio = receiver && installRadio(receiver, scene, c, canvas, signal, motion.invalidate)
  const rain = visitClimate() === 'rain-window' ? installRain(scene, mobile) : null

  if (rain) {
    const now = new Date()

    rain.hour(now.getHours() + now.getMinutes() / 60)
    cleanup.push(rain.dispose)
  }

  const backdrop = createBackdrop(r, scene, c, foliage.meshes, daylight, rain?.meshes, batch.lod, reduced)

  cleanup.push(backdrop.dispose)
  let petals, discovery

  let lastChange = -Infinity
  function draw(ambientOnly = false) {
    // Hysteresis avoids reallocating targets on every pinch frame.
    if (mobile && !reduced && !ambientOnly && (closeDetail ? c.zoom < 2.5 : c.zoom > 3.5)) {
      closeDetail = !closeDetail
      if (!radioActive) backdrop.switchResolution()
      else backdrop.release()
      fitStage()
    }
    if (!ambientOnly) lastChange = performance.now()
    const sinceChange = performance.now() - lastChange
    // Keep the mobile, recovery and low-motion profiles at their own budgets.
    const next = !mobile && !reduced && !eco && animations.active && motion.interacting &&
      sinceChange < 155 && (preview || c.zoom > 1.001)
    if (next !== preview) {
      preview = next
      if (next) {
        const ratio = Math.min(1, Math.sqrt(850000 / (canvas.width * canvas.height)))
        r.setSize(Math.round(canvas.width * ratio), Math.round(canvas.height * ratio), false)
      } else fitStage()
      backdrop.invalidate()
      ambientOnly = false
    }
    if (!ambientOnly) {
      c.updateMatrixWorld()
      foliage.visible()
      discovery?.refresh()
      canvas.dataset.zoom = '×' + c.zoom.toFixed(1)
    }

    const enabled = animations.active

    rain?.present(animations.elapsed, enabled)
    petals?.present(enabled)
    discovery?.present(enabled)
    radio?.refresh(!enabled)
    radio?.present()
    // Cache management is a presentation policy. The animation clock keeps
    // advancing irrespective of the cost or selection of these render passes.
    // A held pointer can outlive the last actual camera change.

    const useCache = !preview && ambientOnly && enabled && (!motion.interacting ||
      sinceChange > 110)

    canvas.dataset.frame = useCache ? 'ambient' : 'scene'

    if (useCache && petals && discovery) {
      r.info.reset()
      backdrop.draw(petals.mesh, discovery.points, radio?.notes)

      if (!reduced) daylight.air(r)

      return
    }
    if (!enabled) backdrop.release()
    else backdrop.invalidate()

    batch.detail((r.domElement.width * c.zoom) / (c.right - c.left))
    orientLamps()
    r.info.reset()
    backdrop.renderFull()

    if (!reduced) daylight.air(r)
  }

  for (const m of mats) {
    if (m.name.endsWith('Ladrilho')) m.color.multiplyScalar(0.86)
    if (m.name.endsWith('Argila') || m.name.endsWith('Junta de cal')) m.color.multiplyScalar(1.17)
  }

  checkContext()
  // Group all texture views sharing an ImageBitmap before releasing its backing store.
  const views = new Map()
  scene.traverse((object) => {
    for (const material of [object.material].flat().filter(Boolean)) {
      for (const map of Object.values(material)) {
        if (!map?.isTexture || !bitmaps.has(map.image)) continue
        if (!views.has(map.image)) views.set(map.image, new Set())
        views.get(map.image).add(map)
      }
    }
  })

  async function uploadMaps() {
    let batch = 0
    for (const [image, maps] of views) {
      checkContext()
      for (const map of maps) r.initTexture(map)
      batch += image.width * image.height * 4
      image.close()
      bitmaps.delete(image)
      if (batch >= 8 * 1024 * 1024) {
        batch = 0
        await frame()
      }
    }
    views.clear()
    checkContext()
  }

  canvas.dataset.boot = 'textures'
  await uploadMaps()
  await frame()
  checkContext()
  canvas.dataset.boot = 'shaders'
  const parallel = !!gl.getExtension('KHR_parallel_shader_compile')

  if (parallel) {
    // Own the polling loop so a lost context cannot leave compileAsync polling forever.
    r.compile(scene, c)
    if (!reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches) backdrop.prepareDepth()
    let remaining = 60000
    let previous = performance.now()
    const resetClock = () => { previous = performance.now() }
    document.addEventListener('visibilitychange', resetClock, { signal })
    try {
      while (r.info.programs.some((p) => !p.isReady())) {
        await frame()
        checkContext()
        const now = performance.now()
        if (!document.hidden) remaining -= now - previous
        previous = now
        if (remaining <= 0 && r.info.programs.some((p) => !p.isReady())) {
          throw failure('gpu', 'Shader timeout')
        }
      }
    } finally {
      document.removeEventListener('visibilitychange', resetClock)
    }
  }

  checkContext()
  canvas.dataset.boot = 'first'
  draw()
  const submitted = r.info.render.calls > 0 && r.info.render.triangles > 0

  await frame()
  checkContext()
  const error = gl.getError()

  if (shaderFailed) throw failure('gpu', 'Shader compilation failed')
  if (!submitted || !gl.drawingBufferWidth || !gl.drawingBufferHeight || error !== gl.NO_ERROR)
    throw failure('gpu', 'First frame failed, WebGL error ' + error)

  const diagnostics = createRenderDiagnostics(r, canvas)
  if (diagnostics) cleanup.push(diagnostics.dispose)

  function drawSafely(ambientOnly) {
    if (signal.aborted) return
    try {
      if (diagnostics) {
        diagnostics.measure(() => draw(ambientOnly), {
          interacting: motion.interacting,
          zoom: c.zoom,
          cache: backdrop.state(),
        })
      } else draw(ambientOnly)

      if (shaderFailed) throw failure('gpu', 'Shader compilation failed during draw')
    } catch (error) {
      if (!onRenderError) throw error

      onRenderError(gl.isContextLost() ? failure('context-lost', 'WebGL context lost') : error)
    }
  }

  const controls = navigation({
    canvas,
    c,
    ctl,
    motion,
    root,
    batch,
    fitStage,
    select(name) {
      discovery.visit(name)
      select(name)
    },
    signal,
    setEco: (value) => {
      eco = value
      animations.economy(value)
    },
  })

  cleanup.push(controls.dispose)
  petals = installPetals(scene, c)
  discovery = createDiscovery(controls.zones, c, canvas, stencil, byName('DailySpecials_Slate'))

  if (discovery.rim) scene.add(discovery.rim.mask, discovery.rim.edge)

  scene.add(discovery.points)
  animations.connect(
    {
      advance(dt) {
        petals.advance(dt)
        foliage.advance(dt)
        discovery.advance(dt)
      },
      reset: foliage.reset,
    },
    motion.invalidate,
  )
  canvas.dataset.boot = 'ready'
  motion.start()

  function setRadioActive(value) {
    if (signal.aborted || value === radioActive) return

    radioActive = value

    if (mobile || Math.min(canvas.clientWidth, canvas.clientHeight) <= 600) {
      backdrop.release()
      fitStage()
      controls.invalidate()
    }
  }

  let lightingHour

  return Object.assign(controls, {
    radioActive: setRadioActive,
    rainModal(open) {
      rain?.modal(open, animations.elapsed)
    },
    markAbout: () => {
      discovery.visit('About')
      motion.invalidate()
    },
    setHour(hour, immediate = false) {
      if (!needsLightingCapture(lightingHour, hour, immediate)) return
      lightingHour = hour
      radio?.hour(hour)
      rain?.hour(hour)
      foliage.setHour(hour)
      // The active animation loop redraws with the existing camera and depth.
      // Economy and reduced motion still need an explicit frame.
      backdrop.invalidateLighting()
      if (!animations.active) motion.invalidate()
    },
  })
}
