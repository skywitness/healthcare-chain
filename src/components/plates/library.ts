/**
 * Pictures from the project's library, for use inside a drawing's SVG string.
 *   mol('nucleosome', x, y, 20)            a real molecule centred on x, y at 20 drawing units per nanometre
 *   organ('lungs', x, y, 300)              an organ close-up centred on x, y, 300 units wide (light and dark files switch by theme)
 *   spot('m-torso-lungs', x, y, 300)       the glass body with an organ laid on top, 300 units wide
 * Every library picture: /lab/library/ on the dev server. Pictures load lazily with the page; keep to a handful per drawing.
 */
import type { ImageMetadata } from 'astro';
import mols from '../../assets/molecules/index.json';
import anatomy from '../../assets/anatomy/index.json';

const M = import.meta.glob<{ default: ImageMetadata }>('../../assets/molecules/*.webp', { eager: true });
const A = import.meta.glob<{ default: ImageMetadata }>('../../assets/anatomy/*.webp', { eager: true });
export type MoleculeId = keyof typeof mols;
export const MOLECULES = mols as Record<MoleculeId, { w: number; h: number; title: string; source: string }>;
type Close = { w: number; h: number; mm: number };
type Over = { over: string; x: number; y: number; w: number; h: number };
const AN = anatomy as unknown as Record<string, Close | Over>;
const f = (n: number) => +n.toFixed(2);
const img = (href: string, x: number, y: number, w: number, h: number, cls: string, attr: string) => `<image href="${href}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" class="${cls}"${attr ? ` ${attr}` : ''}/>`;

export const molUrl = (id: MoleculeId) => M[`../../assets/molecules/${id}.webp`]!.default.src;
/** `attr` goes on the element, e.g. 'data-on="2"' or 'transform="rotate(20 300 200)"' */
export function mol(id: MoleculeId, x: number, y: number, perNm: number, attr = '', cls = ''): string {
  const m = MOLECULES[id];
  if (!m) throw new Error(`no molecule "${id}"`);
  return img(molUrl(id), x - (m.w * perNm) / 2, y - (m.h * perNm) / 2, m.w * perNm, m.h * perNm, `lib-mol ${cls}`.trim(), attr);
}
const both = (id: string, x: number, y: number, w: number, h: number, attr: string, cls: string) =>
  (['light', 'dark'] as const).map((t) => img(A[`../../assets/anatomy/${id}-${t}.webp`]!.default.src, x, y, w, h, `only-${t} ${cls}`.trim(), attr)).join('');
export function organ(id: string, x: number, y: number, w: number, attr = '', cls = ''): string {
  const m = AN[id] as Close | undefined;
  if (!m || !('mm' in m)) throw new Error(`no organ picture "${id}"`);
  const h = (w * m.h) / m.w;
  return both(id, x - w / 2, y - h / 2, w, h, attr, cls);
}
export function spot(id: string, x: number, y: number, w: number, attr = ''): string {
  const o = AN[`on-${id}`] as Over | undefined;
  if (!o) throw new Error(`no body picture "${id}"`);
  const b = AN[o.over] as Close, h = (w * b.h) / b.w, L = x - w / 2, T = y - h / 2;
  return `<g${attr ? ` ${attr}` : ''}>${both(o.over, L, T, w, h, '', '')}${both(`on-${id}`, L + o.x * w, T + o.y * h, o.w * w, o.h * h, '', '')}</g>`;
}
/** small seeded random numbers: the same drawing in every build */
export const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
