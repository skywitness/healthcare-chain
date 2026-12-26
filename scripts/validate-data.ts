// Content validator.
//   npx tsx scripts/validate-data.ts                 every content file; references checked against files and src/data/ids.yaml
//   npx tsx scripts/validate-data.ts --partial       same, but ids that are registered and not yet published only warn
//   npx tsx scripts/validate-data.ts --only a b c    only the given files (staging paths work too)
// ids.yaml is the register of every planned id, so writers can work in parallel; the full run also requires each
// registered id to exist.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import { DrugLifeFile } from '../src/schemas/drug-life';
import { makeSchemas, SEGMENT_IDS } from '../src/schemas/index';
import { plateMeta } from '../src/schemas/plate';
import { sceneMeta } from '../src/schemas/scene';
import { TaiwanFile, TwCompaniesFile, TwRevenueFile } from '../src/schemas/taiwan';
import { TrialSnapshotFile } from '../src/schemas/trials';
import { ConditionTrialsFile } from '../src/schemas/condition-trials';
import { UpdatesFile } from '../src/schemas/updates';
import { collectionOf, idOf, listContentFiles, readEntry, type Coll } from './lib/registry';

const argv = process.argv.slice(2);
const only = argv.includes('--only'), partial = argv.includes('--partial');
const files = only ? argv.filter((a) => !a.startsWith('--')).map((p) => p.replace(/\\/g, '/')) : listContentFiles();
const ids = parse(readFileSync('src/data/ids.yaml', 'utf8')) as Record<string, string[]>;
const reg = new Map<string, Set<string>>(Object.entries(ids).map(([k, v]) => [k, new Set(v)]));
reg.set('segments', new Set(SEGMENT_IDS));

let errors = 0, warnings = 0;
const err = (f: string, m: string) => { errors++; console.log(`✗ ${f}: ${m}`); };
const warn = (f: string, m: string) => { warnings++; console.log(`⚠ ${f}: ${m}`); };

const S = makeSchemas((c) => z.string().transform((id) => ({ collection: c, id })) as any);
const schema: Record<Coll, z.ZodType<any, any>> = { learn: S.learn, segments: S.segment, companies: S.company, drugs: S.drug, diseases: S.disease, glossary: S.glossary, policy: S.policy, conditions: S.condition, genes: S.gene, 'gene-topics': S.geneTopic };
const TODAY = new Date(Date.now() + 14 * 3600e3).toISOString().slice(0, 10);
const PLACEHOLDER = /(TODO|TBD|待查|待補|XXX|lorem ipsum|placeholder|example\.(com|org))/i;

function walk(v: unknown, path: string, refs: { path: string; c: string; id: string }[], srcs: { path: string; key: string }[]) {
  if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${path}[${i}]`, refs, srcs));
  if (!v || typeof v !== 'object') return;
  const o = v as Record<string, unknown>;
  if (typeof o.collection === 'string' && typeof o.id === 'string' && Object.keys(o).length === 2) return void refs.push({ path, c: o.collection, id: o.id });
  for (const [k, x] of Object.entries(o)) {
    if (k === 'src') (Array.isArray(x) ? x : [x]).forEach((key) => typeof key === 'string' && srcs.push({ path: `${path}.src`, key }));
    else walk(x, path ? `${path}.${k}` : k, refs, srcs);
  }
}
const tag = (body: string, name: string, attr: string) => [...body.matchAll(new RegExp(`<${name}\\b[^>]*?\\b${attr}=["']([^"']+)["']`, 'g'))].map((m) => m[1]!);
const TAGS: [string, string][] = [['Term', 'glossary'], ['CompanyChip', 'companies'], ['DrugChip', 'drugs'], ['DiseaseLink', 'diseases'], ['SegmentChip', 'segments'], ['LearnLink', 'learn'], ['ConditionLink', 'conditions'], ['GeneLink', 'genes'], ['TopicLink', 'gene-topics']];

for (const f of files) {
  const c = collectionOf(f);
  if (!c) { err(f, 'not inside content/<collection>/'); continue; }
  if (!existsSync(f)) { err(f, 'file does not exist'); continue; }
  let e;
  try { e = readEntry(f); } catch (x) { err(f, `parse error: ${(x as Error).message}`); continue; }
  const p = schema[c].safeParse(e.data);
  if (!p.success) { for (const i of p.error.issues) err(f, `schema: ${i.path.join('.') || '(root)'}: ${i.message}`); continue; }
  const d = p.data as any;
  if (!reg.get(c)?.has(idOf(f))) err(f, `id "${idOf(f)}" is not in src/data/ids.yaml`);
  const raw = readFileSync(f, 'utf8');
  const ph = raw.replace(/https?:\/\/\S+/g, '').match(PLACEHOLDER);
  if (ph) err(f, `placeholder text "${ph[0]}"`);
  const refs: { path: string; c: string; id: string }[] = [], srcs: { path: string; key: string }[] = [];
  const { sources: _s, ...rest } = d;
  walk(rest, '', refs, srcs);
  for (const [t, k] of TAGS) for (const id of tag(e.body, t, 'id')) refs.push({ path: `<${t}>`, c: k, id });
  for (const r of refs) if (!reg.get(r.c)?.has(r.id)) err(f, `unknown ${r.c} id "${r.id}" at ${r.path}`);
  // sources
  const keys = new Set<string>();
  for (const s of d.sources ?? []) {
    if (keys.has(s.key)) err(f, `duplicate source key "${s.key}"`);
    keys.add(s.key);
    if (s.accessed > TODAY) err(f, `source ${s.key}: accessed ${s.accessed} is in the future`);
  }
  const cited = [...srcs.map((s) => s.key), ...tag(e.body, 'Cite', 'k')];
  for (const k of cited) if (!keys.has(k)) err(f, `unknown source key "${k}"`);
  for (const k of keys) if (!cited.includes(k)) warn(f, `source "${k}" is never cited`);
  if (e.body && c !== 'glossary') {
    const listed = new Set((d.glossary ?? []).map((g: any) => g.id));
    for (const id of tag(e.body, 'Term', 'id')) if (!listed.has(id)) err(f, `<Term id="${id}"> is not in frontmatter glossary`);
    if (/^#\s/m.test(e.body)) err(f, 'body must start at ## (H1 comes from the title)');
    if (/\]\(\/(?!\/)/.test(e.body)) err(f, 'use <LearnLink>, <CompanyChip>… instead of raw internal links');
  }
  // drawings and scenes named by the page must exist (while some are still being drawn, --partial and --only just warn)
  for (const id of [...(d.plates ?? []), ...tag(e.body, 'Plate', 'id')]) if (!existsSync(`src/components/plates/art/${id}.astro`) || !existsSync(`src/components/plates/meta/${id}.json`)) (partial || only ? warn : err)(f, `drawing "${id}" does not exist yet`);
  for (const id of [...(d.scenes ?? []), ...tag(e.body, 'Scene', 'id')]) if (!existsSync(`src/three/scenes/${id}/index.ts`)) (partial || only ? warn : err)(f, `scene "${id}" does not exist yet`);
  // editorial
  const ed = d.editorial;
  if (ed.status === 'fact-checked' && (!ed.checkedBy || !ed.checkedOn)) err(f, 'fact-checked needs checkedBy and checkedOn');
  if (ed.checkedBy && ed.checkedBy === ed.author) err(f, 'checkedBy must differ from author');
  if (!only && ed.status !== 'fact-checked') err(f, `editorial.status is "${ed.status}"; publish only fact-checked content`);
  // per collection
  if (c === 'drugs') {
    const m = d.approvals.map((a: any) => a.market).join();
    if (m !== 'US,EU,JP,CN,TW') err(f, `approvals must list US, EU, JP, CN, TW in this order (got ${m})`);
    for (const a of d.approvals) if (['approved', 'conditional'].includes(a.status) && (!(a.date || a.dateNote) || !a.src)) err(f, `approval ${a.market}: needs date (or dateNote) and src`);
  }
  if (c === 'companies' && d.financials) for (const y of d.financials.years) if (y.rnd > y.revenue * 50 && y.revenue > 100) warn(f, `${y.fy}: R&D ${y.rnd} looks out of scale with revenue ${y.revenue}`);
}
if (!only) {
  for (const [c, set] of reg) {
    const have = new Set(listContentFiles().filter((f) => collectionOf(f) === c).map(idOf));
    for (const id of set) if (!have.has(id)) (partial ? warn : err)(`src/content/${c}/${id}`, 'registered in ids.yaml but missing');
  }
  const data: [string, z.ZodType<any, any>][] = [['src/data/drug-life.yaml', DrugLifeFile], ['src/data/taiwan.yaml', TaiwanFile], ['src/data/updates.yaml', UpdatesFile], ['src/data/tw-revenue.json', TwRevenueFile], ['src/data/tw-companies.json', TwCompaniesFile]];
  for (const f of readdirSync('src/data/trials')) data.push([`src/data/trials/${f}`, TrialSnapshotFile]);
  if (existsSync('src/data/condition-trials')) for (const f of readdirSync('src/data/condition-trials')) data.push([`src/data/condition-trials/${f}`, ConditionTrialsFile]);
  for (const f of readdirSync('src/components/plates/meta')) data.push([`src/components/plates/meta/${f}`, plateMeta]);
  for (const id of readdirSync('src/three/scenes')) data.push([`src/three/scenes/${id}/meta.json`, sceneMeta]);
  for (const [f, s] of data) {
    if (!existsSync(f)) { warn(f, 'missing'); continue; }
    const p = s.safeParse(parse(readFileSync(f, 'utf8')));
    if (!p.success) for (const i of p.error.issues) err(f, `schema: ${i.path.join('.')}: ${i.message}`);
  }
}
console.log(`\n${files.length} files · ${errors} errors · ${warnings} warnings`);
process.exit(errors ? 1 : 0);
