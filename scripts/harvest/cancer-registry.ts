// 國健署癌症登記（全國，1979 年起）→ src/data/cancer-registry.json
//   npx tsx scripts/harvest/cancer-registry.ts [本機 csv]
// 資料集：https://data.gov.tw/dataset/6399（政府資料開放授權條款第 1 版）
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const URL_ = 'https://www.hpa.gov.tw/Pages/ashx/GetFile.ashx?lang=c&type=1&sid=9e08758933474930a69e2946e17d63ea';
const local = process.argv[2];
const buf = local ? readFileSync(local) : execFileSync('curl', ['-sL', '-m', '100', '-A', 'Mozilla/5.0 (compatible; healthcare-chain-research)', URL_], { maxBuffer: 64e6 });
const rows = new TextDecoder('big5').decode(buf).split(/\r?\n/).slice(1).map((l) => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => (m[2] ?? m[1] ?? '').trim()));
const num = (x = '') => Number(x.replace(/,/g, ''));
type Row = { rate: number; n: number; median: number };
const out: Record<string, Record<'all' | 'm' | 'f', Record<string, Row>>> = {};
for (const [year, sex, county, site, asr, n, , median] of rows) {
  if (county !== '全國' || !site) continue;
  const s = ({ 全: 'all', 男: 'm', 女: 'f' } as const)[sex as '全']; if (!s) continue;
  ((out[site] ??= { all: {}, m: {}, f: {} })[s])[year!] = { rate: num(asr), n: num(n), median: num(median) };
}
const years = [...new Set(Object.values(out).flatMap((v) => Object.keys(v.all)))].sort();
const file = { source: { label: '衛生福利部國民健康署癌症登記資料', url: 'https://data.gov.tw/dataset/6399' }, first: Number(years[0]), last: Number(years.at(-1)), sites: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Object.fromEntries((['all', 'm', 'f'] as const).map((s) => [s, { rate: years.map((y) => v[s][y]?.rate ?? null), n: v[s][years.at(-1)!]?.n ?? 0, median: v[s][years.at(-1)!]?.median ?? null }]))])) };
if (Object.keys(file.sites).length < 30 || file.last < 2023) throw new Error('unexpected registry file');
writeFileSync('src/data/cancer-registry.json', JSON.stringify(file) + '\n');
console.log(Object.keys(file.sites).length, 'sites', file.first, '–', file.last);
