// 第三版的資料格式：病症（癌症與疾病共用）、基因、基因主題文章。
import { z } from 'astro/zod';
import { Editorial, Fact, IsoDate, PLATE_IDS, SCENE_IDS, Source } from './common';
import type { Ref } from './index';

/** 身體位置圖：src/assets/anatomy/on-<value>-*.webp 疊在 body-*.webp 上 */
export const BODY_SPOTS = [
  'm-head-brain', 'm-head-pituitary', 'm-head-eyes', 'm-head-mouth', 'm-head-salivary', 'm-head-nose', 'm-head-throat', 'm-head-thyroid', 'm-head-skin',
  'm-torso-lungs', 'm-torso-pleura', 'm-torso-heart', 'm-torso-thymus', 'm-torso-esophagus', 'm-torso-stomach', 'm-torso-liver', 'm-torso-gallbladder', 'm-torso-pancreas', 'm-torso-spleen',
  'm-torso-small-intestine', 'm-torso-large-intestine', 'm-torso-kidneys', 'm-torso-adrenals', 'm-torso-bladder', 'm-torso-prostate', 'm-torso-testes', 'm-torso-spine', 'm-torso-lymph',
  'm-full-bones', 'm-full-marrow', 'm-full-muscles', 'm-full-vessels', 'm-full-nerves', 'm-full-knee', 'f-torso-breast', 'f-torso-uterus', 'f-torso-ovaries',
] as const;
/** 器官特寫：src/assets/anatomy/<value>-*.webp */
export const ORGAN_PICTURES = [
  'brain', 'brain-inside', 'pituitary', 'eye-socket', 'mouth-throat', 'skull', 'thyroid', 'chest', 'lungs', 'lungs-airways', 'heart', 'vessels', 'esophagus-stomach', 'liver', 'liver-inside', 'biliary-pancreas', 'pancreas', 'spleen',
  'intestines', 'colon', 'rectum', 'appendix', 'kidneys', 'adrenals', 'male-pelvis', 'prostate', 'testes', 'uterus', 'ovaries', 'female-pelvis', 'breast', 'spine', 'knee', 'lymph', 'muscles',
] as const;

export const CANCER_GROUPS = ['head-neck', 'brain-eye', 'chest', 'digestive', 'breast-women', 'urinary-men', 'blood-lymph', 'bone-soft', 'skin', 'endocrine', 'childhood', 'other'] as const;
export const DISEASE_GROUPS = [
  'heart-vessel', 'lung-airway', 'digestive', 'liver-gall-pancreas', 'metabolic-hormone', 'kidney-urinary', 'brain-nerve', 'mental', 'infection', 'immune-joint', 'blood', 'bone-muscle', 'skin', 'eye', 'ear-nose-throat', 'mouth-teeth',
  'women', 'men', 'pregnancy-newborn', 'genetic-rare', 'allergy', 'injury-poison',
] as const;
export const TREATMENT_KINDS = ['surgery', 'radiation', 'chemo', 'hormone', 'targeted', 'immuno', 'adc', 'cell', 'gene', 'radioligand', 'transplant', 'device', 'drug', 'vaccine', 'lifestyle', 'supportive', 'watch', 'other'] as const;
export const RESEARCH_STAGES = ['lab', 'phase1', 'phase2', 'phase3', 'review', 'new', 'clinical', 'practice'] as const;

const Keys = z.array(z.string()).min(1);
/** 有來源的一句或一小段 */
const Sourced = z.strictObject({ text: z.string().min(10).max(340), src: Keys });

export function makeV3Schemas(ref: Ref) {
  const meta = { sources: z.array(Source).min(2), asOf: IsoDate, lastVerified: IsoDate, editorial: Editorial };

  const condition = z.strictObject({
    kind: z.enum(['cancer', 'disease']),
    nameZh: z.string().min(2).max(30),
    nameEn: z.string(),
    /** 台灣常見的其他叫法、縮寫 */
    aliases: z.array(z.string()).default([]),
    group: z.enum([...new Set([...CANCER_GROUPS, ...DISEASE_GROUPS])] as [string, ...string[]]),
    /** 一般人關心的程度與篇幅：full 為完整頁，short 為精簡頁 */
    depth: z.enum(['full', 'short']).default('full'),
    codes: z.strictObject({ icd10: z.array(z.string().regex(/^[A-Z]\d{2}(\.\d{1,4})?(-[A-Z]\d{2}(\.\d{1,4})?)?$/)).default([]), orpha: z.array(z.number().int()).default([]) }),
    spot: z.enum(BODY_SPOTS).optional(),
    picture: z.enum(ORGAN_PICTURES).optional(),
    /** 40 字以內，用白話說這是什麼病 */
    oneLiner: z.string().min(8).max(48),
    summary: z.string().min(60).max(320),
    /** 身體裡發生什麼事 */
    mechanism: Sourced,
    /** 主要類型；癌症寫組織型別或分子分型 */
    types: z.array(z.strictObject({ name: z.string().max(40), nameEn: z.string().optional(), text: z.string().min(8).max(200), src: Keys })).max(10).default([]),
    causes: z.array(Sourced).min(1).max(6),
    signs: z.array(Sourced).min(1).max(5),
    /** 怎麼發現、怎麼確診；有台灣公費篩檢就寫在這裡 */
    detection: z.array(Sourced).min(1).max(5),
    numbers: z.array(Fact).max(6).default([]),
    /** 依情況說明目前怎麼治療 */
    care: z.array(z.strictObject({ when: z.string().max(30), text: z.string().min(16).max(320), src: Keys })).max(6).default([]),
    treatments: z
      .array(z.strictObject({ kind: z.enum(TREATMENT_KINDS), title: z.string().max(30), text: z.string().min(16).max(320), drugs: z.array(ref('drugs')).default([]), src: Keys }))
      .min(1)
      .max(10),
    /** 台灣健保或公費計畫的情況 */
    taiwan: z.array(Sourced).max(4).default([]),
    research: z.array(z.strictObject({ title: z.string().max(36), stage: z.enum(RESEARCH_STAGES), text: z.string().min(30).max(380), src: Keys })).max(8).default([]),
    genes: z.array(z.strictObject({ symbol: z.string().regex(/^[A-Z0-9-]+(orf\d+)?$/i), text: z.string().min(6).max(140), src: Keys })).max(12).default([]),
    /** 國健署癌症登記的類別名稱（程式據此畫趨勢圖） */
    registry: z.string().optional(),
    /** ClinicalTrials.gov 查詢條件（程式據此產生試驗快照） */
    trials: z.strictObject({ cond: z.string(), term: z.string().optional() }).optional(),
    companies: z.array(ref('companies')).default([]),
    related: z.array(ref('conditions')).max(8).default([]),
    glossary: z.array(ref('glossary')).default([]),
    plates: z.array(z.enum(PLATE_IDS)).default([]),
    scenes: z.array(z.enum(SCENE_IDS)).default([]),
    ...meta,
  });

  const gene = z.strictObject({
    symbol: z.string(),
    nameEn: z.string(),
    nameZh: z.string().optional(),
    aliases: z.array(z.string()).default([]),
    /** HGNC 編號與染色體位置，例如 17q21.31 */
    hgnc: z.string().regex(/^HGNC:\d+$/),
    location: z.string().regex(/^(\d{1,2}|X|Y|MT)([pq][\d.]*([-–][pq]?[\d.]+)?)?$/),
    /** 做出什麼：蛋白質或功能性 RNA */
    product: z.string().max(60),
    aminoAcids: z.number().int().positive().optional(),
    group: z.enum(['cancer', 'inherited', 'metabolism', 'brain', 'blood', 'immune', 'drug-response', 'heart', 'development', 'infection', 'tool']),
    oneLiner: z.string().min(8).max(48),
    does: Sourced,
    changes: Sourced,
    conditions: z.array(z.strictObject({ condition: ref('conditions').optional(), name: z.string(), text: z.string().min(8).max(200), src: Keys })).min(1).max(8),
    medicines: z.array(z.strictObject({ drug: ref('drugs').optional(), name: z.string(), text: z.string().min(8).max(240), src: Keys })).max(8).default([]),
    testing: Sourced.optional(),
    taiwan: Sourced.optional(),
    story: Sourced,
    /** src/assets/molecules/<id>.webp */
    molecule: z.string().optional(),
    scenes: z.array(z.enum(SCENE_IDS)).default([]),
    ...meta,
  });

  /** 基因主題文章（MDX）：學術領域、技術、社會 */
  const geneTopic = z.strictObject({
    title: z.string().min(2).max(30),
    titleEn: z.string(),
    part: z.enum(['field', 'tech', 'society']),
    order: z.number().int().min(1).max(99),
    tagline: z.string().max(60),
    description: z.string().min(40).max(160),
    keyFacts: z.array(Fact).min(1).max(5),
    milestones: z.array(z.strictObject({ year: z.string(), text: z.string().min(8).max(160), src: Keys })).max(8).default([]),
    /** 做這件事的公司或機構 */
    players: z.array(z.strictObject({ company: ref('companies').optional(), name: z.string(), text: z.string().min(6).max(140), src: Keys })).max(8).default([]),
    genes: z.array(ref('genes')).max(12).default([]),
    drugs: z.array(ref('drugs')).max(12).default([]),
    conditions: z.array(ref('conditions')).max(12).default([]),
    related: z.array(ref('gene-topics')).max(6).default([]),
    plates: z.array(z.enum(PLATE_IDS)).default([]),
    scenes: z.array(z.enum(SCENE_IDS)).default([]),
    glossary: z.array(ref('glossary')).default([]),
    ...meta,
  });
  return { condition, gene, geneTopic };
}
