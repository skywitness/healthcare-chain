// Data behind /updates/, /rss.xml and the home page's 「最近更新」: the site's own change log
// (src/data/updates.yaml) and recent industry events, collected from every company page's 大事記.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { isSegmentId, safeCollection, type SegmentId } from './collections';
import { UpdatesFile, type SiteUpdateT } from '../schemas/updates';

export const UPDATE_KIND_LABELS: Record<SiteUpdateT['kind'], string> = { data: '資料更新', feature: '新功能' };
export const MAJOR_KINDS: ReadonlySet<string> = new Set(['approval', 'trial', 'deal', 'acquisition', 'policy', 'product', 'funding']);
export const RSS_PATH = '/rss.xml';

let updates: SiteUpdateT[] | undefined;
/** Newest first. Throws on an invalid file, so a mistake stops the build. */
export function getSiteUpdates(): SiteUpdateT[] {
  if (!updates || import.meta.env.DEV)
    updates = UpdatesFile.parse(parse(readFileSync(join(process.cwd(), 'src/data/updates.yaml'), 'utf8'))).updates;
  return updates;
}
/** The day of the latest site update. */
export const latestUpdateDate = (): string => getSiteUpdates()[0]!.date;

export interface IndustryEvent {
  company: string;
  nameZh: string;
  segment: SegmentId | undefined;
  date: string; // YYYY-MM-DD
  title: string;
  detail?: string | undefined;
  kind: string;
  source: { title: string; url: string; publisher: string };
}

/** `days` before an ISO date. */
export function isoDaysBefore(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
}

let events: Promise<IndustryEvent[]> | undefined;
/**
 * Every dated and sourced company event, newest first. Only full dates count, and only events that had
 * already happened when the page was last checked.
 */
export function getIndustryEvents(): Promise<IndustryEvent[]> {
  if (!events || import.meta.env.DEV)
    events = safeCollection('companies').then((entries) => {
      const out: IndustryEvent[] = [];
      for (const { id, data: d } of entries) {
        const segment = d.primarySegment.id;
        for (const t of d.timeline) {
          const source = d.sources.find((x) => x.key === [t.src].flat()[0]);
          if (!source || t.date.length !== 10 || t.date > d.lastVerified) continue;
          out.push({
            company: id,
            nameZh: d.nameZh,
            segment: isSegmentId(segment) ? segment : undefined,
            date: t.date,
            title: t.title,
            detail: t.detail,
            kind: t.kind,
            source: { title: source.title, url: source.url, publisher: source.publisher },
          });
        }
      }
      return out.sort((a, b) => b.date.localeCompare(a.date) || a.company.localeCompare(b.company));
    });
  return events;
}

/**
 * Events of the last `days` days, counted back from the newest event (not from the build date).
 * `kinds` keeps only those kinds of events (MAJOR_KINDS leaves out results announcements and company milestones).
 * With a `limit`, whole days are kept: a day that does not fit completely is left out.
 */
export async function getRecentEvents(days: number, limit = Infinity, kinds?: ReadonlySet<string>): Promise<IndustryEvent[]> {
  const all = (await getIndustryEvents()).filter((e) => !kinds || kinds.has(e.kind));
  const newest = all[0]?.date;
  if (!newest) return [];
  const from = isoDaysBefore(newest, days);
  const recent = all.filter((e) => e.date >= from);
  if (recent.length <= limit) return recent;
  const cut = recent[limit]!.date;
  return recent.slice(0, limit).filter((e) => e.date > cut);
}
