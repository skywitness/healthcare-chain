// 證交所、櫃買中心與食藥署開放資料 → src/data/tw-companies.json：生技醫療業 160 家的基本資料、累計財報與有效許可證數
//   npx tsx scripts/harvest/tw-companies.ts
// 許可證以「申請商統一編號」對應，只算公司本身，不含子公司。
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TwCompaniesFile, type TwRevenue } from '../../src/schemas/taiwan';
import { get, getJson, rocDate, save, today } from './lib';

type Row = Record<string, string>;
const TWSE = 'https://openapi.twse.com.tw/v1/opendata/', TPEX = 'https://www.tpex.org.tw/openapi/v1/', TFDA = 'https://data.fda.gov.tw/data/opendata/export/';
const SRC = { basicL: `${TWSE}t187ap03_L`, basicO: `${TPEX}mopsfin_t187ap03_O`, incomeL: `${TWSE}t187ap06_L_ci`, incomeO: `${TPEX}mopsfin_t187ap06_O_ci`, drugs: `${TFDA}36/csv`, devices: `${TFDA}68/csv` };

/** minimal CSV reader: quoted fields, doubled quotes, line breaks inside quotes */
function* csv(text: string): Generator<string[]> {
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); yield row; row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); yield row; }
}
/** 有效許可證字號數，以申請商統一編號分組 */
async function licences(url: string): Promise<Map<string, Set<string>>> {
  const res = await get(url);
  const dir = mkdtempSync(join(tmpdir(), 'tfda-'));
  try {
    writeFileSync(join(dir, 'a.zip'), Buffer.from(await res.arrayBuffer()));
    execFileSync('unzip', ['-oq', 'a.zip', '-d', 'x'], { cwd: dir });
    const out = new Map<string, Set<string>>();
    let head: string[] | undefined;
    for (const r of csv(readFileSync(join(dir, 'x', readdirSync(join(dir, 'x'))[0]!), 'utf8').replace(/^﻿/, ''))) {
      if (!head) { head = r; continue; }
      if (r[head.indexOf('註銷狀態')]) continue;
      const id = r[head.indexOf('申請商統一編號')]?.trim();
      if (id) (out.get(id) ?? out.set(id, new Set()).get(id)!).add(r[0]!);
    }
    if (out.size < 100) throw new Error(`${url}: only ${out.size} applicants, format may have changed`);
    return out;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const CITY: [RegExp, string][] = [
  [/[台臺]北[市巿]|Taipei City(?<!New Taipei City)/i, '臺北市'], [/新北[市巿]|New Taipei/i, '新北市'], [/桃園|Taoyuan/i, '桃園市'], [/新竹縣|Hsinchu County|Zhubei|Jhubei|Hukou/i, '新竹縣'], [/新竹|Hsinchu/i, '新竹市'],
  [/苗栗|Miaoli/i, '苗栗縣'], [/台中|臺中|Taichung/i, '臺中市'], [/彰化|Changhua/i, '彰化縣'], [/南投|Nantou/i, '南投縣'], [/雲林|Yunlin/i, '雲林縣'], [/嘉義|Chiayi/i, '嘉義縣市'], [/台南|臺南|Tainan/i, '臺南市'],
  [/高雄|Kaohsiung/i, '高雄市'], [/屏東|Pingtung/i, '屏東縣'], [/宜蘭|Yilan|I-?lan/i, '宜蘭縣'], [/花蓮|Hualien/i, '花蓮縣'], [/基隆|Keelung/i, '基隆市'], [/[台臺]東|Taitung/i, '臺東縣'],
  [/澎湖|Penghu/i, '澎湖縣'], [/金門|Kinmen/i, '金門縣'], [/連江|馬祖|Lienchiang|Matsu/i, '連江縣'], [/Taipei/i, '臺北市'],
];
const iso = (s: string) => (/^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}` : rocDate(s));
const num = (s: string | undefined) => (s === undefined || s === '' ? null : Number(s));

const [bl, bo, il, io, drugs, devices] = await Promise.all([getJson<Row[]>(SRC.basicL), getJson<Row[]>(SRC.basicO), getJson<Row[]>(SRC.incomeL), getJson<Row[]>(SRC.incomeO), licences(SRC.drugs), licences(SRC.devices)]);
const basic = new Map<string, { name: string; en: string; addr: string; taxId: string; founded: string; listed: string; web: string }>();
for (const r of bl) basic.set(r['公司代號']!, { name: r['公司名稱']!, en: r['英文簡稱']!, addr: r['住址']!, taxId: r['營利事業統一編號']!, founded: r['成立日期']!, listed: r['上市日期']!, web: r['網址']! });
for (const r of bo) basic.set(r['SecuritiesCompanyCode']!, { name: r['CompanyName']!, en: r['Symbol']!, addr: r['Address']!, taxId: r['UnifiedBusinessNo.']!, founded: r['DateOfIncorporation']!, listed: r['DateOfListing']!, web: r['WebAddress']! });
const income = new Map<string, Row>();
for (const r of [...il, ...io]) income.set((r['公司代號'] ?? r['SecuritiesCompanyCode'])!, r);
const rev = JSON.parse(readFileSync('src/data/tw-revenue.json', 'utf8')) as TwRevenue;
const rows = rev.rows.map((r) => {
  const b = basic.get(r.code), i = income.get(r.code);
  if (!b) throw new Error(`${r.code} ${r.name}: no basic data`);
  const revenue = num(i?.['營業收入']), gross = num(i?.['營業毛利（毛損）']);
  const year = Number(i?.['年度'] ?? i?.['Year']) + 1911, season = Number(i?.['季別'] ?? i?.['Season']);
  return {
    code: r.code, name: b.name.trim(), short: r.name, market: r.market, city: CITY.find(([re]) => re.test(b.addr))?.[1] ?? null,
    founded: iso(b.founded), listed: iso(b.listed), web: b.web.replace(/^http：\/\//, 'http://').replace(/[\s　]/g, ''),
    income: i && revenue !== null ? { year, season, revenue: Math.round(revenue) / 1000, grossMargin: gross !== null && revenue > 0 ? Math.round((gross / revenue) * 1000) / 10 : null } : null,
    drugLicences: drugs.get(b.taxId)?.size ?? 0, deviceLicences: devices.get(b.taxId)?.size ?? 0,
  };
}).sort((a, b) => a.code.localeCompare(b.code));
save('src/data/tw-companies.json', TwCompaniesFile.parse({ fetched: today(), sources: Object.values(SRC), rows }));
