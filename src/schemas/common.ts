// Shared primitives for every content collection.
import { z } from 'astro/zod';

/** 14 環節。順序即「從想法到病人」的順序；邊界規則見 docs/SEGMENTS.md。 */
export const SEGMENT_IDS = [
  'research-tools',
  'drug-discovery',
  'biotech',
  'clinical-cro',
  'api-materials',
  'cdmo',
  'pharma',
  'generics-biosimilars',
  'medical-devices',
  'diagnostics-imaging',
  'distribution-pharmacy',
  'providers',
  'payers',
  'digital-health',
] as const;
export type SegmentId = (typeof SEGMENT_IDS)[number];

/** 5 層 */
export const LAYER_IDS = ['explore', 'develop', 'medicines', 'devices', 'care'] as const;
export type LayerId = (typeof LAYER_IDS)[number];

/** 2D 圖解：每個都有 src/components/plates/art/<id>.astro 與 src/components/plates/meta/<id>.json */
export const PLATE_IDS = [
  'chain-panorama', 'trial-funnel', 'drug-sizes', 'money-flow',
  'glp1-action', 'adc-structure', 'biologics-plant', 'hospital-devices', 'sequencing-flow', 'patent-timeline', 'taiwan-map',
  // 第三版：癌症
  'cancer-origin', 'tumor-ecosystem', 'metastasis', 'cancer-treatments', 'immune-brake', 'car-t-journey', 'radioligand', 'cancer-taiwan-trends',
  // 第三版：基因
  'scale-journey', 'central-dogma', 'chromosome-map', 'mutation-types', 'inheritance', 'epigenetics', 'gene-editing-tools', 'gene-delivery', 'rna-medicines', 'sequencing-generations', 'genome-content', 'gene-history',
  // 第三版：疾病
  'artery-plaque', 'immune-response', 'neuron-synapse', 'kidney-filter',
] as const;
export type PlateId = (typeof PLATE_IDS)[number];

/** 3D 場景：src/three/scenes/<id>/（index.ts 與 meta.json），先顯示 src/assets/scene-posters/ 的靜態圖 */
export const SCENE_IDS = ['body-atlas', 'antibody-pd1', 'crispr-cut', 'glp1-receptor', 'aav-capsid', 'cell-cutaway'] as const;
export type SceneId = (typeof SCENE_IDS)[number];

export const GLOSSARY_CATEGORIES = [
  'basics',
  'drug-types',
  'discovery',
  'clinical',
  'regulation',
  'manufacturing',
  'devices',
  'diagnostics',
  'business',
  'payment',
  'taiwan',
] as const;

/** 學習路線（四條） */
export const TRACK_IDS = ['drug', 'device', 'system', 'taiwan'] as const;
export type TrackId = (typeof TRACK_IDS)[number];

export const Slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'kebab-case ASCII only');

/** YYYY-MM-DD. YAML may coerce dates into Date objects, so accept those too. */
export const IsoDate = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.iso.date(),
);

/** YYYY | YYYY-MM | YYYY-MM-DD */
export const PartialDate = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'number' ? String(v) : v),
  z.string().regex(/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/, 'YYYY | YYYY-MM | YYYY-MM-DD'),
);

export const Level = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const CURRENCIES = [
  'USD', 'TWD', 'JPY', 'KRW', 'EUR', 'CNY', 'HKD', 'GBP', 'CHF', 'SEK', 'DKK', 'INR', 'AUD', 'ILS',
] as const;
export const Currency = z.enum(CURRENCIES);

export const Region = z.enum(['TW', 'US', 'CN', 'JP', 'KR', 'EU', 'UK', 'IN', 'IL', 'AU', 'OTHER']);

/** 撰寫者與查核者必須不同（scripts/validate-data.ts 會檢查）。 */
export const Editorial = z.strictObject({
  status: z.enum(['draft', 'researched', 'fact-checked']),
  author: z.string().min(1),
  checkedBy: z.string().optional(),
  checkedOn: IsoDate.optional(),
  notes: z.string().optional(),
});

export const SourceType = z.enum([
  'filing', 'annual-report', 'ir-presentation', 'press-release', 'monthly-revenue', 'company-site',
  'paper', 'registry', 'regulator', 'government', 'law', 'dataset', 'association', 'news', 'analyst', 'other',
]);

export const Source = z.strictObject({
  key: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  title: z.string().min(2),
  publisher: z.string().min(2),
  url: z.url(),
  type: SourceType,
  lang: z.enum(['zh-TW', 'zh-CN', 'en', 'ja', 'ko', 'de', 'fr', 'da', 'other']).default('en'),
  published: PartialDate.optional(),
  accessed: IsoDate,
  note: z.string().optional(),
});
export type SourceT = z.infer<typeof Source>;

/** 一個有日期、有來源的數字；`src` 指向同一檔案 sources[].key。 */
export const Fact = z.strictObject({
  label: z.string().min(2),
  value: z.string().min(1),
  asOf: PartialDate,
  src: z.string(),
  note: z.string().optional(),
  /** company = 公司自己公布；estimate = 第三方估計；media = 媒體報導；official = 主管機關或登錄資料 */
  basis: z.enum(['company', 'official', 'study', 'estimate', 'media']).default('company'),
});
export type FactT = z.infer<typeof Fact>;

export const EXCHANGES = [
  'TWSE', 'TPEx', 'NASDAQ', 'NYSE', 'TSE', 'KRX', 'KOSDAQ', 'HKEX', 'SSE', 'SZSE', 'STAR', 'Euronext',
  'LSE', 'XETRA', 'SIX', 'OMX', 'NSE', 'ASX', 'other',
] as const;

/** 藥物種類 */
export const MODALITIES = [
  'small-molecule', 'peptide', 'antibody', 'adc', 'cell', 'gene', 'rna', 'radio', 'vaccine', 'protein',
] as const;
export type Modality = (typeof MODALITIES)[number];

/** 核准地區 */
export const MARKETS = ['US', 'EU', 'JP', 'CN', 'TW'] as const;
