// 疾病總目錄 → public/data/disease-catalog.json 與 src/data/disease-catalog-meta.json
//   NODE_USE_ENV_PROXY=1 npx tsx scripts/harvest/disease-catalog.ts [--fetch]
// Mondo 疾病本體（CC BY 4.0，經 EBI OLS4 API）＋維基資料的中文名（CC0）＋本站疾病頁。--fetch 重新下載（約 10 分鐘），否則用 research/evidence/catalog/ 的快取。
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import * as OpenCC from 'opencc-js';
import { listContentFiles, readEntry } from '../lib/registry';
import { save } from './lib';

const D = 'research/evidence/catalog/', UA = { 'User-Agent': 'healthcare-chain-research/1.0 (educational website)' };
mkdirSync(D, { recursive: true });
interface Term { id: string; l: string; s: string[]; o: boolean; x: string[] }
const OLS = 'https://www.ebi.ac.uk/ols4/api/ontologies/mondo';
const iri = (id: string) => encodeURIComponent(encodeURIComponent(`http://purl.obolibrary.org/obo/${id.replace(':', '_')}`));
async function pages(path: string): Promise<Term[]> {
  const get = async (p: number) => { for (let k = 0; ; k++) try { const r = await fetch(`${OLS}/${path}${path.includes('?') ? '&' : '?'}size=500&page=${p}`, { headers: UA }); if (!r.ok) throw new Error(String(r.status)); return (await r.json()) as any; } catch (e) { if (k > 3) throw e; await new Promise((r) => setTimeout(r, 2000 * (k + 1))); } };
  const slim = (d: any): Term[] => (d._embedded?.terms ?? []).filter((t: any) => t.obo_id?.startsWith('MONDO:')).map((t: any) => ({ id: t.obo_id, l: t.label, s: t.synonyms ?? [], o: !!t.is_obsolete, x: (t.obo_xref ?? []).map((x: any) => `${x.database}:${x.id}`) }));
  const a = await get(0), n = a.page.totalPages as number, out = slim(a); let next = 1;
  await Promise.all(Array.from({ length: 5 }, async () => { while (next < n) out.push(...slim(await get(next++))); }));
  return out;
}
const cached = async <T>(f: string, make: () => Promise<T>): Promise<T> => { if (existsSync(D + f) && !process.argv.includes('--fetch')) return JSON.parse(readFileSync(D + f, 'utf8')); const v = await make(); writeFileSync(D + f, JSON.stringify(v)); return v; };
/** Wikidata labels for every item with the given identifier */
const labels = (prop: string) => cached(`wd-${prop}.json`, async () => {
  const q = `SELECT ?x ?l (LANG(?l) AS ?g) WHERE { ?i wdt:${prop} ?x . ?i rdfs:label ?l . FILTER(LANG(?l) IN ("zh-tw","zh-hant","zh-hk","zh","zh-hans","zh-cn")) }`;
  const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { ...UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query: q }) });
  const o: Record<string, Record<string, string>> = {}; for (const b of ((await r.json()) as any).results.bindings) (o[b.x.value] ??= {})[b.g.value] = b.l.value; return o;
});
const all = await cached('mondo.json', () => pages('terms'));
const animal = new Set((await cached('mondo-animal.json', () => pages(`terms/${iri('MONDO:0005583')}/hierarchicalDescendants`))).map((t) => t.id));
const [byMondo, byOrpha] = [await labels('P5270'), await labels('P1550')];
const toTW = OpenCC.Converter({ from: 'cn', to: 'twp' });
const zhOf = (o?: Record<string, string>) => { if (!o) return ''; const t = o['zh-tw'] ?? o['zh-hant']; if (t) return t; const c = o['zh-hk'] ?? o['zh'] ?? o['zh-hans'] ?? o['zh-cn']; return c ? toTW(c) : ''; };
// this site's own pages, matched by Orphanet number or English name
const own = new Map<string, { zh: string; path: string }>(), norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
for (const f of listContentFiles().filter((x) => x.includes('/conditions/'))) { const d = readEntry(f).data, id = f.split('/').pop()!.replace('.yaml', ''), v = { zh: d.nameZh as string, path: `${d.kind === 'cancer' ? 'cancers' : 'diseases'}/${id}/` }; if (d.codes?.orpha?.length === 1) own.set(`O${d.codes.orpha[0]}`, v); own.set(norm(d.nameEn), v); }
void parse;
let zh = 0, pagesN = 0;
const rows = all.filter((t) => !t.o && !animal.has(t.id) && t.l && !/^(human disease|disease|obsolete)/i.test(t.l)).map((t) => {
  const ref = (p: RegExp) => t.x.find((x) => p.test(x))?.split(':')[1], orpha = Number(ref(/^Orphanet:\d+$/i) ?? 0), icd = ref(/^ICD10(CM|WHO|EXP)?:[A-Z]\d/i) ?? 0;
  const me = own.get(`O${orpha}`) ?? own.get(norm(t.l)) ?? t.s.map((s) => own.get(norm(s))).find(Boolean);
  const name = me?.zh || zhOf(byMondo[t.id.replace(':', '_')]) || zhOf(byOrpha[String(orpha)]); if (name) zh++; if (me) pagesN++;
  const syn = [...new Set(t.s)].filter((s) => s.length < 60 && norm(s) !== norm(t.l)).slice(0, 5).join('|');
  return [t.l, name || 0, Number(t.id.slice(6)), orpha, icd, syn || 0, me?.path ?? 0];
}).sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'en'));
if (rows.length < 15000) throw new Error(`only ${rows.length} diseases`);
mkdirSync('public/data', { recursive: true });
writeFileSync('public/data/disease-catalog.json', JSON.stringify(rows));
const { gzipSync } = await import('node:zlib');
save('src/data/disease-catalog-meta.json', { total: rows.length, zh, pages: pagesN, version: statSync(D + 'mondo.json').mtime.toISOString().slice(0, 10), kb: Math.round(gzipSync(readFileSync('public/data/disease-catalog.json')).length / 1024) });
console.log(rows.length, 'diseases,', zh, 'with a Chinese name,', pagesN, 'with a page');
