import * as T from 'three'
import { musicRef } from './channels.ts'

// One tiny alpha mask shared by all three notes, without a font dependency.
function noteTexture() {
  const canvas = document.createElement('canvas')

  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.ellipse(23, 47, 13, 9, -0.45, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(29, 6, 7, 40)
  ctx.beginPath()
  ctx.moveTo(35, 6)
  ctx.bezierCurveTo(41, 17, 61, 18, 48, 37)
  ctx.bezierCurveTo(51, 24, 40, 24, 34, 19)
  ctx.fill()

  return new T.CanvasTexture(canvas)
}

export function installRadio(mesh, scene, camera, canvas, signal, invalidate) {
  const audio = musicRef.current
  const led = { value: 0 },
    dial = { value: 0 },
    key = { value: 0 }
  const material = mesh.material
  const previous = material.onBeforeCompile
  const cache = material.customProgramCacheKey()

  material.customProgramCacheKey = () => cache + '-radio28'
  material.onBeforeCompile = function (shader, ...args) {
    previous.call(this, shader, ...args)
    Object.assign(shader.uniforms, { cbLed: led, cbDial: dial, cbKey: key })
    shader.vertexShader =
      'varying vec3 cbLocal;uniform float cbKey;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      cbLocal=position;
      if(position.z>=.0519 && position.y<.035 && position.x<-.027 && position.x>-.041)
        transformed.z-=cbKey*.005;
    `,
      )
    shader.fragmentShader =
      'varying vec3 cbLocal;uniform float cbLed,cbDial;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      if(cbLocal.z>.051 && abs(cbLocal.y-.174)<.018 && abs(cbLocal.x)<.104)
        totalEmissiveRadiance+=diffuseColor.rgb*(.17+cbDial*.58+cbLed*.16);
      if(cbLocal.z>.05 && abs(cbLocal.y-.118)<.0024 && abs(cbLocal.x+.008)<.031)
        totalEmissiveRadiance+=cbLed*vec3(1.9,.67,.12);
    `,
      )
  }
  const geo = new T.BufferGeometry()
  const pos = new T.Float32BufferAttribute(new Float32Array(9), 3)
  const colors = new T.Float32BufferAttribute(new Float32Array(9), 3)

  geo.setAttribute('position', pos)
  geo.setAttribute('color', colors)
  const notes = new T.Points(
    geo,
    new T.PointsMaterial({
      map: noteTexture(),
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      toneMapped: false,
      blending: T.AdditiveBlending,
    }),
  )

  scene.add(notes)
  notes.position.copy(mesh.getWorldPosition(new T.Vector3()))
  notes.layers.enable(1)
  notes.frustumCulled = false
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const point = new T.Vector3()
  let age = 0,
    playing = false,
    compact = false

  function sync() {
    const next = !!audio && !audio.paused && !audio.ended && !audio.muted && audio.readyState >= 2
    if (next === playing) return

    playing = next
    led.value = Number(playing)
    invalidate()
  }

  let pulse = 0

  function press() {
    if (reduce.matches) return

    key.value = 1
    invalidate()
    clearTimeout(pulse)
    pulse = setTimeout(() => {
      key.value = 0
      invalidate()
    }, 150)
  }

  for (const event of ['playing', 'pause', 'ended', 'volumechange', 'waiting', 'error', 'emptied'])
    audio?.addEventListener(event, sync, { signal })
  for (const event of ['play', 'pause']) audio?.addEventListener(event, press, { signal })

  signal.addEventListener('abort', () => clearTimeout(pulse), { once: true })
  reduce.addEventListener('change', sync, { signal })
  playing = !!audio && !audio.paused && !audio.muted
  led.value = Number(playing)

  function present() {
    age = audio?.currentTime || 0

    for (let i = 0; i < 3; i++) {
      const t = (age * 0.36 + i / 3) % 1
      const w = Math.min(1, Math.sin(t * Math.PI) * 2.6)
      const drift = (i - 1) * 0.093 + Math.sin(6 * t + i * 3) * 0.038

      pos.setXYZ(
        i,
        compact ? 0.085 + drift * 0.38 + 0.086 * t : drift,
        0.253 + (compact ? 0.13 : 0.255) * t,
        0.025 * Math.cos(i + t * 5),
      )
      colors.setXYZ(i, w, w * (i === 1 ? 0.96 : 0.69), w * (i === 1 ? 0.8 : 0.23))
    }

    pos.needsUpdate = colors.needsUpdate = true
  }

  present()

  return {
    notes,
    present,
    hour(h) {
      dial.value = Number(h < 6 || h >= 18)
    },
    refresh(eco) {
      compact = canvas.clientHeight > canvas.clientWidth && camera.zoom > 5
      point.copy(notes.position)
      point.y += 0.36
      point.project(camera)
      notes.visible =
        playing && !eco && !reduce.matches && Math.abs(point.x) < 1.2 && Math.abs(point.y) < 1.3
      notes.material.size = T.MathUtils.clamp(
        (0.046 * canvas.height * camera.zoom) / (camera.top - camera.bottom),
        12,
        33,
      )

      return notes.visible
    },
  }
}
