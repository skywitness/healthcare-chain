// Static taxonomy (segments, layers, levels, labels) and safe wrappers around the content collections.
// Server/build-time only.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { getCollection, getEntry, type CollectionEntry, type CollectionKey } from 'astro:content';
import { SEGMENT_IDS, type LayerId, type Modality, type SegmentId, type TrackId } from '../schemas/common';

export type { SegmentId, LayerId, TrackId, Modality };
export type Level = 1 | 2 | 3;

export interface SegmentMeta {
  id: SegmentId;
  order: number;
  title: string;
  titleEn: string;
  /** compact label for chips, legends and drawings */
  short: string;
  layer: LayerId;
  /** CSS colour expression for text */
  color: string;
}

const SEG: ReadonlyArray<Omit<SegmentMeta, 'color' | 'order'>> = [
  { id: 'research-tools', title: '研究工具、試劑與基因定序', titleEn: 'Research Tools, Reagents & Sequencing', short: '研究工具', layer: 'explore' },
  { id: 'drug-discovery', title: '藥物探索與 AI 製藥', titleEn: 'Drug Discovery & AI', short: '藥物探索', layer: 'explore' },
  { id: 'biotech', title: '生技新藥公司', titleEn: 'Biotech', short: '生技新藥', layer: 'explore' },
  { id: 'clinical-cro', title: '臨床試驗與 CRO', titleEn: 'Clinical Trials & CROs', short: '臨床試驗', layer: 'develop' },
  { id: 'api-materials', title: '原料藥與關鍵原料', titleEn: 'APIs & Key Materials', short: '原料藥', layer: 'develop' },
  { id: 'cdmo', title: '委託開發製造（CDMO）', titleEn: 'Contract Development & Manufacturing', short: '代工製造', layer: 'develop' },
  { id: 'pharma', title: '大型藥廠與疫苗', titleEn: 'Big Pharma & Vaccines', short: '大型藥廠', layer: 'medicines' },
  { id: 'generics-biosimilars', title: '學名藥與生物相似藥', titleEn: 'Generics & Biosimilars', short: '學名藥', layer: 'medicines' },
  { id: 'medical-devices', title: '醫療器材', titleEn: 'Medical Devices', short: '醫療器材', layer: 'devices' },
  { id: 'diagnostics-imaging', title: '檢驗診斷與影像', titleEn: 'Diagnostics & Imaging', short: '診斷影像', layer: 'devices' },
  { id: 'distribution-pharmacy', title: '藥品通路與藥局', titleEn: 'Distribution & Pharmacy', short: '通路藥局', layer: 'care' },
  { id: 'providers', title: '醫院與照護服務', titleEn: 'Hospitals & Care', short: '醫院照護', layer: 'care' },
  { id: 'payers', title: '健保與保險', titleEn: 'Payers', short: '健保保險', layer: 'care' },
  { id: 'digital-health', title: '數位醫療與醫療 AI', titleEn: 'Digital Health & Medical AI', short: '數位醫療', layer: 'care' },
];
/** All 14 segments, from idea to patient. */
export const SEGMENTS: readonly SegmentMeta[] = SEG.map((s, i) => ({ ...s, order: i + 1, color: `var(--seg-${s.id})` }));
const SEGMENT_MAP = new Map<string, SegmentMeta>(SEGMENTS.map((s) => [s.id, s]));
export function isSegmentId(id: string): id is SegmentId {
  return (SEGMENT_IDS as readonly string[]).includes(id);
}
export function segmentMeta(id: string | { id: string }): SegmentMeta | undefined {
  return SEGMENT_MAP.get(typeof id === 'string' ? id : id.id);
}

export interface LayerMeta {
  id: LayerId;
  order: number;
  title: string;
  /** what this layer hands to the next one */
  hands: string;
  color: string;
  segments: SegmentId[];
}
const LAYER_BASE: ReadonlyArray<Pick<LayerMeta, 'id' | 'title' | 'hands'>> = [
  { id: 'explore', title: '探索', hands: '候選藥物' },
  { id: 'develop', title: '試驗與製造', hands: '證據與產品' },
  { id: 'medicines', title: '藥品', hands: '核准的藥' },
  { id: 'devices', title: '醫材與診斷', hands: '器材與檢查' },
  { id: 'care', title: '照護與支付', hands: '治療' },
];
export const LAYERS: readonly LayerMeta[] = LAYER_BASE.map((l, i) => ({
  ...l,
  order: i + 1,
  color: `var(--layer-${l.id})`,
  segments: SEGMENTS.filter((s) => s.layer === l.id).map((s) => s.id),
}));
export const layerMeta = (id: string): LayerMeta | undefined => LAYERS.find((l) => l.id === id);

export interface LevelMeta {
  level: Level;
  label: string;
  color: string;
}
export const LEVELS: readonly LevelMeta[] = [
  { level: 1, label: '入門', color: 'var(--level-1)' },
  { level: 2, label: '進階', color: 'var(--level-2)' },
  { level: 3, label: '深入', color: 'var(--level-3)' },
];
export const levelMeta = (level: number): LevelMeta => LEVELS[Math.min(3, Math.max(1, Math.round(level))) - 1]!;

export const TRACKS: Record<TrackId, { title: string; question: string; hue: SegmentId }> = {
  drug: { title: '新藥線', question: '一顆藥怎麼從想法走到病人手上？', hue: 'pharma' },
  device: { title: '醫材線', question: '醫院裡的器材怎麼來、怎麼審？', hue: 'medical-devices' },
  system: { title: '制度線', question: '誰審查、誰付錢、怎麼讀新聞？', hue: 'payers' },
  taiwan: { title: '台灣線', question: '台灣公司站在鏈上的哪裡？', hue: 'cdmo' },
};

export const REGION_LABELS: Record<string, string> = {
  TW: '台灣', US: '美國', CN: '中國', JP: '日本', KR: '韓國', EU: '歐洲', UK: '英國', IN: '印度', IL: '以色列', AU: '澳洲', OTHER: '其他',
};
export const MARKET_LABELS: Record<string, string> = { US: '美國', EU: '歐盟', JP: '日本', CN: '中國', TW: '台灣' };
export const MARKET_AGENCY: Record<string, string> = { US: 'FDA', EU: 'EMA', JP: 'PMDA／厚勞省', CN: 'NMPA', TW: '食藥署 TFDA' };

export const MODALITY_LABELS: Record<Modality, string> = {
  'small-molecule': '小分子', peptide: '胜肽', antibody: '抗體', adc: 'ADC', cell: '細胞治療', gene: '基因治療',
  rna: 'RNA 藥物', radio: '放射性藥物', vaccine: '疫苗', protein: '蛋白質藥物',
};
export const APPROVAL_LABELS: Record<string, { label: string; tone: 'pos' | 'info' | 'warn' | 'neutral' | 'neg' }> = {
  approved: { label: '已核准', tone: 'pos' },
  conditional: { label: '有條件核准', tone: 'info' },
  'under-review': { label: '審查中', tone: 'warn' },
  withdrawn: { label: '已撤回', tone: 'neg' },
  'not-approved': { label: '未核准', tone: 'neutral' },
  unknown: { label: '未查到資料', tone: 'neutral' },
};
export const GLOSSARY_LABELS: Record<string, string> = {
  basics: '基本概念', 'drug-types': '藥物種類', discovery: '藥物探索', clinical: '臨床試驗', regulation: '審查與法規',
  manufacturing: '生產製造', devices: '醫療器材', diagnostics: '檢驗診斷', business: '商業模式', payment: '支付與藥價', taiwan: '台灣制度',
};
export const BASIS_LABELS: Record<string, string> = {
  company: '公司公布', official: '官方資料', study: '研究論文', estimate: '第三方估計', media: '媒體報導',
};

/** 每個藥物頁與疾病頁都要放（scripts/check-content-rules.ts 會檢查建置結果） */
export const MEDICAL_NOTICE = '內容供認識產業與科學，不是醫療建議，用藥請詢問醫師或藥師。';

// ───────────── YAML data files ─────────────
const cache = new Map<string, unknown>();
export function readData<T>(rel: string): T | undefined {
  if (cache.has(rel) && !import.meta.env.DEV) return cache.get(rel) as T;
  const p = join(process.cwd(), 'src/data', rel);
  if (!existsSync(p)) return undefined;
  const text = readFileSync(p, 'utf8');
  const v = (rel.endsWith('.json') ? JSON.parse(text) : parse(text)) as T;
  cache.set(rel, v);
  return v;
}

// ───────────── Safe content-collection wrappers ─────────────
export async function safeCollection<C extends CollectionKey>(collection: C): Promise<CollectionEntry<C>[]> {
  try {
    const list = await getCollection(collection);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
export async function safeEntry<C extends CollectionKey>(collection: C, id: string | { id: string }): Promise<CollectionEntry<C> | undefined> {
  const key = typeof id === 'string' ? id : id.id;
  try {
    return (await (getEntry as (c: C, id: string) => Promise<CollectionEntry<C> | undefined>)(collection, key)) ?? undefined;
  } catch {
    return undefined;
  }
}
export async function safeEntries<C extends CollectionKey>(collection: C, ids: ReadonlyArray<string | { id: string }>): Promise<CollectionEntry<C>[]> {
  const out: CollectionEntry<C>[] = [];
  for (const id of ids) {
    const e = await safeEntry(collection, id);
    if (e) out.push(e);
  }
  return out;
}

export interface CompanyDisplay {
  id: string;
  name: string;
  nameZh: string;
  segment: SegmentId | undefined;
  exists: boolean;
}
export async function companyDisplay(id: string | { id: string }): Promise<CompanyDisplay> {
  const key = typeof id === 'string' ? id : id.id;
  const e = await safeEntry('companies', key);
  if (!e) return { id: key, name: key, nameZh: key, segment: undefined, exists: false };
  const seg = e.data.primarySegment.id;
  return { id: key, name: e.data.name, nameZh: e.data.nameZh, segment: isSegmentId(seg) ? seg : undefined, exists: true };
}
/** 疾病專題的固定順序 */
const DISEASE_ORDER = ['obesity-diabetes', 'cancer', 'autoimmune', 'brain-nerve', 'rare-diseases', 'heart-stroke', 'kidney-dialysis', 'infections-vaccines', 'mental-health', 'lungs-breathing', 'liver-hepatitis', 'eyes-vision', 'womens-fertility', 'bones-ageing', 'skin-allergy'];
export const byOrder = <T extends { id: string }>(list: readonly T[]): T[] => [...list].sort((a, b) => DISEASE_ORDER.indexOf(a.id) - DISEASE_ORDER.indexOf(b.id));
export async function articles(): Promise<CollectionEntry<'learn'>[]> {
  return (await safeCollection('learn')).sort((a, b) => a.data.order - b.data.order);
}
