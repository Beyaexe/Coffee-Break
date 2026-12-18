import * as T from 'three'
import depth from './orbitDepth.json'

// First hit through the v027 window, 73 directions from dawn to dusk.
function transmission(){
  const pixels=Uint8Array.from(atob(depth),c=>c.charCodeAt(0))
  const map=new T.Data3DTexture(pixels,96,120,73)
  map.format = T.RedFormat
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Project the same broken strips of light on stationary and moving receivers.
export const strips = `
  uniform vec4 streak;
  uniform vec3 orbit;
  uniform highp sampler3D windowLight;
  float visibilityAt(vec2 q,float d){
    float layer=orbit.z*73.-.5;
    float z=(floor(layer)+.5)/73.;
    vec2 hit=6.*vec2(texture(windowLight,vec3(q,z)).r,texture(windowLight,vec3(q,z+1./73.)).r);
    vec2 lit=smoothstep(vec2(.23),vec2(.31),hit)*smoothstep(vec2(d-.085),vec2(d+.008),hit);
    vec2 edge=smoothstep(vec2(0.),vec2(.035),.5-abs(q-.5));
    return edge.x*edge.y*mix(lit.x,lit.y,fract(layer));
  }
  float softness(vec3 ray) {
    vec2 q = ray.xy;
    float x=17.*(q.x+.15*q.y)+streak.x;
    return 1.-streak.w*(.5+.37*sin(x)+.13*sin(2.*x+streak.y));
  }
`

export const windowFill = `
  float distanceIn = wp.z + 2.96;
  vec3 rayCoord = vec3((wp.xy + distanceIn*orbit.xy - vec2(1.195,.84))/vec2(1.6,2.), distanceIn/6.);
  if (windowTint.r + windowTint.g + windowTint.b > .0 && distanceIn > .22 && all(lessThan(abs(rayCoord-.5), vec3(.5)))) {
    float transmissionAtPoint = visibilityAt(rayCoord.xy,distanceIn);
    vec3 lightDir = mat3(viewMatrix)*normalize(vec3(orbit.xy,-1.));
    float incidence = max(0.,dot(normal,lightDir));
    reflectedLight.indirectDiffuse += material.diffuseColor * windowTint * transmissionAtPoint * softness(rayCoord) * incidence * occlusion;
  }
`

export function createWindowLight(scene, camera) {
  const lamp = scene.children.find(o => o.isRectAreaLight && o.name.includes('Crepúsculo'))
  const initial = lamp.intensity
  const tint = new T.Color(), sky = new T.Color(), clear = new T.Color()
  const beam = new T.Color()
  const amount = { value: .90 }
  const map = transmission()
  const streak = { value: new T.Vector4(0,0,0,0) }
  const orbit={value:new T.Vector3()}
  const fade={value:0}
  const uniforms = { orbit,fade,streak, windowLight: { value: map }, windowTint: { value: tint } }
  const volume=new T.Scene()
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  geo.instanceCount=96
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`uniform vec3 orbit;
    varying vec3 samplePos;
    void main(){
      float d=.22+(float(gl_InstanceID)+.5)*.04666667;
      vec3 wp=vec3(vec2(1.195,.84)+uv*vec2(1.6,2.)-orbit.xy*d,-2.96+d);
      samplePos=vec3(uv,d);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader:strips+`uniform vec3 windowTint;
    varying vec3 samplePos;
    void main(){
      float d=samplePos.z;
      float h=.84+2.*samplePos.y-orbit.y*d;
      vec2 q=samplePos.xy;
      vec2 a=vec2(.011,.005), b=vec2(-.006,.009);
      float fog=.25*(visibilityAt(q+a,d)+visibilityAt(q-a,d)+visibilityAt(q+b,d)+visibilityAt(q-b,d));
      float v=fog*softness(samplePos)*smoothstep(0.,.18,h)*(1.-smoothstep(2.5,4.7,d));
      // Dither each slice before additive blending into the 8-bit canvas.
      // A static threshold avoids flicker and keeps faint moonlight visible.
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))+d*13.244);
      gl_FragColor=vec4(floor(windowTint*(1.03*v)+noise)/255.,1.);
    }`})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  volume.add(mesh)
  const area = new T.Box3(new T.Vector3(-.6,0,-3), new T.Vector3(2.94,2.85,2.6))
  const frustum = new T.Frustum(), view = new T.Matrix4()
  let elapsed = 0, active = false
  let seed = Math.floor(Math.random()*4294967296)
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed/4294967296
  }
  let age=0, duration=0, from=.90, to=.90, opening=true
  let profile
  function clouds(dt) {
    elapsed += dt
    age += dt
    if (age >= duration) {
      age -= duration
      duration = 31 * (.34 + .32*random())
      opening = !opening
      from = to
      to = opening ? .87 + .13*random() : .14*random()
    }
    const u = age/duration
    const drift = .055*Math.sin(.81*elapsed)+.04*Math.sin(.39*elapsed)
    const wave = u + 4*u*(1-u)*drift
    return T.MathUtils.lerp(from,to,T.MathUtils.smoothstep(wave,.03,.97))
  }
  function bands(t) {
    streak.value.set(.86*Math.sin(.34*t)+.24*Math.sin(.53*t),.6*Math.sin(.21*t),0,.38)
  }
  function set(value) {
    amount.value = value
    const diffuse = T.MathUtils.lerp(profile.diffuse, profile.clearDiffuse, value)
    lamp.intensity = initial * diffuse
    lamp.color.copy(sky).lerp(clear, diffuse > 0 ? profile.clearDiffuse * value / diffuse : 0)
    tint.copy(beam).multiplyScalar(profile.power * value)
  }
  const views=new Map()
  scene.traverse(o=>{
    const m=o.material
    if(m?.name?.includes("Vista")) views.set(m,[m.color.clone(),m.emissive?.clone()])
  })
  const cool=new T.Color()
  function update(hour){
    const u=((hour+18)%12)/12,a=Math.PI*u,k=Math.sin(a)
    const night=hour<6||hour>=18
    orbit.value.set(.22+.48*Math.cos(a),.16+.58*k,(72*u+.5)/73)
    const f=T.MathUtils.smoothstep(k,0,.24)
    beam.setRGB(...(night?[.34,.58,1]:[1,.39+.39*k,.12+.47*k]))
    const sun=night?0:f
    const moon=night?f:0
    cool.setRGB(.52+.48*sun-.36*moon,.49+.51*sun-.20*moon,.72+.28*sun)
    for(const [m,[color,emit]] of views){
      m.color.copy(color).multiply(cool)
      if(emit)m.emissive.copy(emit).multiply(cool)
    }
    clear.setRGB(.55,.48,.68).lerp(beam,f)
    sky.setRGB(.32,.42,.75)
    fade.value=f
    profile={power:f*(night?2.28:4.1),diffuse:.54+f*(night?-.24:.46),clearDiffuse:.54+f*(night?-.08:.70)}
    bands(elapsed)
    set(amount.value)
  }
  const now=new Date()
  update(now.getHours()+now.getMinutes()/60+now.getSeconds()/3600)
  return {
    air(r){
      if(!fade.value)return
      const prev=r.autoClear
      r.autoClear=false
      try{r.render(volume,camera)}finally{r.autoClear=prev}
    },
    set, amount, uniforms,
    dispose() { geo.dispose(); mat.dispose(); map.dispose() },
    wrap(plants, invalidate) {
      return {
        meshes: plants.meshes,
        get active() { return active || plants.active },
        setHour(hour) { update(hour); invalidate() },
        visible() {
          const green = plants.visible()
          view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
          active = frustum.setFromProjectionMatrix(view).intersectsBox(area)
          return active || green
        },
        reset() { active = false; plants.reset(); set(.9) },
        advance(dt) {
          plants.advance(dt)
          if (!active) return
          const open=clouds(Math.min(dt,.15))
          bands(elapsed)
          set(T.MathUtils.lerp(.32,.98,open))
        },
      }
    },
  }
}
