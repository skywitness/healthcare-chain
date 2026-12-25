// Page weight limits for the built site (gzip).  npx tsx scripts/check-budgets.ts
// The glossary holds every term (161) on one page without images, so it gets its own limit; split it before raising that again.
// cancers/basics holds eight server-rendered drawings; the cancer, disease and gene indexes list everything on one page.
// Disease topics carry an article plus drug, trial and company lists.
// HTML per page, and first-load CSS + JS (files the page links or imports directly).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { globSync } from 'tinyglobby';

const HTML_KB: [RegExp, number][] = [[/^cancers\/basics/, 170], [/^cancers\/research/, 90], [/^(cancers|diseases|genes)\/(index|treatments)/, 75], [/^glossary\/index/, 75], [/^(cancers|genes)\/./, 60], [/^(companies|taiwan|policy)\/index/, 60], [/^diseases\/./, 60], [/^index\.html$/, 75], [/./, 40]];
const ASSETS_KB = 60;
const base = (process.env['BASE_PATH'] ?? '/').replace(/\/?$/, '/');
const size = new Map<string, number>();
const kb = (file: string) => size.get(file) ?? (size.set(file, gzipSync(readFileSync(file)).length / 1024), size.get(file)!);

let bad = 0;
let worst = { page: '', html: 0, assets: 0 };
const pages = globSync('**/*.html', { cwd: 'dist', ignore: ['pagefind/**'] });
for (const page of pages) {
  const html = readFileSync(`dist/${page}`, 'utf8');
  const h = kb(`dist/${page}`);
  const limit = HTML_KB.find(([re]) => re.test(page))![1];
  const refs = new Set([...html.matchAll(/(?:href|src)="([^"]+\.(?:css|js))"/g)].map((m) => m[1]!).filter((u) => u.startsWith(base)).map((u) => join('dist', u.slice(base.length))));
  const a = [...refs].filter(existsSync).reduce((n, f) => n + kb(f), 0);
  if (h > limit) { bad++; console.log(`✗ ${page}: HTML ${h.toFixed(1)} KB > ${limit} KB`); }
  if (a > ASSETS_KB) { bad++; console.log(`✗ ${page}: CSS+JS ${a.toFixed(1)} KB > ${ASSETS_KB} KB`); }
  if (h > worst.html) worst = { page, html: h, assets: a };
}
console.log(`\n${pages.length} pages · ${bad} over budget · heaviest ${worst.page} (${worst.html.toFixed(1)} KB HTML, ${worst.assets.toFixed(1)} KB CSS+JS, gzip)`);
process.exit(bad || !pages.length ? 1 : 0);
