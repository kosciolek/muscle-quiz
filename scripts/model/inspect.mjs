// QA helper: world-space bounding boxes of named source meshes.
// usage: node scripts/model/inspect.mjs <glb> "<name>" ...
import { NodeIO } from '@gltf-transform/core'
import { getBounds } from '@gltf-transform/functions'
const [file, ...names] = process.argv.slice(2)
const doc = await new NodeIO().read(file)
for (const n of doc.getRoot().listNodes()) {
  if (!names.includes(n.getName())) continue
  const b = getBounds(n)
  console.log(n.getName().padEnd(50), 'min', b.min.map((x) => x.toFixed(3)).join(','), 'max', b.max.map((x) => x.toFixed(3)).join(','))
}
