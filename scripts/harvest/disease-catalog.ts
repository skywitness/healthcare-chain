// 疾病總目錄 → public/data/disease-catalog.json 與 src/data/disease-catalog-meta.json
//   NODE_USE_ENV_PROXY=1 npx tsx scripts/harvest/disease-catalog.ts [--fetch]
// Mondo 疾病本體（CC BY 4.0，經維護單位 Monarch Initiative 公布的資料表）＋維基資料的中文名（CC0）＋本站疾病頁。--fetch 重新下載（約 2 分鐘），否則用 research/evidence/catalog/ 的快取。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as OpenCC from 'opencc-js';
import { listContentFiles, readEntry } from '../lib/registry';
import { save } from './lib';

const D = 'research/evidence/catalog/', UA = { 'User-Agent': 'healthcare-chain-research/1.0 (educational website)' };
mkdirSync(D, { recursive: true });
interface Term { id: string; l: string; s: string[]; x: string[] }
// the Monarch Initiative (maintainers of Mondo) publishes it as tables with every release of its knowledge graph
const KG = 'https://data.monarchinitiative.org/monarch-kg/latest/';
/** keep the lines of a large remote table that match, without storing the whole file */
async function lines(file: string, keep: (l: string) => boolean): Promise<string[]> {
  const r = await fetch(`${KG}transform_output/${file}`, { headers: UA }); if (!r.ok || !r.body) throw new Error(`${file}: HTTP ${r.status}`);
  const out: string[] = []; let rest = ''; const dec = new TextDecoder();
  for await (const c of r.body as any) { const p = (rest + dec.decode(c, { stream: true })).split('\n'); rest = p.pop()!; for (const l of p) if (!out.length || keep(l)) out.push(l); }
  if (rest && keep(rest)) out.push(rest); return out;
}
const cached = async <T>(f: string, make: () => Promise<T>): Promise<T> => { if (existsSync(D + f) && !process.argv.includes('--fetch')) return JSON.parse(readFileSync(D + f, 'utf8')); const v = await make(); writeFileSync(D + f, JSON.stringify(v)); return v; };
/** Wikidata labels for every item with the given identifier */
const labels = (prop: string) => cached(`wd-${prop}.json`, async () => {
  const q = `SELECT ?x ?l (LANG(?l) AS ?g) WHERE { ?i wdt:${prop} ?x . ?i rdfs:label ?l . FILTER(LANG(?l) IN ("zh-tw","zh-hant","zh-hk","zh","zh-hans","zh-cn")) }`;
  const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { ...UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query: q }) });
  const o: Record<string, Record<string, string>> = {}; for (const b of ((await r.json()) as any).results.bindings) (o[b.x.value] ??= {})[b.g.value] = b.l.value; return o;
});
const table = (ls: string[]) => { const h = ls[0]!.split('\t'); return ls.slice(1).map((l) => { const c = l.split('\t'); return Object.fromEntries(h.map((k, i) => [k, c[i] ?? ''])) as Record<string, string>; }); };
const list = (v = '') => (v ? v.split('|').map((x) => x.trim()).filter(Boolean) : []);
const { version, terms: all, animals } = await cached('mondo.json', async () => {
  const meta = await (await fetch(`${KG}metadata.yaml`, { headers: UA })).text();
  const [n, e] = await Promise.all([lines('phenio_nodes.tsv', (l) => l.startsWith('MONDO:')), lines('phenio_edges.tsv', (l) => l.includes('subclass_of') && /MONDO:\d+\tbiolink:subclass_of\tMONDO:/.test(l))]);
  const terms: Term[] = table(n).filter((t) => t['name'] && !/^true$/i.test(t['deprecated'] ?? '')).map((t) => ({ id: t['id']!, l: t['name']!, s: list(t['exact_synonym'] || t['synonym']), x: list(t['xref']) }));
  const kids = new Map<string, string[]>(); for (const x of table(e)) (kids.get(x['object']!) ?? kids.set(x['object']!, []).get(x['object']!)!).push(x['subject']!);
  const animals = new Set<string>(), todo = ['MONDO:0005583']; while (todo.length) { const i = todo.pop()!; if (animals.has(i)) continue; animals.add(i); todo.push(...(kids.get(i) ?? [])); }
  return { version: /^version: '?([\d-]+)/m.exec(meta)?.[1] ?? '', terms, animals: [...animals] };
});
const animal = new Set(animals);
const [byMondo, byOrpha] = [await labels('P5270'), await labels('P1550')];
const toTW = OpenCC.Converter({ from: 'cn', to: 'twp' });
const zhOf = (o?: Record<string, string>) => { if (!o) return ''; const t = o['zh-tw'] ?? o['zh-hant']; if (t) return t; const c = o['zh-hk'] ?? o['zh'] ?? o['zh-hans'] ?? o['zh-cn']; return c ? toTW(c) : ''; };
// this site's own pages, matched by Orphanet number or English name
const own = new Map<string, { zh: string; path: string }>(), norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
for (const f of listContentFiles().filter((x) => x.includes('/conditions/'))) { const d = readEntry(f).data, id = f.split('/').pop()!.replace('.yaml', ''), v = { zh: d.nameZh as string, path: `${d.kind === 'cancer' ? 'cancers' : 'diseases'}/${id}/` }; if (d.codes?.orpha?.length === 1) own.set(`O${d.codes.orpha[0]}`, v); own.set(norm(d.nameEn), v); }
let zh = 0, pagesN = 0;
const rows = all.filter((t) => !animal.has(t.id) && t.l && !/^(human disease|disease|obsolete)/i.test(t.l)).map((t) => {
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
save('src/data/disease-catalog-meta.json', { total: rows.length, zh, pages: pagesN, version, kb: Math.round(gzipSync(readFileSync('public/data/disease-catalog.json')).length / 1024) });
console.log(rows.length, 'diseases,', zh, 'with a Chinese name,', pagesN, 'with a page');
