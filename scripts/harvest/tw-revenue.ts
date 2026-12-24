// 證交所與櫃買中心 OpenAPI → src/data/tw-revenue.json：生技醫療業月營收
//   npx tsx scripts/harvest/tw-revenue.ts
import { TwRevenueFile } from '../../src/schemas/taiwan';
import { getJson, save, today } from './lib';

const SRC = {
  TWSE: 'https://openapi.twse.com.tw/v1/opendata/t187ap05_L',
  TPEx: 'https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap05_O',
} as const;
type Row = Record<string, string>;
const pick = (r: Row, ...names: string[]) => {
  for (const [k, v] of Object.entries(r)) if (names.some((n) => k.replace(/\s/g, '').includes(n))) return String(v).trim();
  return '';
};
const rows: { code: string; name: string; market: 'TWSE' | 'TPEx'; revenue: number; yoy: number | null; month: string }[] = [];
const used: string[] = [];
for (const [market, url] of Object.entries(SRC) as ['TWSE' | 'TPEx', string][]) {
  let list: Row[];
  try { list = await getJson<Row[]>(url); } catch (e) { console.error(`✗ ${market}: ${(e as Error).message}`); process.exitCode = 1; continue; }
  used.push(url);
  for (const r of list) {
    if (!pick(r, '產業別').includes('生技醫療')) continue;
    const yoy = pick(r, '去年同月增減(%)', '去年同月增減');
    // 原始單位為千元
    rows.push({ code: pick(r, '公司代號'), name: pick(r, '公司名稱'), market, revenue: Math.round(Number(pick(r, '當月營收').replace(/,/g, ''))) / 1000, yoy: yoy === '' || Number.isNaN(Number(yoy)) ? null : Math.round(Number(yoy) * 100) / 100, month: pick(r, '資料年月') });
  }
}
if (used.length < 2) throw new Error('兩個市場都要抓到才寫檔，避免把一半的公司當成全部');
const m = rows[0]!.month;
if (rows.some((r) => r.month !== m)) throw new Error('資料年月不一致');
save('src/data/tw-revenue.json', TwRevenueFile.parse({
  month: `${Number(m.slice(0, -2)) + 1911}-${m.slice(-2)}`, fetched: today(), sources: used,
  listed: rows.filter((r) => r.market === 'TWSE').length, otc: rows.filter((r) => r.market === 'TPEx').length,
  rows: rows.map(({ month: _, ...r }) => r).sort((a, b) => b.revenue - a.revenue),
}));
