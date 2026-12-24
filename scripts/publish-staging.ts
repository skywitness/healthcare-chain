// Moves checked files from research/staging/content/ into src/content/.   npx tsx scripts/publish-staging.ts [--dry] [file-or-folder…]
// Name the files or folders whose checker has reported back; a file can be marked before its checker is done.
// Only files whose editorial.status is fact-checked, by someone other than the author, are moved.
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { listContentFiles, readEntry } from './lib/registry';

const dry = process.argv.includes('--dry');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!dry && !only.length) throw new Error('name the files or folders to publish');
let moved = 0;
const waiting: string[] = [];
for (const f of listContentFiles('research/staging/content').filter((x) => !only.length || only.some((o) => x.includes(o)))) {
  const ed = readEntry(f).data?.editorial;
  if (ed?.status !== 'fact-checked' || !ed.checkedBy || ed.checkedBy === ed.author) { waiting.push(`${f} (${ed?.status})`); continue; }
  const to = f.replace('research/staging/', 'src/');
  if (!dry) { mkdirSync(dirname(to), { recursive: true }); copyFileSync(f, to); rmSync(f); }
  moved++;
}
console.log(`${dry ? 'would move' : 'moved'} ${moved} · waiting ${waiting.length}`);
for (const w of waiting) console.log(`  … ${w}`);
