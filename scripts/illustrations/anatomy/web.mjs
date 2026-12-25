// The rotatable body: a light version of research/evidence/anatomy/body.glb → public/models/body.glb (meshopt compressed).
//   node scripts/illustrations/anatomy/web.mjs
import { statSync, mkdirSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune, simplifyPrimitive, weldPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
// triangles kept per organ; anything not listed is left out
const KEEP = { skin: 8000, bones: 24000, muscles: 0, arteries: 24000, brain: 9000, 'spinal-cord': 900, 'nerve-tree': 5000, pituitary: 200, eyes: 900, nose: 700, tongue: 500, teeth: 2600, 'salivary-glands': 500, larynx: 1600, thyroid: 900, trachea: 1200, bronchi: 3500, lungs: 5000, heart: 5000, aorta: 1200, thymus: 500, esophagus: 700, stomach: 1500, liver: 4000, gallbladder: 1200, pancreas: 1800, spleen: 800, duodenum: 900, 'small-intestine': 6500, 'large-intestine': 6500, kidneys: 1600, adrenals: 700, ureters: 900, bladder: 700, prostate: 400, testes: 600, uterus: 1200, ovaries: 400, 'fallopian-tubes': 1400, 'lymph-nodes': 2600 };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read('research/evidence/anatomy/body.glb'); let total = 0;
for (const n of doc.getRoot().listNodes()) {
  const k = KEEP[n.getName()]; if (!k) { n.getMesh()?.dispose(); n.dispose(); continue; }
  for (const p of n.getMesh().listPrimitives()) { const t = p.getIndices().getCount() / 3; weldPrimitive(p); if (t > k) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: k / t, error: n.getName() === 'arteries' ? 0.004 : 0.02 }); const r = p.getIndices().getCount() / 3; total += r; if (r > k * 1.4) console.log(`${n.getName()}: ${Math.round(r)} triangles (wanted ${k})`); }
  n.setScale([0.01, 0.01, 0.01]);
}
await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 13, quantizeNormal: 8 }));
mkdirSync('public/models', { recursive: true }); await io.write('public/models/body.glb', doc);
console.log(Math.round(total), 'triangles,', Math.round(statSync('public/models/body.glb').size / 1024), 'KB');
