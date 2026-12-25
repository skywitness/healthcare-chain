// npm run harvest:tw — monthly refresh of the Taiwan data (.github/workflows/refresh-taiwan.yml): revenue, statements, licences.
// When a new revenue month arrives it also adds one line to the site's change log.
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import type { TwRevenue } from '../../src/schemas/taiwan';

const month = () => (JSON.parse(readFileSync('src/data/tw-revenue.json', 'utf8')) as TwRevenue).month;
const before = month();
await import('./tw-revenue');
if (process.exitCode) throw new Error('revenue harvest failed');
await import('./tw-companies');
const after = month();
const LOG = 'src/data/updates.yaml';
const log = readFileSync(LOG, 'utf8');
const id = `tw-revenue-${after}`;
if (after !== before && !log.includes(id)) {
  const [y, m] = after.split('-').map(Number);
  const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // 台灣日期
  const entry = `updates:\n  - id: ${id}\n    date: "${day}"\n    kind: data\n    title: 更新台灣上市櫃公司 ${y} 年 ${m} 月營收\n    summary: 由程式自證交所、櫃買中心與食藥署開放資料更新月營收、累計財報與有效許可證數。\n    links:\n      - { label: 台灣, path: /taiwan/ }\n`;
  const next = log.replace(/^updates:\n/m, () => entry);
  parse(next);
  writeFileSync(LOG, next);
  console.log(`✓ ${LOG}: ${id}`);
}
