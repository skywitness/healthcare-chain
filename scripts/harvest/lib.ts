// Shared fetch helper for the harvesters: Node's fetch with retries on 429/5xx, no spoofed user agent.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const today = () => new Date().toISOString().slice(0, 10);
/** Retries on network errors, 429 and 5xx; any other refusal is final. */
export async function get(url: string, tries = 4): Promise<Response> {
  for (let i = 1; ; i++) {
    let why: string;
    try {
      const res = await fetch(url, { headers: { Accept: '*/*' }, signal: AbortSignal.timeout(90_000) });
      if (res.ok) return res;
      why = `HTTP ${res.status} ${url}`;
      if (!(res.status === 429 || res.status >= 500)) throw Object.assign(new Error(why), { final: true });
    } catch (e) {
      if ((e as { final?: boolean }).final) throw e;
      why = `${(e as Error).message} ${url}`;
    }
    if (i >= tries) throw new Error(why);
    await new Promise((r) => setTimeout(r, 1500 * 2 ** (i - 1)));
  }
}
export const getJson = async <T>(url: string, tries = 4): Promise<T> => (await (await get(url, tries)).json()) as T;
export function save(path: string, data: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 1) + '\n');
  console.log(`✓ ${path}`);
}
/** 民國年月日 1141125 / 114/11/25 → 2025-11-25 */
export function rocDate(s: string): string | null {
  const m = s.replace(/\//g, '').match(/^(\d{3})(\d{2})(\d{2})$/);
  return m ? `${Number(m[1]) + 1911}-${m[2]}-${m[3]}` : null;
}
