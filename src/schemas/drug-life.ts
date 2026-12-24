// src/data/drug-life.yaml — the stations of 「新藥的一生」 on the home page.
import { z } from 'astro/zod';
import { SEGMENT_IDS, Slug, Source, IsoDate } from './common';

const Cited = z.strictObject({ text: z.string().min(2), src: z.string().optional() });
export const DrugLifeFile = z
  .strictObject({
    asOf: IsoDate,
    stations: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().max(8),
          question: z.string().max(20),
          what: z.string().min(40).max(260),
          time: Cited,
          cost: Cited,
          odds: Cited,
          /** 每 100 個進入一期的候選藥，走到這一站還剩幾個（一期以前與上市後不填） */
          remaining: z.number().positive().max(100).optional(),
          who: z.array(z.enum(SEGMENT_IDS)).min(1),
          icon: z.enum(['target', 'mouse', 'people', 'dose', 'crowd', 'stamp', 'pharmacy', 'copies']),
        }),
      )
      .length(8),
    sources: z.array(Source).min(2),
  })
  .superRefine((f, ctx) => {
    const keys = new Set(f.sources.map((s) => s.key));
    for (const s of f.stations)
      for (const k of ['time', 'cost', 'odds'] as const) {
        const src = s[k].src;
        if (src && !keys.has(src)) ctx.addIssue({ code: 'custom', path: ['stations', s.id, k], message: `unknown src ${src}` });
        if (!src && /\d/.test(s[k].text)) ctx.addIssue({ code: 'custom', path: ['stations', s.id, k], message: 'a number needs a source' });
      }
  });
export type DrugLife = z.infer<typeof DrugLifeFile>;
