// ClinicalTrials.gov → src/data/condition-trials/<id>.json, for every condition with a `trials` query.
//   NODE_USE_ENV_PROXY=1 npx tsx scripts/harvest/condition-trials.ts [--staging] [id…]
// Active interventional studies only. One request per 1,000 studies; about one request a second.
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { ConditionTrialsFile } from '../../src/schemas/condition-trials';
import { getJson, save, today } from './lib';

const argv = process.argv.slice(2), dir = argv.includes('--staging') ? 'research/staging/content/conditions' : 'src/content/conditions';
const want = argv.filter((a) => !a.startsWith('--'));
const files = readdirSync(dir).filter((f) => f.endsWith('.yaml') && (!want.length || want.includes(f.slice(0, -5))));
interface Study { protocolSection: { identificationModule: { nctId: string; briefTitle: string }; statusModule: { primaryCompletionDateStruct?: { date: string } }; sponsorCollaboratorsModule: { leadSponsor: { name: string } }; designModule?: { phases?: string[]; enrollmentInfo?: { count?: number } }; contactsLocationsModule?: { locations?: { country?: string }[] } } }
const ACTIVE = 'RECRUITING|ACTIVE_NOT_RECRUITING|NOT_YET_RECRUITING|ENROLLING_BY_INVITATION';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
for (const f of files) {
  const id = f.slice(0, -5), t = parse(readFileSync(`${dir}/${f}`, 'utf8')).trials as { cond: string; term?: string } | undefined;
  if (!t) { console.log(`- ${id}: no query`); continue; }
  const q = new URLSearchParams({ 'query.cond': t.cond, 'filter.overallStatus': ACTIVE, 'filter.advanced': 'AREA[StudyType]INTERVENTIONAL', pageSize: '1000', countTotal: 'true', fields: 'NCTId,BriefTitle,PrimaryCompletionDate,LeadSponsorName,Phase,EnrollmentCount,LocationCountry' });
  if (t.term) q.set('query.term', t.term);
  try {
    const all: Study[] = []; let token: string | undefined, total = 0;
    do { if (token) q.set('pageToken', token); const r = await getJson<{ studies: Study[]; totalCount?: number; nextPageToken?: string }>(`https://clinicaltrials.gov/api/v2/studies?${q}`); total = r.totalCount ?? total; all.push(...r.studies); token = r.nextPageToken; await wait(900); } while (token);
    if (total !== all.length) throw new Error(`API says ${total}, got ${all.length}`);
    const tw = (s: Study) => (s.protocolSection.contactsLocationsModule?.locations ?? []).some((l) => l.country === 'Taiwan'), p3 = all.filter((s) => s.protocolSection.designModule?.phases?.includes('PHASE3'));
    const top = [...p3].sort((a, b) => (b.protocolSection.designModule?.enrollmentInfo?.count ?? 0) - (a.protocolSection.designModule?.enrollmentInfo?.count ?? 0)).slice(0, 8).map((s) => { const p = s.protocolSection; return { nct: p.identificationModule.nctId, title: p.identificationModule.briefTitle, sponsor: p.sponsorCollaboratorsModule.leadSponsor.name, enrollment: p.designModule?.enrollmentInfo?.count ?? null, done: p.statusModule.primaryCompletionDateStruct?.date ?? null, taiwan: tw(s) }; });
    save(`src/data/condition-trials/${id}.json`, ConditionTrialsFile.parse({ query: [t.cond, t.term].filter(Boolean).join(' ＋ '), fetched: today(), source: 'https://clinicaltrials.gov/api/v2/studies', total: all.length, phase3: p3.length, taiwan: all.filter(tw).length, top }));
  } catch (e) { bad++; console.log(`✗ ${id}: ${(e as Error).message.slice(0, 200)}`); }
}
if (bad) process.exitCode = 1;
