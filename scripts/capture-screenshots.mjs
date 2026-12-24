// Screenshots of the built site.  node scripts/capture-screenshots.mjs [--out dir] [--scale 1] [--full] [route…]
// Serves dist/ itself. Every route is taken in light and dark, desktop (1280) and phone (390), four pages at a time.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { parseArgs } from 'node:util';

const { chromium } = createRequire(import.meta.url)('playwright');
const { values: a, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: 'string', default: 'artifacts/shots' }, scale: { type: 'string', default: '1' }, full: { type: 'boolean', default: false }, only: { type: 'string', default: '' } } });
const base = `/${(process.env.BASE_PATH ?? '/healthcare-chain/').replace(/^\/|\/$/g, '')}/`.replace('//', '/');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.xml': 'application/xml' };
const server = createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (!p.startsWith(base)) return r.writeHead(404).end();
  p = join('dist', p.slice(base.length));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }).end(readFileSync(p));
}).listen(0);
const origin = `http://127.0.0.1:${server.address().port}${base}`;
const routes = positionals.length ? positionals : ['', 'chain/', 'chain/cdmo/', 'learn/', 'learn/trial-phases/', 'diseases/obesity-diabetes/', 'drugs/', 'drugs/semaglutide/', 'companies/', 'companies/bora/', 'policy/', 'taiwan/', 'glossary/', 'methodology/'];
const views = [['desktop', 1280, 900, 'light'], ['desktop', 1280, 900, 'dark'], ['phone', 390, 844, 'light'], ['phone', 390, 844, 'dark']].filter((v) => !a.only || `${v[0]}-${v[3]}`.includes(a.only));
mkdirSync(a.out, { recursive: true });
const browser = await chromium.launch();
const jobs = routes.flatMap((r) => views.map((v) => [r, v]));
const worker = async () => {
  for (let j; (j = jobs.shift()); ) {
    const [route, [name, width, height, colorScheme]] = j;
    const page = await browser.newPage({ viewport: { width, height }, colorScheme, deviceScaleFactor: Number(a.scale), reducedMotion: 'reduce' });
    await page.goto(origin + route, { waitUntil: 'load' });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) console.log(`⚠ ${route || '/'} ${name}: ${over}px horizontal overflow`);
    await page.screenshot({ path: join(a.out, `${route.replace(/\/$/, '').replace(/\//g, '_') || 'home'}-${name}-${colorScheme}.png`), fullPage: a.full });
    await page.close();
  }
};
await Promise.all(Array.from({ length: 4 }, worker));
await browser.close();
server.close();
console.log(`${routes.length * views.length} screenshots → ${a.out}`);
