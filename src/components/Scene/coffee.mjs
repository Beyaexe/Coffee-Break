import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const names = [
  'About',
  'Experience',
  'Education',
  'Skills',
  'Languages',
  'Projects',
  'Contact',
  'Guestbook',
]

export const hiddenStories = {
  Anime: ['Pennant', 'StrawHat'],
  Gaming: ['Skyrim_Library', 'Gamepad'],
  Cinema: ['ForestSpirit'],
}

export function prepare(root) {
  const sets = new Map(),
    lod = [],
    targets = names.map((n) => root.getObjectByName(n)).filter(Boolean)

  if (names.some((name) => name !== 'Guestbook' && !targets.some((target) => target.name === name)))
    throw Error('Raiz ausente')

  const petals = new Map()

  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (
      !o.isMesh ||
      o.isSkinnedMesh ||
      o.morphTargetInfluences ||
      o.children.length ||
      Array.isArray(o.material) ||
      o.material.transparent ||
      o.matrix.determinant() <= 0
    )
      return
    if (o.name.includes('_Flor')) {
      if (!petals.has(o.material)) {
        const m = o.material.clone()

        m.side = T.DoubleSide
        petals.set(o.material, m)
      }

      o.material = petals.get(o.material)
    }
    if (o.name.endsWith('_Fringe')) {
      lod.push(o)

      return
    }
    if (
      Object.values(hiddenStories).some((parts) => parts.includes(o.name)) ||
      o.parent === root ||
      targets.includes(o.parent) ||
      [
        'Guestbook',
        'DailySpecials',
        'Jacket',
        'LuckyCat',
        'Desk',
        'TaskChair',
        'CoffeeShelves',
        'Headphones',
      ].includes(o.parent.name)
    )
      return
    // Agrupar apenas malhas com os mesmos atributos e canais UV.
    const layout = Object.entries(o.geometry.attributes)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, attr]) => [name, attr.itemSize, attr.normalized, attr.array.constructor.name])
    const key = JSON.stringify([o.parent.uuid, o.material.uuid, !!o.geometry.index, layout])

    if (!sets.has(key)) sets.set(key, [])

    sets.get(key).push(o)
  })
  const batches = []

  function batch(list, m) {
    m.name = list[0].parent.name + '_static_' + batches.length
    list[0].parent.add(m)
    m.userData.sources = list.map((o) => o.name)
    list.forEach((o) => (o.visible = false))
    batches.push(m)
  }

  for (const list of sets.values()) {
    const byGeo = new Map(),
      rest = []

    for (const o of list) {
      if (!byGeo.has(o.geometry)) byGeo.set(o.geometry, [])

      byGeo.get(o.geometry).push(o)
    }
    for (const [geom, group] of byGeo) {
      if (group.length < 4) {
        rest.push(...group)
        continue
      }

      const mesh = new T.InstancedMesh(geom, group[0].material, group.length)

      group.forEach((o, i) => mesh.setMatrixAt(i, o.matrix))
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
      batch(group, mesh)
    }
    if (rest.length >= 2) {
      const parts = rest.map((o) => o.geometry.clone().applyMatrix4(o.matrix))
      const g = mergeGeometries(parts)

      parts.forEach((p) => p.dispose())

      if (g) batch(rest, new T.Mesh(g, rest[0].material))
    }
  }

  root.updateMatrixWorld(true)

  return {
    targets,
    batches,
    lod,
    detail(pixelsPerMeter) {
      for (const f of lod) f.visible = pixelsPerMeter > (f.visible ? 65 : 74)
    },
  }
}

export function stats(root) {
  let draws = 0,
    tri = 0

  root.traverseVisible((o) => {
    if (o.isMesh) {
      draws++
      tri +=
        ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) *
        (o.isInstancedMesh ? o.count : 1)
    }
  })

  return { draws, tri }
}
