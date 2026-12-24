// src/components/plates/meta/<id>.json: texts of a 2D plate (title, full text description, guided steps, hotspots).
import { z } from 'astro/zod';
import { PLATE_IDS, Slug } from './common';

export const plateMeta = z.strictObject({
  id: z.enum(PLATE_IDS),
  title: z.string(),
  /** 完整文字替代說明，供螢幕閱讀器使用 */
  description: z.string().min(80),
  steps: z.array(z.strictObject({ id: Slug, title: z.string(), caption: z.string() })).default([]),
  hotspots: z.array(z.strictObject({ id: Slug, label: z.string(), detail: z.string().optional(), href: z.string().optional() })).default([]),
  /** 圖中的數字來源；沒有數字的概念圖可省略 */
  sources: z.array(z.strictObject({ label: z.string(), url: z.url() })).default([]),
});
export type PlateMeta = z.infer<typeof plateMeta>;
