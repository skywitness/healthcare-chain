/** 藥物頁的圖解：每個藥最多一張，step 是一開始停在哪一步（圖解的步驟見 src/components/plates/meta/<id>.json）。沒列出的藥就不放圖。 */
import type { PlateId, SceneId } from '../schemas/common';

export interface DrugPlate {
  id: PlateId;
  step?: number;
  caption?: string;
}
const glp1: DrugPlate = { id: 'glp1-action' };
const adc: DrugPlate = { id: 'adc-structure' };
const car = (target: string): DrugPlate => ({ id: 'car-t-journey', ...(target !== 'CD19' && { caption: `圖中以認 CD19 的 CAR-T 為例；這款藥認的是 ${target}，製作的步驟相同。` }) });

export const DRUG_PLATES: Record<string, DrugPlate> = {
  'axicabtagene-ciloleucel': car('CD19'),
  tisagenlecleucel: car('CD19'),
  'ciltacabtagene-autoleucel': car('BCMA'),
  'exagamglogene-autotemcel': { id: 'gene-delivery', step: 4 },
  'onasemnogene-abeparvovec': { id: 'gene-delivery', step: 2 },
  'eladocagene-exuparvovec': { id: 'gene-delivery', step: 2 },
  'datopotamab-deruxtecan': adc,
  'enfortumab-vedotin': adc,
  'sacituzumab-govitecan': adc,
  'trastuzumab-deruxtecan': adc,
  pembrolizumab: { id: 'immune-brake', step: 3 },
  nivolumab: { id: 'immune-brake', step: 3 },
  ivonescimab: { id: 'immune-brake', step: 3, caption: '這款藥同時抓住 PD-1 和 VEGF，圖中只畫擋住 PD-1 的部分。' },
  tozinameran: { id: 'rna-medicines', step: 1 },
  inclisiran: { id: 'rna-medicines', step: 2 },
  vutrisiran: { id: 'rna-medicines', step: 2 },
  nusinersen: { id: 'rna-medicines', step: 4 },
  tofersen: { id: 'rna-medicines', step: 5 },
  atorvastatin: { id: 'artery-plaque', step: 8 },
  evolocumab: { id: 'artery-plaque', step: 8 },
  empagliflozin: { id: 'kidney-filter', step: 6 },
  finerenone: { id: 'kidney-filter', step: 7 },
  lecanemab: { id: 'neuron-synapse', step: 5 },
  donanemab: { id: 'neuron-synapse', step: 5 },
  'levodopa-carbidopa': { id: 'neuron-synapse', step: 6 },
  semaglutide: { ...glp1, step: 6 },
  liraglutide: glp1,
  dulaglutide: glp1,
  tirzepatide: { ...glp1, step: 7 },
  orforglipron: { ...glp1, step: 7 },
  'cagrilintide-semaglutide': glp1,
  'lutetium-vipivotide-tetraxetan': { id: 'radioligand' },
  'lutetium-dotatate': { id: 'radioligand', caption: '圖中以認 PSMA 的藥為例；這款藥認的是體抑素受體，做法相同。' },
};

/** 藥物頁的 3D 場景（src/three/scenes/<id>/），寫法同上。step 不是 0 時，海報也要有那一步：posters.mjs <id>:<step>。 */
export interface DrugScene {
  id: SceneId;
  step?: number;
  caption?: string;
}
export const DRUG_SCENES: Record<string, DrugScene> = {
  pembrolizumab: { id: 'antibody-pd1', step: 4 },
  nivolumab: { id: 'antibody-pd1', step: 4, caption: '模型用的是 pembrolizumab。nivolumab 也是 IgG4 抗體，同樣抓住 PD-1、擋住 PD-L1，只是碰到 PD-1 的位置不完全相同。' },
  semaglutide: { id: 'glp1-receptor', step: 2 },
  liraglutide: { id: 'glp1-receptor', step: 2, caption: '模型用的是司美格魯肽。liraglutide 接的是同一個受體，也帶著一條脂肪酸，但胺基酸只換了第 34 位，第 8 位沒有換。' },
  tirzepatide: { id: 'glp1-receptor', step: 6 },
  orforglipron: { id: 'glp1-receptor', step: 6 },
  'exagamglogene-autotemcel': { id: 'crispr-cut', step: 7 },
  'onasemnogene-abeparvovec': { id: 'aav-capsid', step: 7, caption: '單獨拆開來看的外殼是 AAV2。Zolgensma 用的是 AAV9，見「認門」和這一步的黃綠色外殼；它裝的 DNA 會自己對摺成雙股，和圖中的單股不同。' },
  'eladocagene-exuparvovec': { id: 'aav-capsid', step: 2 },
};
