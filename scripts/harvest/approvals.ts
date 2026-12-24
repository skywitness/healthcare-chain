// Approval records for the drug pages → research/approvals.json (evidence for writers and checkers, not shown on the site)
//   npx tsx scripts/harvest/approvals.ts            every drug in scripts/harvest/drugs.json
// openFDA (CC0): original approvals and brands. EMA medicines list: status, authorisation date, indication.
import { readFileSync } from 'node:fs';
import { getJson, save, today } from './lib';

const inns = JSON.parse(readFileSync('scripts/harvest/drugs.json', 'utf8')) as Record<string, string[]>;
type Fda = { results?: { application_number: string; sponsor_name: string; products?: { brand_name: string; dosage_form: string; route: string; marketing_status: string }[]; submissions?: { submission_type: string; submission_number: string; submission_status: string; submission_status_date: string }[] }[] };
async function fda(name: string) {
  const q = encodeURIComponent(`products.active_ingredients.name:"${name.toUpperCase()}"`);
  try {
    const r = await getJson<Fda>(`https://api.fda.gov/drug/drugsfda.json?search=${q}&limit=50`);
    return (r.results ?? []).map((a) => {
      const orig = a.submissions?.filter((s) => s.submission_type === 'ORIG' && s.submission_status === 'AP').map((s) => s.submission_status_date).sort()[0];
      return { application: a.application_number, sponsor: a.sponsor_name, approved: orig ? `${orig.slice(0, 4)}-${orig.slice(4, 6)}-${orig.slice(6)}` : null, brands: [...new Set(a.products?.map((p) => `${p.brand_name}｜${p.dosage_form}｜${p.route}｜${p.marketing_status}`))] };
    }).sort((a, b) => (a.approved ?? '9').localeCompare(b.approved ?? '9')).slice(0, 12);
  } catch (e) {
    return (e as Error).message.startsWith('HTTP 404') ? [] : { error: (e as Error).message };
  }
}
const EMA = 'https://www.ema.europa.eu/en/documents/report/medicines-output-medicines_json-report_en.json';
type Ema = { data?: Record<string, string>[] } | Record<string, string>[];
let ema: Record<string, string>[] = [];
let emaError: string | undefined;
try { const r = await getJson<Ema>(EMA); ema = Array.isArray(r) ? r : (r.data ?? []); } catch (e) { emaError = (e as Error).message; }
const out: Record<string, unknown> = {};
for (const [id, names] of Object.entries(inns)) {
  const re = new RegExp(names.join('|'), 'i');
  out[id] = { fda: await fda(names[0]!), ema: emaError ? { error: emaError } : ema.filter((m) => re.test(Object.values(m).slice(0, 12).join(' '))).slice(0, 8) };
}
save('research/approvals.json', { fetched: today(), sources: ['https://api.fda.gov/drug/drugsfda.json', EMA], drugs: out });
