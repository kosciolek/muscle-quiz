import { NodeIO } from '@gltf-transform/core';
const io = new NodeIO();
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();
const out = [];
for (const n of root.listNodes()) {
  const m = n.getMesh(); if (!m) continue;
  let v = 0; for (const p of m.listPrimitives()) v += p.getAttribute('POSITION')?.getCount() ?? 0;
  out.push(`${n.getName()}\t${v}`);
}
console.log(out.join('\n'));
console.error('nodes w/ mesh', out.length, 'scale', root.listScenes()[0].listChildren().map(c=>c.getName()+':'+c.getScale()).join(','));
