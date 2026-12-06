import { NodeIO } from '@gltf-transform/core';
import { getBounds } from '@gltf-transform/functions';
const doc = await new NodeIO().read(process.argv[2]);
const scene = doc.getRoot().listScenes()[0];
console.log(JSON.stringify(getBounds(scene)));
const n = doc.getRoot().listNodes().find(n=>n.getName()===process.argv[3]);
if (n) { console.log(n.getName(), JSON.stringify(getBounds(n)), 'parent chain:'); let p=n; while(p){ console.log(' ', p.getName(), p.getTranslation(), p.getRotation(), p.getScale()); p = p.getParentNode?.() ?? null; } }
