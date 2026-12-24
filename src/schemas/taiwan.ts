// src/data/taiwan.yaml (hand-written, sourced) and src/data/tw-revenue.json (scripts/harvest/tw-revenue.ts).
import { z } from 'astro/zod';
import { Fact, IsoDate, Source } from './common';

export const TaiwanFile = z.strictObject({
  asOf: IsoDate,
  intro: z.string().min(60),
  facts: z.array(Fact).min(2),
  strengths: z.array(z.strictObject({ title: z.string(), text: z.string().min(40), src: z.array(z.string()).min(1) })).min(3),
  laws: z.array(z.strictObject({ name: z.string(), date: z.string(), what: z.string().min(40), src: z.array(z.string()).min(1) })).min(2),
  sources: z.array(Source).min(3),
});
export const TwRevenueFile = z.strictObject({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  fetched: IsoDate,
  sources: z.array(z.string()),
  /** 生技醫療業全體家數 */
  listed: z.number().int(),
  otc: z.number().int(),
  /** 營收單位：百萬元新台幣 */
  rows: z.array(z.strictObject({ code: z.string(), name: z.string(), market: z.enum(['TWSE', 'TPEx']), revenue: z.number(), yoy: z.number().nullable() })),
});
export type TwRevenue = z.infer<typeof TwRevenueFile>;
