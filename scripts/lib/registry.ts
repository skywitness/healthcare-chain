// Shared loaders for content files (used by the check scripts).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { parse } from 'yaml';

export const COLLECTIONS = ['learn', 'segments', 'companies', 'drugs', 'diseases', 'glossary', 'policy', 'conditions', 'genes', 'gene-topics'] as const;
export type Coll = (typeof COLLECTIONS)[number];

export function readEntry(path: string): { data: any; body: string } {
  const src = readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
  if (extname(path) !== '.mdx') return { data: parse(src), body: '' };
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error('missing frontmatter (--- … ---)');
  return { data: parse(m[1]!), body: m[2]! };
}
export function collectionOf(path: string): Coll | null {
  const m = path.replace(/\\/g, '/').match(/(?:^|\/)(?:src|research\/staging)\/content\/([^/]+)\//);
  return m && (COLLECTIONS as readonly string[]).includes(m[1]!) ? (m[1] as Coll) : null;
}
export const idOf = (path: string) => basename(path).replace(/\.(mdx|ya?ml)$/, '');
export function listContentFiles(root = 'src/content'): string[] {
  return COLLECTIONS.flatMap((c) => {
    const dir = `${root}/${c}`;
    return existsSync(dir) ? readdirSync(dir).filter((f) => /\.(mdx|ya?ml)$/.test(f)).sort().map((f) => `${dir}/${f}`) : [];
  });
}
/** Hand-written data files outside the collections that also carry prose. */
export const DATA_FILES = ['src/data/drug-life.yaml', 'src/data/taiwan.yaml', 'src/data/updates.yaml'];
