// axe-core on one page per template, light and dark, desktop and phone.  node scripts/check-a11y.mjs [route…]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const base = `/${(process.env.BASE_PATH ?? '/healthcare-chain/').replace(/^\/|\/$/g, '')}/`.replace('//', '/');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const server = createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (!p.startsWith(base)) return r.writeHead(404).end();
  p = join('dist', p.slice(base.length));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }).end(readFileSync(p));
}).listen(0);
const origin = `http://127.0.0.1:${server.address().port}${base}`;
const args = process.argv.slice(2);
const routes = args.length ? args : ['', 'chain/', 'chain/cdmo/', 'learn/', 'learn/drug-types/', 'learn/trial-phases/', 'learn/glp-1-deep-dive/', 'learn/adc-deep-dive/', 'learn/biologics-manufacturing/', 'learn/screening-and-imaging/', 'learn/sequencing-precision-medicine/', 'learn/patents-and-cliff/', 'diseases/', 'diseases/obesity-diabetes/', 'diseases/cancer/', 'drugs/', 'drugs/semaglutide/', 'companies/', 'companies/bora/', 'companies/grape-king/', 'policy/', 'taiwan/', 'glossary/', 'updates/', 'about/', 'methodology/', '404.html',
  'cancers/', 'cancers/basics/', 'cancers/treatments/', 'cancers/research/', 'cancers/breast-cancer/', 'cancers/thymoma/', 'diseases/hypertension/', 'diseases/catalog/', 'genes/', 'genes/tp53/', 'genes/industry/', 'genes/topics/crispr-cas/', 'genes/topics/gene-history/'];
// sections that are not open yet (src/lib/live.ts) have no page; say so instead of testing an empty 404
const missing = routes.filter((r) => !existsSync(join('dist', r.endsWith('/') || !r ? `${r}index.html` : r)));
if (missing.length) console.log(`not built, not checked: ${missing.join(' ')}`);
const jobs = routes.filter((r) => !missing.includes(r)).flatMap((r) => [[1280, 'light'], [390, 'dark']].map((v) => [r, ...v]));
const browser = await chromium.launch();
let bad = 0;
const worker = async () => {
  for (let j; (j = jobs.shift()); ) {
    const [route, width, colorScheme] = j;
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' });
    await page.goto(origin + route, { waitUntil: 'load' });
    await page.evaluate(axe);
    const { violations } = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 1) { bad++; console.log(`✗ /${route} ${width}px ${colorScheme}: the page is ${over}px wider than the screen`); }
    for (const v of violations) {
      bad++;
      console.log(`✗ /${route} ${width}px ${colorScheme}: ${v.id} ×${v.nodes.length} — ${v.help}\n    ${v.nodes[0].target.join(' ')}\n    ${v.nodes[0].failureSummary.split('\n')[1]?.trim() ?? ''}`);
    }
    await page.close();
  }
};
await Promise.all(Array.from({ length: 4 }, worker));
await browser.close();
server.close();
console.log(`\n${routes.length - missing.length} pages × 2 views · ${bad} violations`);
process.exitCode = bad ? 1 : 0;
