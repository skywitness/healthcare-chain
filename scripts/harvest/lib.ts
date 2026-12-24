// Shared fetch helper for the harvesters: Node's fetch with retries on 429/5xx, no spoofed user agent.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const today = () => new Date().toISOString().slice(0, 10);
export async function getJson<T>(url: string, tries = 4): Promise<T> {
  for (let i = 1; ; i++) {
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(60_000) });
    if (res.ok) return (await res.json()) as T;
    if (i >= tries || !(res.status === 429 || res.status >= 500)) throw new Error(`HTTP ${res.status} ${url}`);
    await new Promise((r) => setTimeout(r, 1500 * 2 ** (i - 1)));
  }
}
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
