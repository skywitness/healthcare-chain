// Legal and editorial wording rules (docs/CONTENT-GUIDE.md §2).
//   npx tsx scripts/check-content-rules.ts [files…]    content files (default: all)
//   npx tsx scripts/check-content-rules.ts --dist      built pages: every drug and disease page carries the notice
import { existsSync, readFileSync } from 'node:fs';
import { globSync } from 'tinyglobby';
import { collectionOf, DATA_FILES, listContentFiles, readEntry } from './lib/registry';

let errors = 0, warnings = 0;
const err = (f: string, m: string) => { errors++; console.log(`✗ ${f}: ${m}`); };
const warn = (f: string, m: string) => { warnings++; console.log(`⚠ ${f}: ${m}`); };

if (process.argv.includes('--dist')) {
  const NOTICE = '不是醫療建議，用藥請詢問醫師或藥師';
  const pages = globSync(['drugs/**/index.html', 'diseases/**/index.html', 'cancers/**/index.html', 'genes/**/index.html', '!genes/industry/index.html'], { cwd: 'dist' });
  for (const p of pages) if (!readFileSync(`dist/${p}`, 'utf8').includes(NOTICE)) err(p, 'medical notice is missing');
  console.log(`\n${pages.length} drug, cancer, disease and gene pages · ${errors} errors`);
  process.exit(errors || !pages.length ? 1 : 0);
}

// 《藥事法》§70 與本站寫作規則：不用宣傳療效的字，不寫劑量、購買或投資用語
const BANNED: [RegExp, string][] = [
  [/神藥/g, '宣傳用語'], [/特效(?!性)/g, '宣傳用語'], [/根治(?!性)/g, '宣傳用語'], [/最有效/g, '宣傳用語'], [/推薦使用/g, '宣傳用語'],
  [/(?<!不|無法|不能|並不|不會|沒有|不等於)保證(?!金|責任|書|人)/g, '宣傳用語'], [/藥到病除|立即見效|無副作用|零副作用|完全安全/g, '宣傳用語'],
  [/目標價|買進|賣出評等|加碼|逢低|看多|看空|飆股|概念股/g, '投資用語'], [/立即購買|線上購買|哪裡買|預約掛號/g, '購買或掛號'],
  [/(建議|應該|可以)(您|你)?(停藥|換藥|改用|增加劑量|減少劑量)/g, '用藥建議'],
];
/** a dose with its schedule reads as dosing advice */
const DOSE = /\d+(\.\d+)?\s?(mg|毫克|微克|µg|mcg|IU)[^。；]{0,12}(每日|每天|每週|每月|一日|一天)|(每日|每天|每週|一日|一天)[^。；]{0,12}\d+(\.\d+)?\s?(mg|毫克|微克|µg|mcg|IU)/g;

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const files = args.length ? args : [...listContentFiles(), ...DATA_FILES.filter(existsSync)];
const prose = (v: unknown, out: string[]): string[] => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => prose(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['sources', 'url', 'website', 'editorial'].includes(k)) prose(x, out);
  return out;
};
const len = (t: string) => (t.replace(/<[^>]+>/g, ' ').match(/[一-鿿]|[A-Za-z0-9]+/g) ?? []).length;
const RANGE: Partial<Record<string, [number, number]>> = { learn: [1100, 3600], segments: [900, 2800], diseases: [1500, 4200] };
for (const f of files) {
  const { data, body } = readEntry(f);
  const text = [...prose(data, []), body].join('\n');
  for (const [re, why] of BANNED) for (const m of text.matchAll(re)) err(f, `${why}：「${text.slice(Math.max(0, m.index - 8), m.index + m[0].length + 6).replace(/\n/g, ' ')}」`);
  for (const m of text.matchAll(DOSE)) err(f, `劑量用法：「${m[0]}」`);
  if (/\p{Extended_Pictographic}/u.test(text.replace(/[©®™]/g, ''))) err(f, 'emoji');
  const c = collectionOf(f);
  const r = c && RANGE[c];
  if (r) { const n = len(body); if (n < r[0] || n > r[1]) warn(f, `body length ${n} outside ${r[0]}–${r[1]}`); }
  if (c === 'learn') for (const h of ['## 一句話解釋', '## 和產業鏈的關係']) if (!body.includes(h)) err(f, `missing heading "${h}"`);
  if (c === 'segments') for (const l of [1, 2, 3]) if (!body.includes(`level={${l}}`)) err(f, `missing <LevelSection level={${l}}>`);
  const heads = [...body.matchAll(/^(#{2,6})\s/gm)].map((m) => m[1]!.length);
  heads.forEach((h, i) => { if (i && h > heads[i - 1]! + 1) warn(f, `heading level jumps to H${h}`); });
}
console.log(`\n${files.length} files · ${errors} errors · ${warnings} warnings`);
process.exit(errors ? 1 : 0);
