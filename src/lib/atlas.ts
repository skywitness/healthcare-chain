// Which organs of the 3D body open which pages: groups body spots into clickable organs for the body-atlas scene.
import type { CollectionEntry } from 'astro:content';
import type { AtlasData, AtlasOrgan } from '../three/scenes/body-atlas';
import { conditionHref } from './paths';

const ORGANS: { id: string; label: string; parts: string[]; spots: string[] }[] = [
  { id: 'brain', label: '腦與神經', parts: ['brain', 'spinal-cord', 'nerve-tree'], spots: ['m-head-brain', 'm-full-nerves'] },
  { id: 'pituitary', label: '腦下垂體', parts: ['pituitary'], spots: ['m-head-pituitary'] },
  { id: 'eyes', label: '眼睛', parts: ['eyes'], spots: ['m-head-eyes'] },
  { id: 'nose', label: '鼻子與鼻咽', parts: ['nose'], spots: ['m-head-nose'] },
  { id: 'mouth', label: '口腔與唾液腺', parts: ['tongue', 'teeth', 'salivary-glands'], spots: ['m-head-mouth', 'm-head-salivary'] },
  { id: 'throat', label: '喉嚨與氣管', parts: ['larynx', 'trachea'], spots: ['m-head-throat'] },
  { id: 'thyroid', label: '甲狀腺', parts: ['thyroid'], spots: ['m-head-thyroid'] },
  { id: 'lungs', label: '肺與胸膜', parts: ['lungs', 'bronchi'], spots: ['m-torso-lungs', 'm-torso-pleura'] },
  { id: 'heart', label: '心臟與血管', parts: ['heart', 'aorta', 'arteries'], spots: ['m-torso-heart', 'm-full-vessels'] },
  { id: 'thymus', label: '胸腺', parts: ['thymus'], spots: ['m-torso-thymus'] },
  { id: 'esophagus', label: '食道', parts: ['esophagus'], spots: ['m-torso-esophagus'] },
  { id: 'stomach', label: '胃', parts: ['stomach'], spots: ['m-torso-stomach'] },
  { id: 'liver', label: '肝臟', parts: ['liver'], spots: ['m-torso-liver'] },
  { id: 'gallbladder', label: '膽囊與膽管', parts: ['gallbladder'], spots: ['m-torso-gallbladder'] },
  { id: 'pancreas', label: '胰臟', parts: ['pancreas'], spots: ['m-torso-pancreas'] },
  { id: 'spleen', label: '脾臟', parts: ['spleen'], spots: ['m-torso-spleen'] },
  { id: 'small-intestine', label: '小腸', parts: ['small-intestine', 'duodenum'], spots: ['m-torso-small-intestine'] },
  { id: 'large-intestine', label: '大腸', parts: ['large-intestine'], spots: ['m-torso-large-intestine'] },
  { id: 'kidneys', label: '腎臟與輸尿管', parts: ['kidneys', 'ureters'], spots: ['m-torso-kidneys'] },
  { id: 'adrenals', label: '腎上腺', parts: ['adrenals'], spots: ['m-torso-adrenals'] },
  { id: 'bladder', label: '膀胱', parts: ['bladder'], spots: ['m-torso-bladder'] },
  { id: 'prostate', label: '攝護腺', parts: ['prostate'], spots: ['m-torso-prostate'] },
  { id: 'testes', label: '睪丸', parts: ['testes'], spots: ['m-torso-testes'] },
  { id: 'uterus', label: '子宮', parts: ['uterus', 'fallopian-tubes'], spots: ['f-torso-uterus'] },
  { id: 'ovaries', label: '卵巢', parts: ['ovaries'], spots: ['f-torso-ovaries'] },
  { id: 'lymph', label: '淋巴結', parts: ['lymph-nodes'], spots: ['m-torso-lymph'] },
  { id: 'bones', label: '骨骼與骨髓', parts: ['bones'], spots: ['m-full-bones', 'm-full-marrow', 'm-full-knee', 'm-torso-spine'] },
];
export function atlasData(entries: readonly CollectionEntry<'conditions'>[]): AtlasData {
  const organs: AtlasOrgan[] = ORGANS.map((o) => ({ id: o.id, label: o.label, parts: o.parts, items: entries.filter((e) => e.data.spot && o.spots.includes(e.data.spot)).map((e) => ({ label: e.data.nameZh, href: conditionHref(e) })) })).filter((o) => o.items.length);
  return { organs };
}
