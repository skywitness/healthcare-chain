// Collection schemas, built as a factory over `ref` so that standalone scripts (scripts/validate-data.ts)
// can validate files without the astro:content virtual module.
import { z } from 'astro/zod';
import {
  Currency, EXCHANGES, Editorial, Fact, GLOSSARY_CATEGORIES, IsoDate, LAYER_IDS, Level, MARKETS, MODALITIES,
  PLATE_IDS, PartialDate, Region, Source, TRACK_IDS,
} from './common';
import { makeV3Schemas } from './v3';

export * from './common';
export * from './v3';

export type CollectionName = 'learn' | 'segments' | 'companies' | 'drugs' | 'diseases' | 'glossary' | 'policy' | 'conditions' | 'genes' | 'gene-topics';
export type RefValue = { collection: string; id: string };
export type Ref = (c: CollectionName) => z.ZodType<RefValue, any>;

export function makeSchemas(ref: Ref) {
  const meta = {
    sources: z.array(Source).min(1),
    /** 內容的資料截止日 */
    asOf: IsoDate,
    /** 最近一次對照來源的日期 */
    lastVerified: IsoDate,
    editorial: Editorial,
  };

  const learn = z.strictObject({
    title: z.string().min(4).max(48),
    subtitle: z.string().max(80).optional(),
    description: z.string().min(40).max(160),
    level: Level,
    order: z.number().int().min(1).max(99),
    track: z.enum(TRACK_IDS),
    minutes: z.number().int().min(3).max(45),
    prerequisites: z.array(ref('learn')).default([]),
    next: z.array(ref('learn')).max(3).default([]),
    segments: z.array(ref('segments')).default([]),
    glossary: z.array(ref('glossary')).default([]),
    plates: z.array(z.enum(PLATE_IDS)).default([]),
    keyTakeaways: z.array(z.string().max(90)).min(3).max(6),
    ...meta,
    sources: z.array(Source).min(2),
  });

  const segment = z.strictObject({
    title: z.string(),
    titleEn: z.string(),
    order: z.number().int().min(1).max(14),
    layer: z.enum(LAYER_IDS),
    tagline: z.string().max(60),
    description: z.string().min(40).max(160),
    upstream: z.array(ref('segments')),
    downstream: z.array(ref('segments')),
    scope: z.strictObject({ includes: z.array(z.string()).min(2), excludes: z.array(z.string()).default([]) }),
    /** 誰付錢給這個環節 */
    whoPays: z.string().min(12),
    keyFacts: z.array(Fact).min(2).max(6),
    featuredCompanies: z.array(ref('companies')).min(2).max(8),
    taiwanRole: z.string().min(20),
    glossary: z.array(ref('glossary')).default([]),
    ...meta,
    sources: z.array(Source).min(2),
  });

  /** 金額一律為公司公布的原幣百萬元。不放股價、市值、評等或目標價。 */
  const Financials = z.strictObject({
    currency: Currency,
    fiscalYearNote: z.string().optional(),
    years: z
      .array(
        z.strictObject({
          /** FY2025 = 完整會計年度；2026-9M = 2026 年前三季累計 */
          fy: z.string().regex(/^(FY\d{4}|\d{4}-9M)$/),
          end: IsoDate,
          revenue: z.number().nonnegative(),
          /** 毛利率（%）：營收減營業成本，或公司列出的毛利 */
          grossMargin: z.number().min(-1000).max(100).optional(),
          /** 研發費用（百萬） */
          rnd: z.number().nonnegative().optional(),
          src: z.string(),
          note: z.string().optional(),
        }),
      )
      .min(1)
      .max(4),
  });

  const company = z
    .strictObject({
      /** full = 完整檔案（故事、財務、大事記）；brief = 簡短檔案（角色、簡介、產品） */
      depth: z.enum(['full', 'brief']).default('full'),
      name: z.string(),
      nameZh: z.string(),
      aliases: z.array(z.string()).default([]),
      /** 官方網站；網站失效或疑似遭入侵時留空，不把讀者帶過去 */
      website: z.url().optional(),
      hq: z.strictObject({ cityZh: z.string(), country: z.string().length(2) }),
      region: Region,
      founded: z.number().int().min(1600).max(2026).optional(),
      ownership: z.enum(['listed', 'private', 'subsidiary', 'state-owned', 'nonprofit']),
      listings: z.array(z.strictObject({ exchange: z.enum(EXCHANGES), ticker: z.string().min(1) })).default([]),
      primarySegment: ref('segments'),
      segments: z.array(ref('segments')).min(1),
      /** 一句話：在產業鏈中的角色（列表與卡片用） */
      role: z.string().min(12).max(70),
      summary: z.string().min(60).max(320),
      products: z
        .array(
          z.strictObject({
            name: z.string(),
            nameZh: z.string().optional(),
            category: z.string(),
            description: z.string().min(10),
            drug: ref('drugs').optional(),
            src: z.string().optional(),
          }),
        )
        .min(1)
        .max(8),
      facts: z.array(Fact).max(6).default([]),
      financials: Financials.optional(),
      /** 沒有財務資料時的原因（未上市、尚無產品營收…） */
      financialsNote: z.string().optional(),
      relationships: z
        .array(
          z.strictObject({
            company: ref('companies'),
            type: z.enum(['supplier', 'customer', 'partner', 'competitor', 'parent']),
            note: z.string().optional(),
            src: z.string().optional(),
          }),
        )
        .default([]),
      /** 2–4 段說明：怎麼賺錢、在鏈上的位置、值得觀察的事。每段至少一個來源。 */
      story: z
        .array(z.strictObject({ heading: z.string().min(4).max(24), text: z.string().min(60).max(420), src: z.array(z.string()).min(1) }))
        .max(4)
        .default([]),
      timeline: z
        .array(
          z.strictObject({
            date: PartialDate,
            title: z.string().min(6).max(80),
            detail: z.string().optional(),
            kind: z.enum(['founding', 'ipo', 'product', 'approval', 'trial', 'deal', 'acquisition', 'funding', 'policy', 'milestone', 'other']),
            /** 授權案：頭期款與里程碑金上限分開寫 */
            upfront: z.string().optional(),
            milestones: z.string().optional(),
            /** 一個或多個來源；第一個用在「近期大事」 */
            src: z.union([z.string(), z.array(z.string()).min(1)]),
          }),
        )
        .max(10)
        .default([]),
      ...meta,
      sources: z.array(Source).min(2),
    })
    .superRefine((c, ctx) => {
      const add = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
      if (c.ownership === 'listed' && c.listings.length === 0) add('listings', 'listed company needs ≥1 listing');
      if (!c.segments.some((s) => s.id === c.primarySegment.id)) add('segments', 'segments must include primarySegment');
      if (c.depth === 'brief') {
        if (c.story.length) add('story', 'brief profiles have no story; put it in summary or use depth: full');
        if (c.timeline.length > 4) add('timeline', 'brief profiles list at most 4 events');
        return;
      }
      if (c.story.length < 2) add('story', 'needs 2–4 sections');
      if (c.timeline.length < 3) add('timeline', 'needs 3–10 events');
      if (c.products.length < 2) add('products', 'needs 2–8 products');
      if (c.sources.length < 3) add('sources', 'needs ≥3 sources');
      if (!c.financials && !c.financialsNote) add('financialsNote', 'say why there are no financials');
    });

  const drug = z.strictObject({
    /** 學名（INN） */
    inn: z.string(),
    nameZh: z.string(),
    brands: z.array(z.strictObject({ name: z.string(), nameZh: z.string().optional(), note: z.string().optional() })).min(1),
    modality: z.enum(MODALITIES),
    target: z.string(),
    /** 一句話：這是什麼 */
    tagline: z.string().min(12).max(70),
    mechanism: z.string().min(60).max(500),
    developers: z.array(z.strictObject({ company: ref('companies').optional(), name: z.string(), role: z.string() })).min(1),
    diseases: z.array(z.string()).min(1),
    diseasePages: z.array(ref('diseases')).default([]),
    /** 各地區核准狀態；五個地區都要列，未核准寫 not-approved，查不到寫 unknown */
    approvals: z
      .array(
        z.strictObject({
          market: z.enum(MARKETS),
          status: z.enum(['approved', 'conditional', 'withdrawn', 'under-review', 'not-approved', 'unknown']),
          date: PartialDate.optional(),
          /** 日期的補充，例如許可證曾換發 */
          dateNote: z.string().optional(),
          indication: z.string(),
          src: z.string().optional(),
        }),
      )
      .length(MARKETS.length),
    trials: z
      .array(
        z.strictObject({
          name: z.string(),
          nct: z.string().regex(/^NCT\d{8}$/).optional(),
          phase: z.string(),
          enrolled: z.number().int().positive(),
          duration: z.string(),
          population: z.string(),
          comparator: z.string(),
          result: z.string().min(20),
          src: z.string(),
        }),
      )
      .min(1)
      .max(4),
    sideEffects: z.strictObject({ common: z.string().min(10), serious: z.string().min(10), src: z.string() }),
    patent: z.strictObject({ text: z.string().min(10), src: z.string().optional() }).optional(),
    reimbursement: z.strictObject({ taiwan: z.string().min(6), src: z.union([z.string(), z.array(z.string()).min(1)]).optional() }),
    /** 產業鏈看點：原料、代工、給付… */
    chainNotes: z.array(z.union([z.string().min(12), z.strictObject({ text: z.string().min(12), src: z.array(z.string()).min(1) })])).min(1).max(4),
    glossary: z.array(ref('glossary')).default([]),
    ...meta,
    sources: z.array(Source).min(3),
  });

  const disease = z.strictObject({
    title: z.string(),
    titleEn: z.string(),
    tagline: z.string().max(60),
    description: z.string().min(40).max(160),
    keyFacts: z.array(Fact).min(2).max(6),
    drugs: z.array(ref('drugs')).default([]),
    /** 本站相關的癌症與疾病頁 */
    conditions: z.array(ref('conditions')).max(20).default([]),
    companies: z.array(ref('companies')).default([]),
    segments: z.array(ref('segments')).default([]),
    glossary: z.array(ref('glossary')).default([]),
    /** src/data/trials/<file>.json（由程式產生） */
    trialSnapshot: z.string().optional(),
    ...meta,
    sources: z.array(Source).min(4),
  });

  const glossary = z.strictObject({
    term: z.string(),
    zh: z.string(),
    en: z.string(),
    aliases: z.array(z.string()).default([]),
    category: z.enum(GLOSSARY_CATEGORIES),
    level: Level,
    short: z.string().min(12).max(90),
    definition: z.string().min(40).max(500),
    example: z.string().optional(),
    related: z.array(ref('glossary')).default([]),
    learnMore: z.array(ref('learn')).default([]),
    segments: z.array(ref('segments')).default([]),
    editorial: Editorial,
  });

  /** 制度比較：一個主題一個檔案，五個地區並列 */
  const policy = z.strictObject({
    title: z.string(),
    question: z.string().min(6).max(60),
    order: z.number().int(),
    intro: z.string().min(40).max(400),
    regions: z
      .array(
        z.strictObject({
          market: z.enum(MARKETS),
          headline: z.string().min(4).max(60),
          detail: z.string().min(30).max(420),
          status: z.enum(['in-force', 'finalised', 'proposed', 'litigation']).default('in-force'),
          effective: PartialDate.optional(),
          affects: z.string().optional(),
          src: z.array(z.string()).min(1),
        }),
      )
      .min(3),
    ...meta,
    sources: z.array(Source).min(3),
  });

  return { learn, segment, company, drug, disease, glossary, policy, ...makeV3Schemas(ref) };
}
export type Schemas = ReturnType<typeof makeSchemas>;
