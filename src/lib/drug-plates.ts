/** 藥物頁的圖解：每個藥最多一張，step 是一開始停在哪一步（圖解的步驟見 src/components/plates/meta/<id>.json）。沒列出的藥就不放圖。 */
import type { PlateId } from '../schemas/common';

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
