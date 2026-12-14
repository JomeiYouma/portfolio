import * as THREE from 'three'
import { asset } from '../../utils/asset'
import yeti from './models/yeti.json'

// Entity models of my Minecraft mod, rebuilt from the part trees that
// scripts/import-mc-model.mjs exports: cubes with the game's box UV, parts
// pivoting as in the game, the skin drawn pixel for pixel. Unlike the paper
// props they keep their own texture: they stand on the map like figurines.

const MODELS = { yeti }

// The landmark types drawn from a model of the mod, and their height on the map
export const MC_TYPES = {
  yeti: { name: 'yeti', height: 1.5 },
}

// Model space: 16 units a block, y down; a part turns Z, then Y, then X
const FACES = [
  // Corners (see `corners` below), the face's rectangle in the box layout (u0 v0 u1 v1)
  { c: [4, 3, 7, 0], uv: (w, h, d) => [d, 0, d + w, d] }, // down
  { c: [1, 2, 6, 5], uv: (w, h, d) => [d + w, d, d + w + w, 0] }, // up
  { c: [7, 3, 6, 2], uv: (w, h, d) => [0, d, d, d + h] }, // west
  { c: [0, 7, 2, 1], uv: (w, h, d) => [d, d, d + w, d + h] }, // north
  { c: [4, 0, 1, 5], uv: (w, h, d) => [d + w, d, d + w + d, d + h] }, // east
  { c: [3, 4, 5, 6], uv: (w, h, d) => [d + w + d, d, d + w + d + w, d + h] }, // south
]

const cross = (p, q, r) => {
  const a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
  const b = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

/** The triangles of a part's cubes, into `pos` and `uvs`. */
const addCube = (cube, [tw, th], pos, uvs) => {
  const [x, y, z] = cube.from
  const [w, h, d] = cube.size
  const [gx, gy, gz] = cube.grow
  let x0 = x - gx
  let x1 = x + w + gx
  const y0 = y - gy
  const y1 = y + h + gy
  const z0 = z - gz
  const z1 = z + d + gz
  if (cube.mirror) [x0, x1] = [x1, x0]
  const corners = [[x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z0]]
  const centre = [x + w / 2, y + h / 2, z + d / 2]
  for (const face of FACES) {
    const [a0, b0, a1, b1] = face.uv(w, h, d)
    const u0 = (cube.uv[0] + a0) / tw
    const u1 = (cube.uv[0] + a1) / tw
    const v0 = 1 - (cube.uv[1] + b0) / th
    const v1 = 1 - (cube.uv[1] + b1) / th
    // As the game's Polygon: corner 0 takes (u1, v0), 1 (u0, v0), 2 (u0, v1), 3 (u1, v1); a mirrored cube reverses them
    let quad = face.c.map((i) => corners[i])
    let quv = [[u1, v0], [u0, v0], [u0, v1], [u1, v1]]
    if (cube.mirror) {
      quad = quad.reverse()
      quv = quv.reverse()
    }
    // Each triangle wound to face away from the middle of its cube
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) {
      const n = cross(quad[i], quad[j], quad[k])
      const out = [0, 1, 2].reduce((sum, a) => sum + n[a] * ((quad[i][a] + quad[j][a] + quad[k][a]) / 3 - centre[a]), 0)
      for (const o of out >= 0 ? [i, j, k] : [i, k, j]) {
        pos.push(...quad[o])
        uvs.push(...quv[o])
      }
    }
  }
}

const noRaycast = () => null

const loadSkin = (path, onLoad) => {
  const texture = new THREE.TextureLoader().load(asset(path), onLoad)
  texture.magFilter = THREE.NearestFilter
  texture.minFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const listeners = new Set()
const cache = new Map()

/** Calls `fn` whenever a skin arrives (the scene renders on demand); returns the unsubscribe. */
export const onSkinLoaded = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/**
 * A model, built once: `object` stands on y = 0, centred on its footprint,
 * `height` units tall in the given pose; `parts` are its groups by path
 * ('body/front/neck_right'), `rest` their rotations as built.
 */
export const modelOf = (name, height) => {
  const key = `${name}:${height}`
  if (cache.has(key)) return cache.get(key)
  const model = MODELS[name]
  const ready = () => listeners.forEach((fn) => fn())
  const material = new THREE.MeshStandardMaterial({
    map: loadSkin(`assets/models/${name}.png`, ready),
    emissiveMap: loadSkin(`assets/models/${name}-glow.png`, ready),
    emissive: '#ffffff',
    alphaTest: 0.5,
    roughness: 0.95,
    metalness: 0,
  })
  const parts = {}
  const rest = {}
  const build = (node, path) => {
    const group = new THREE.Group()
    const [px, py, pz, rx, ry, rz] = node.pose
    group.position.set(px, py, pz)
    group.rotation.set(rx, ry, rz, 'ZYX')
    if (node.cubes.length) {
      const pos = []
      const uvs = []
      node.cubes.forEach((cube) => addCube(cube, model.texture, pos, uvs))
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
      geometry.computeVertexNormals()
      const mesh = new THREE.Mesh(geometry, material)
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.raycast = noRaycast
      group.add(mesh)
    }
    node.children.forEach((child) => group.add(build(child, path ? `${path}/${child.name}` : child.name)))
    if (path) {
      parts[path] = group
      rest[path] = group.rotation.clone()
    }
    return group
  }
  const root = build(model.root, '')
  // Back to y up, as the game's renderer turns it (scale -1, -1, 1)
  const turned = new THREE.Group()
  turned.add(root)
  turned.scale.set(-1, -1, 1)
  turned.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(turned)
  const k = height / (box.max.y - box.min.y)
  const object = new THREE.Group()
  object.add(turned)
  object.scale.setScalar(k)
  turned.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
  const size = box.getSize(new THREE.Vector3()).multiplyScalar(k)
  const built = { object, parts, rest, size }
  cache.set(key, built)
  return built
}
