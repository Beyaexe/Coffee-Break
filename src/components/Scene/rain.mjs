import * as T from 'three'

const smooth = T.MathUtils.smoothstep
const lerp = T.MathUtils.lerp

// Stable pattern per climate: all geometry and masks are prepared once.
function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0

    return seed / 4294967296
  }
}

function wetMask(size) {
  const data = new Uint8Array(size * size * 4)
  const random = randomSequence(71029)
  const write = (x, y, channel, value) => {
    const offset = (y * size + x) * 4 + channel

    data[offset] = Math.max(data[offset], Math.round(Math.min(1, value) * 255))
  }
  // Red = droplet body, green = glint. Blue/alpha are a separate running
  // water pattern. The shader can scroll it without moving the static drops.
  for (let i = 0; i < 205; i++) {
    const large = i < 24
    const cx = random() * size,
      cy = random() * size
    const rx = (large ? lerp(0.009, 0.018, random()) : lerp(0.0035, 0.0095, random())) * size
    const ry = rx * lerp(1.0, 1.55, random())

    for (
      let y = Math.max(0, Math.floor(cy - ry));
      y <= Math.min(size - 1, Math.ceil(cy + ry));
      y++
    ) {
      for (
        let x = Math.max(0, Math.floor(cx - rx));
        x <= Math.min(size - 1, Math.ceil(cx + rx));
        x++
      ) {
        const dx = (x - cx) / rx,
          dy = (y - cy) / ry
        const r = Math.hypot(dx, dy)

        if (r >= 1) continue

        const edge = 1 - smooth(r, 0.78, 1)
        const rim = smooth(r, 0.46, 0.72) * edge
        const glint = rim * smooth(-dx + dy, -0.15, 1.1)

        write(x, y, 0, edge * (0.56 + rim * 0.35))
        write(x, y, 1, glint * 0.9)
      }
    }
  }
  // Isolated runners with a short tapered trail and a small droplet at the
  // descending tip; translated entirely in UV space by the vertex clock.
  for (let i = 0; i < 16; i++) {
    const cx = random() * size,
      bottom = random() * size
    const length = lerp(0.03, 0.105, random()) * size
    const width = lerp(0.0025, 0.0065, random()) * size

    for (let yy = Math.floor(bottom - width * 1.4); yy <= Math.ceil(bottom + length); yy++) {
      const y = ((yy % size) + size) % size
      const dy = yy - bottom

      for (let xx = Math.floor(cx - width * 1.4); xx <= Math.ceil(cx + width * 1.4); xx++) {
        const x = ((xx % size) + size) % size
        const dx = (xx - cx) / width

        if (dy >= 0 && dy <= length) {
          const fade = (1 - smooth(dy / length, 0.18, 1)) * (1 - smooth(Math.abs(dx), 0.2, 1))

          write(x, y, 2, fade * 0.65)
        }

        const r = Math.hypot(dx, dy / (width * 1.4))

        if (r < 1)
          write(
            x,
            y,
            3,
            (1 - smooth(r, 0.55, 1)) * (0.55 + 0.45 * smooth(-dx + dy / width, -0.4, 1)),
          )
      }
    }
  }

  const texture = new T.DataTexture(data, size, size, T.RGBAFormat)

  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.needsUpdate = true

  return texture
}

function makeGlass(mask) {
  const uniforms = {
    map: { value: mask },
    time: { value: 0 },
    running: { value: 0 },
    tint: { value: new T.Color(0xd9e4ef) },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec2 wetUv;
      void main(){wetUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      uniform sampler2D map;
      uniform float time, running;
      uniform vec3 tint;
      varying vec2 wetUv;
      void main() {
        vec4 wet=texture2D(map,wetUv);
        float column=floor(wetUv.x*8.);
        float velocity=.022+.014*fract(column*.618);
        vec4 flow=vec4(0.);
        if (running>0.) flow=texture2D(map,vec2(wetUv.x,fract(wetUv.y+time*velocity)));
        float trail=flow.b*running, head=flow.a*running;
        // Keep the wooden members clean from either side of the cutaway.
        float gx=abs(fract(wetUv.x*5.+.5)-.5);
        float y=.975+wetUv.y*1.73;
        float gy=abs(mod(y-1.288+.184,.368)-.184);
        float frameMask=smoothstep(.055,.10,gx)*smoothstep(.017,.028,gy);
        float shine=max(wet.g,head*.8);
        float opacity=(wet.r*.15+wet.g*.31+trail*.21+head*.32)*frameMask;
        vec3 color=mix(vec3(.061,.079,.095),tint,clamp(shine*1.55+trail*.65,0.,1.));
        gl_FragColor=vec4(color,min(.45,opacity));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  // Aperture measured from Jamb_0/Jamb_1 and WindowRail_0/1, in all GLB profiles.
  // Glass is in front of the scenic Sakura plane and behind the interior rails.
  const mesh = new T.Mesh(new T.PlaneGeometry(1.34, 1.73), material)

  mesh.position.set(1.995, 1.84, -2.937)
  mesh.name = 'Wet window'
  mesh.raycast = () => {}

  return { mesh, uniforms }
}

function makeDrizzle(mobile) {
  const count = mobile ? 100 : 188
  const top = mobile ? 5.4 : 4.3
  const fallScale = (top - 0.06) / 4.24
  const widthScale = mobile ? 1.85 : 1.4
  const speedScale = 1.1 * 1.15 * 1.21 * 0.92
  const driftX = 1.12,
    driftZ = 0.43
  const random = randomSequence(19373)
  const origins = new Float32Array(count * 3)
  const shapes = new Float32Array(count * 3)
  // Leave clearance for the entire windward trajectory, including the tail.
  // The floor spans x [-3.50,3.20], z [-3.12,2.60].
  for (let i = 0; i < count; i++) {
    const edge = i % 4
    let x, z

    if (edge === 0) {
      x = lerp(-4.45, 3.2, random())
      z = lerp(2.77, 3.4, random())
    } else if (edge === 1) {
      const limit = -3.57 - driftX * fallScale

      x = lerp(limit - 0.48, limit, random())
      z = lerp(-3.28, 2.75, random())
    } else if (edge === 2) {
      x = lerp(3.36, 4.06, random())
      z = lerp(-3.28, 2.75, random())
    } else {
      const limit = -3.19 - driftZ * fallScale

      x = lerp(-4.45, 3.2, random())
      z = lerp(limit - 0.55, limit, random())
    }

    origins.set([x, z, random()], i * 3)
    shapes.set(
      [
        lerp(0.11, 0.23, random()),
        lerp(0.012, 0.021, random()) * widthScale,
        (lerp(0.42, 0.78, random()) * speedScale) / fallScale,
      ],
      i * 3,
    )
  }

  const geometry = new T.InstancedBufferGeometry()

  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('originPhase', new T.InstancedBufferAttribute(origins, 3))
  geometry.setAttribute('dropShape', new T.InstancedBufferAttribute(shapes, 3))
  geometry.instanceCount = count
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, top * 0.5, -0.2), mobile ? 8.2 : 7.4)
  const uniforms = {
    time: { value: 0 },
    opacity: { value: 0 },
    top: { value: top },
    fallScale: { value: fallScale },
    drift: { value: new T.Vector2(driftX, driftZ) },
    tint: { value: new T.Color(0xafdcff) },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      attribute vec3 originPhase, dropShape;
      uniform float time,top,fallScale;
      uniform vec2 drift;
      varying vec2 drop;
      varying float life;
      void main(){
        float cycle=fract(originPhase.z+time*dropShape.z);
        vec3 p=vec3(originPhase.x+drift.x*cycle*fallScale,mix(top,.06,cycle),originPhase.y+drift.y*cycle*fallScale);
        p+=position.y*dropShape.x*vec3(-drift.x/4.24,1.,-drift.y/4.24);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        eye.x+=position.x*dropShape.y;
        drop=position.xy;
        life=smoothstep(0.,.07,cycle)*(1.-smoothstep(.89,1.,cycle));
        gl_Position=projectionMatrix*eye;
        // Restrict drizzle to background pixels. The full scene and its
        // cached presentation both already have an opaque depth buffer.
        // No extra depth texture, pass or per-particle collision is needed.
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader: `
      uniform float opacity;
      uniform vec3 tint;
      varying vec2 drop;
      varying float life;
      void main(){
        float core=1.-smoothstep(.13,.5,abs(drop.x));
        float ends=smoothstep(0.,.15,drop.y)*(1.-smoothstep(.68,1.,drop.y));
        gl_FragColor=vec4(tint,opacity*life*core*ends*.43);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geometry, material)

  mesh.name = 'Exterior drizzle'
  mesh.renderOrder = -10
  mesh.raycast = () => {}
  mesh.visible = true

  return { mesh, uniforms, count }
}

export function installRain(scene, mobile) {
  const mask = wetMask(mobile ? 256 : 512)
  const glass = makeGlass(mask),
    drizzle = makeDrizzle(mobile)
  const meshes = [glass.mesh, drizzle.mesh]

  scene.add(...meshes)
  const dayGlass = new T.Color(0xd9e4ef),
    nightGlass = new T.Color(0xb0c5df)
  const dayRain = new T.Color(0xafdcff),
    nightRain = new T.Color(0x9dc9f5)
  let target = 1,
    from = 1,
    start = 0,
    opacity = 0,
    time = 0,
    animated = false

  function fadeAt(elapsed) {
    return lerp(from, target, smooth(elapsed - start, 0, 0.6))
  }

  return {
    meshes,
    modal(open, elapsed) {
      const next = open ? 0 : 1

      if (next === target) return

      from = animated ? fadeAt(elapsed) : next
      start = elapsed
      target = next
    },
    present(elapsed, enabled) {
      animated = enabled

      if (!enabled) {
        from = target
        start = elapsed
      }

      time = elapsed
      opacity = enabled ? fadeAt(elapsed) : 0
      drizzle.mesh.visible = opacity > 0.001
      drizzle.uniforms.time.value = elapsed
      drizzle.uniforms.opacity.value = opacity
      glass.uniforms.time.value = elapsed
      glass.uniforms.running.value = enabled ? lerp(0.42, 1, opacity) : 0
    },
    hour(hour) {
      const day = smooth(hour, 5, 8) * (1 - smooth(hour, 17, 20))

      glass.uniforms.tint.value.copy(nightGlass).lerp(dayGlass, day)
      drizzle.uniforms.tint.value.copy(nightRain).lerp(dayRain, day)
    },
    state() {
      return {
        opacity,
        time,
        drizzle: drizzle.mesh.visible,
        glass: glass.mesh.visible,
        running: glass.uniforms.running.value,
        count: drizzle.count,
      }
    },
    dispose() {
      for (const mesh of meshes) {
        mesh.removeFromParent()
        mesh.geometry.dispose()
        mesh.material.dispose()
      }

      mask.dispose()
    },
  }
}
