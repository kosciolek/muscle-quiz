// Builds src/assets/models/body.glb from the Z-Anatomy FBX → GLB conversions.
//
// Usage:
//   1. Download MuscularSystem100.fbx + SkeletalSystem100.fbx from
//      https://github.com/LluisV/Z-Anatomy/tree/PC-Version/Resources/Models/FBX
//   2. Convert each with FBX2glTF:  FBX2glTF -b -i X.fbx -o X   (npm: fbx2gltf)
//   3. node scripts/model/build.mjs <MuscularSystem100.glb> <SkeletalSystem100.glb>
//
// Output: one node per quizzed muscle (named by muscle id, left+right merged),
// plus `__context` (all other visible muscles) and `__bones` (skeleton).

import { Document, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { meshopt, quantize, prune, dedup } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MUSCLES } from '../../src/data/muscles.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(__dirname, '../../src/assets/models/body.glb')
const REPORT = resolve(__dirname, '../../src/data/model-report.json')

const [musclePath, bonePath] = process.argv.slice(2)
if (!musclePath || !bonePath) {
  console.error('usage: node scripts/model/build.mjs <MuscularSystem100.glb> <SkeletalSystem100.glb>')
  process.exit(1)
}

await MeshoptEncoder.ready
await MeshoptSimplifier.ready

const io = new NodeIO()

// ───────── geometry helpers ─────────

/** Collect a node's mesh into world-space triangle soup (positions, indices). */
function bake(node) {
  const mesh = node.getMesh()
  const m = node.getWorldMatrix()
  const det =
    m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5])
  const flip = det < 0
  const positions = []
  const indices = []
  for (const prim of mesh.listPrimitives()) {
    if (prim.getMode() !== 4) continue // TRIANGLES only
    const pos = prim.getAttribute('POSITION')
    if (!pos) continue
    const base = positions.length / 3
    const v = [0, 0, 0]
    for (let i = 0; i < pos.getCount(); i++) {
      pos.getElement(i, v)
      positions.push(
        m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
        m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
        m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14],
      )
    }
    const idx = prim.getIndices()
    const n = idx ? idx.getCount() : pos.getCount()
    for (let i = 0; i < n; i += 3) {
      const a = idx ? idx.getScalar(i) : i
      const b = idx ? idx.getScalar(i + 1) : i + 1
      const c = idx ? idx.getScalar(i + 2) : i + 2
      if (flip) indices.push(base + a, base + c, base + b)
      else indices.push(base + a, base + b, base + c)
    }
  }
  return { positions, indices }
}

function concat(parts) {
  const positions = []
  const indices = []
  for (const p of parts) {
    const base = positions.length / 3
    for (const x of p.positions) positions.push(x)
    for (const i of p.indices) indices.push(base + i)
  }
  return { positions, indices }
}

/** Weld vertices by quantized position (0.05 mm grid). */
function weld({ positions, indices }) {
  const map = new Map()
  const remap = new Uint32Array(positions.length / 3)
  const out = []
  const q = 1e-4 / 2
  for (let i = 0; i < positions.length / 3; i++) {
    const key = `${Math.round(positions[i * 3] / q)},${Math.round(positions[i * 3 + 1] / q)},${Math.round(positions[i * 3 + 2] / q)}`
    let id = map.get(key)
    if (id === undefined) {
      id = out.length / 3
      map.set(key, id)
      out.push(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2])
    }
    remap[i] = id
  }
  const idx = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = remap[indices[i]], b = remap[indices[i + 1]], c = remap[indices[i + 2]]
    if (a !== b && b !== c && a !== c) idx.push(a, b, c)
  }
  return { positions: new Float32Array(out), indices: new Uint32Array(idx) }
}

function simplify(geo, ratio, error) {
  const target = Math.floor((geo.indices.length * ratio) / 3) * 3
  const [idx] = MeshoptSimplifier.simplify(geo.indices, geo.positions, 3, target, error, [])
  // compact unused vertices
  const remap = new Int32Array(geo.positions.length / 3).fill(-1)
  const pos = []
  const out = new Uint32Array(idx.length)
  for (let i = 0; i < idx.length; i++) {
    let r = remap[idx[i]]
    if (r < 0) {
      r = remap[idx[i]] = pos.length / 3
      pos.push(geo.positions[idx[i] * 3], geo.positions[idx[i] * 3 + 1], geo.positions[idx[i] * 3 + 2])
    }
    out[i] = r
  }
  return { positions: new Float32Array(pos), indices: out }
}

function normals({ positions, indices }) {
  const n = new Float32Array(positions.length)
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3
    const ux = positions[b] - positions[a], uy = positions[b + 1] - positions[a + 1], uz = positions[b + 2] - positions[a + 2]
    const vx = positions[c] - positions[a], vy = positions[c + 1] - positions[a + 1], vz = positions[c + 2] - positions[a + 2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l
  }
  return n
}

// ───────── selection ─────────

const muscleDoc = await io.read(musclePath)
const boneDoc = await io.read(bonePath)

const muscleNodes = new Map() // name -> node
for (const n of muscleDoc.getRoot().listNodes()) if (n.getMesh()) muscleNodes.set(n.getName(), n)

// The oblique meshes include their aponeuroses, which cover rectus abdominis
// entirely. Trim the front-medial sheet so the six-pack is visible/pickable.
const TRIM = {
  external_oblique: { maxAbsX: 0.07, minZ: 0.02 },
  internal_oblique: { maxAbsX: 0.07, minZ: 0.02 },
}

function trim({ positions, indices }, { maxAbsX, minZ }) {
  const out = []
  for (let i = 0; i < indices.length; i += 3) {
    let cx = 0, cz = 0
    for (let k = 0; k < 3; k++) { cx += positions[indices[i + k] * 3]; cz += positions[indices[i + k] * 3 + 2] }
    cx /= 3; cz /= 3
    if (Math.abs(cx) < maxAbsX && cz > minZ) continue
    out.push(indices[i], indices[i + 1], indices[i + 2])
  }
  return { positions, indices: out }
}

const used = new Set()
const groups = []
const report = { muscles: {}, missing: [] }

for (const m of MUSCLES) {
  const parts = []
  for (const base of m.meshes) {
    let found = 0
    for (const name of [`${base}.l`, `${base}.r`, base]) {
      const node = muscleNodes.get(name)
      if (node) { parts.push(bake(node)); used.add(name); found++ }
    }
    if (found === 0) report.missing.push(`${m.id}: ${base}`)
  }
  const geo = TRIM[m.id] ? trim(concat(parts), TRIM[m.id]) : concat(parts)
  groups.push({ name: m.id, geo, ratio: 0.22, error: 0.01 })
}

const CONTEXT_EXCLUDE = new RegExp(
  [
    'fascia', 'bursa', 'sheath', 'retinacul', 'ligament', 'septum', 'aponeurosis', 'linea alba', 'ring$', 'trochlea',
    'tarsus', 'arch', 'tendon of', 'arytenoid', 'thyro', 'crico', 'pharyn', 'glossus', 'hyoid', 'digastric',
    'pterygoid', 'palato', 'stylo', 'levator palpebrae', 'diaphragm', 'transversus thoracis', 'innermost',
    'coccyg', 'levator ani', 'anal', 'pubo', 'genio', 'longus capitis', 'longus colli', 'capitis muscle',
    'intertransvers', 'interspinales', 'rotatores', 'multifidus', 'levatores', 'semispinalis',
    '^(superior|inferior|lateral|medial) (rectus|oblique) muscle', 'obturator internus', 'gemellus',
    'quadratus femoris', 'obturator externus', 'iliopectineal',
  ].join('|'),
  'i',
)

const contextParts = []
for (const [name, node] of muscleNodes) {
  if (used.has(name) || CONTEXT_EXCLUDE.test(name)) continue
  contextParts.push(bake(node))
}
groups.push({ name: '__context', geo: concat(contextParts), ratio: 0.15, error: 0.004 })

const BONE_EXCLUDE =
  /tooth|incisor|canine|premolar|molar|stapes|malleus|incus|sinus|cells of|arytenoid|cricoid|thyroid cartilage|septal cartilage|ethmoid|vomer|palatine|concha|lacrimal|hyoid/i
const boneParts = []
for (const n of boneDoc.getRoot().listNodes()) {
  if (!n.getMesh()) continue
  const name = n.getName()
  // Real bones have no suffix or a plain .l/.r suffix; others are landmarks/attachment areas.
  const suffix = name.match(/\.([a-z0-9]+)$/i)?.[1]
  if (suffix && suffix !== 'l' && suffix !== 'r') continue
  if (BONE_EXCLUDE.test(name)) continue
  boneParts.push(bake(n))
}
groups.push({ name: '__bones', geo: concat(boneParts), ratio: 0.15, error: 0.004 })

// ───────── output ─────────

const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene('body')
const material = doc.createMaterial('default')
let totalTris = 0

for (const g of groups) {
  if (g.geo.indices.length === 0) { console.warn('empty group', g.name); continue }
  const welded = weld(g.geo)
  const simp = simplify(welded, g.ratio, g.error)
  const nrm = normals(simp)
  const prim = doc
    .createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(simp.positions).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nrm).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(simp.indices).setBuffer(buffer))
    .setMaterial(material)
  const mesh = doc.createMesh(g.name).addPrimitive(prim)
  scene.addChild(doc.createNode(g.name).setMesh(mesh))
  const tris = simp.indices.length / 3
  totalTris += tris
  report.muscles[g.name] = { tris, srcTris: g.geo.indices.length / 3 }
}

if (report.missing.length) {
  console.error('MISSING meshes (nothing written):\n  ' + report.missing.join('\n  '))
  process.exit(2)
}

await doc.transform(prune(), dedup(), quantize({ quantizePosition: 14, quantizeNormal: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }))
doc.createExtension(KHRMeshQuantization).setRequired(true)
doc.createExtension(EXTMeshoptCompression).setRequired(true)

const bytes = await io.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).writeBinary(doc)
mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, bytes)
writeFileSync(REPORT, JSON.stringify({ totalTris, bytes: bytes.byteLength, ...report }, null, 2) + '\n')

console.log(`wrote ${OUT}: ${(bytes.byteLength / 1024 / 1024).toFixed(2)} MB, ${totalTris} tris`)
