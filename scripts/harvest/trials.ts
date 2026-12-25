// ClinicalTrials.gov API v2 → src/data/trials/<disease>.json
//   npx tsx scripts/harvest/trials.ts [disease…]
// strict: search the condition field only. The registry expands "Parkinson" to "PD", which also hits "PD-1" cancer trials;
// the other diseases have no such clash, and the strict search would drop relevant trials there.
// Lists active phase 3 trials, largest enrolment first. Completion dates are the sponsor's estimates.
import { TrialSnapshotFile } from '../../src/schemas/trials';
import { getJson, save, today } from './lib';

const API = 'https://clinicaltrials.gov/api/v2/studies';
const DISEASES: Record<string, { intr: string; cond: string; strict?: boolean }> = {
  'obesity-diabetes': {
    intr: 'semaglutide OR tirzepatide OR orforglipron OR retatrutide OR survodutide OR maridebart OR cagrilintide OR "GLP-1"',
    cond: 'obesity OR overweight OR "type 2 diabetes"',
  },
  cancer: {
    intr: '"antibody-drug conjugate" OR deruxtecan OR vedotin OR govitecan OR tirumotecan OR bispecific OR ivonescimab OR amivantamab OR teclistamab OR tarlatamab OR "CAR-T" OR autoleucel OR "chimeric antigen receptor"',
    cond: 'cancer OR neoplasm OR carcinoma OR lymphoma OR myeloma OR leukemia',
  },
  autoimmune: {
    intr: 'biological OR monoclonal antibody OR "JAK inhibitor" OR upadacitinib OR icotrokinra OR dupilumab OR risankizumab OR guselkumab OR efgartigimod OR obexelimab OR tulisokibart OR duvakitug OR amlitelimab',
    cond: '"rheumatoid arthritis" OR psoriasis OR "psoriatic arthritis" OR "Crohn disease" OR "ulcerative colitis" OR "lupus" OR "atopic dermatitis" OR "myasthenia gravis"',
  },
  'brain-nerve': {
    strict: true,
    intr: 'AREA[InterventionType]DRUG OR AREA[InterventionType]BIOLOGICAL OR AREA[InterventionType]GENETIC',
    cond: '"Alzheimer disease" OR "Parkinson disease" OR "amyotrophic lateral sclerosis" OR "multiple sclerosis" OR migraine',
  },
  'rare-diseases': {
    intr: 'AREA[InterventionType]GENETIC OR "gene therapy" OR antisense OR siRNA OR "gene editing"',
    cond: '"spinal muscular atrophy" OR "Duchenne" OR hemophilia OR "sickle cell" OR thalassemia OR "cystic fibrosis" OR amyloidosis OR "retinal dystrophy" OR "lysosomal storage" OR "rare diseases" OR "angioedema" OR "Huntington disease"',
  },
};
const ACTIVE = 'RECRUITING|ACTIVE_NOT_RECRUITING|NOT_YET_RECRUITING|ENROLLING_BY_INVITATION';
const STATUS: Record<string, string> = { RECRUITING: '招募中', ACTIVE_NOT_RECRUITING: '進行中，已停止招募', NOT_YET_RECRUITING: '尚未招募', ENROLLING_BY_INVITATION: '限受邀者參加' };
const SHOW = 20;

interface Study {
  protocolSection: {
    identificationModule: { nctId: string; briefTitle: string };
    statusModule: { overallStatus: string; primaryCompletionDateStruct?: { date: string } };
    sponsorCollaboratorsModule: { leadSponsor: { name: string } };
    designModule?: { phases?: string[]; enrollmentInfo?: { count?: number } };
    contactsLocationsModule?: { locations?: { country?: string }[] };
  };
}
const { dataTimestamp } = await getJson<{ dataTimestamp: string }>('https://clinicaltrials.gov/api/v2/version');
async function run(id: string) {
  const q = DISEASES[id]!;
  const base = new URLSearchParams({ 'query.intr': q.intr, 'query.cond': q.strict ? `AREA[Condition](${q.cond})` : q.cond, 'filter.overallStatus': ACTIVE, 'filter.advanced': 'AREA[Phase]PHASE3', pageSize: '200', countTotal: 'true' });
  base.set('fields', 'NCTId,BriefTitle,OverallStatus,PrimaryCompletionDate,LeadSponsorName,Phase,EnrollmentCount,LocationCountry');
  const all: Study[] = [];
  let total = 0, token: string | undefined;
  do {
    if (token) base.set('pageToken', token);
    const r = await getJson<{ studies: Study[]; totalCount?: number; nextPageToken?: string }>(`${API}?${base}`);
    total = r.totalCount ?? total;
    all.push(...r.studies);
    token = r.nextPageToken;
  } while (token);
  const rows = all.map(({ protocolSection: p }) => ({
    nct: p.identificationModule.nctId,
    title: p.identificationModule.briefTitle,
    phase: (p.designModule?.phases ?? []).map((x) => x.replace('PHASE', '')).join('/'),
    status: STATUS[p.statusModule.overallStatus] ?? p.statusModule.overallStatus,
    sponsor: p.sponsorCollaboratorsModule.leadSponsor.name,
    enrollment: p.designModule?.enrollmentInfo?.count ?? null,
    primaryCompletion: p.statusModule.primaryCompletionDateStruct?.date ?? null,
    taiwan: (p.contactsLocationsModule?.locations ?? []).some((l) => l.country === 'Taiwan'),
  }));
  if (total && total !== rows.length) throw new Error(`${id}: API says ${total} studies, got ${rows.length}`);
  rows.sort((a, b) => (b.enrollment ?? 0) - (a.enrollment ?? 0));
  save(`src/data/trials/${id}.json`, TrialSnapshotFile.parse({ disease: id, query: `${q.cond} | ${q.intr} | phase 3, active`, fetched: today(), dataTimestamp, source: API, total: rows.length, totalTaiwan: rows.filter((r) => r.taiwan).length, trials: rows.slice(0, SHOW) }));
}
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(DISEASES);
await Promise.all(ids.map(run));
