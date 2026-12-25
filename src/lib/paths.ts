// URL helpers. Every internal URL in .astro/.ts goes through withBase() so the site works under a
// sub-path (GitHub Pages: BASE_PATH=/<repo>/). Routes use trailing slashes (trailingSlash: 'always').
// Owner: design-system agent.

import { LIVE } from './live';

/** Anything with an id: a plain id string or a content reference `{ collection, id }`. */
export type IdLike = string | { id: string };

const rawBase: string = import.meta.env.BASE_URL ?? '/';
/** The configured base path, always with leading and trailing slash ('/' or '/repo/'). */
export const BASE: string = `/${rawBase.replace(/^\/+|\/+$/g, '')}/`.replace(/\/{2,}/g, '/');

const EXTERNAL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

/** Normalise an IdLike to its id string. */
export function idOf(x: IdLike): string {
  return typeof x === 'string' ? x : x.id;
}

/**
 * Prefix a site-relative path with the base path.
 * - External URLs (https:, mailto:, //host) and pure fragments (#id) are returned unchanged.
 * - Paths already starting with the base are not prefixed twice.
 *   withBase('/learn/') → '/learn/' (base '/') or '/repo/learn/' (base '/repo/')
 */
export function withBase(path = '/'): string {
  if (EXTERNAL.test(path) || path.startsWith('#') || path.startsWith('?')) return path;
  if (BASE !== '/' && (path === BASE.slice(0, -1) || path.startsWith(BASE))) return path;
  return BASE + path.replace(/^\.?\/+/, '');
}

/** Remove the base path from a pathname, returning a path with a leading slash ('/repo/learn/' → '/learn/'). */
export function stripBase(pathname: string): string {
  if (BASE !== '/' && pathname.startsWith(BASE)) return `/${pathname.slice(BASE.length)}`;
  if (BASE !== '/' && pathname === BASE.slice(0, -1)) return '/';
  return pathname.startsWith('/') ? pathname : `/${pathname}`;
}

/** Ensure a trailing slash on a path without query or hash ('/learn' → '/learn/'). */
export function withTrailingSlash(path: string): string {
  const m = path.match(/^([^?#]*)(.*)$/);
  const p = m?.[1] ?? path;
  const rest = m?.[2] ?? '';
  if (p === '' || p.endsWith('/') || /\.[a-z\d]+$/i.test(p)) return path;
  return `${p}/${rest}`;
}

/** Absolute URL for canonical / OG tags. `site` comes from Astro.site (astro.config `site`). */
export function absoluteUrl(path: string, site: URL | string | undefined): string {
  if (EXTERNAL.test(path)) return path;
  const based = withBase(path);
  if (!site) return based;
  return new URL(based, site).href;
}

// ───────────── Section routes ─────────────
export const ROUTES = {
  home: '/',
  chain: '/chain/',
  learn: '/learn/',
  cancers: '/cancers/',
  diseases: '/diseases/',
  genes: '/genes/',
  drugs: '/drugs/',
  companies: '/companies/',
  policy: '/policy/',
  taiwan: '/taiwan/',
  glossary: '/glossary/',
  updates: '/updates/',
  about: '/about/',
  methodology: '/methodology/',
} as const;
export type RouteKey = keyof typeof ROUTES;

/** Based href of a top-level section: sectionHref('companies') → '/companies/'. */
export function sectionHref(key: RouteKey): string {
  return withBase(ROUTES[key]);
}

// ───────────── Entity routes ─────────────
export const learnHref = (slug: IdLike): string => withBase(`/learn/${idOf(slug)}/`);
export const companyHref = (id: IdLike): string => withBase(`/companies/${idOf(id)}/`);
export const segmentHref = (id: IdLike): string => withBase(`/chain/${idOf(id)}/`);
export const drugHref = (id: IdLike): string => withBase(`/drugs/${idOf(id)}/`);
export const diseaseHref = (id: IdLike): string => withBase(`/diseases/${idOf(id)}/`);
/** Condition pages live under their kind: conditionHref(entry) → '/cancers/breast-cancer/' or '/diseases/asthma/' */
export const conditionHref = (e: { id: string; data: { kind: 'cancer' | 'disease' } }): string => withBase(`/${e.data.kind === 'cancer' ? 'cancers' : 'diseases'}/${e.id}/`);
export const geneHref = (id: IdLike): string => withBase(`/genes/${idOf(id)}/`);
export const topicHref = (id: IdLike): string => withBase(`/genes/topics/${idOf(id)}/`);
/** '/glossary/' or '/glossary/#biosimilar' */
export const glossaryHref = (termId?: IdLike): string =>
  withBase(termId ? `/glossary/#${encodeURIComponent(idOf(termId))}` : '/glossary/');

// ───────────── Primary navigation ─────────────
export interface NavItem {
  key: RouteKey;
  label: string;
  path: string;
}
const ALL_NAV: readonly NavItem[] = [
  { key: 'chain', label: '產業鏈', path: ROUTES.chain },
  { key: 'cancers', label: '癌症', path: ROUTES.cancers },
  { key: 'diseases', label: '疾病', path: ROUTES.diseases },
  { key: 'genes', label: '基因', path: ROUTES.genes },
  { key: 'drugs', label: '藥物', path: ROUTES.drugs },
  { key: 'companies', label: '公司', path: ROUTES.companies },
  { key: 'policy', label: '審查與定價', path: ROUTES.policy },
  { key: 'taiwan', label: '台灣', path: ROUTES.taiwan },
  { key: 'learn', label: '學習路徑', path: ROUTES.learn },
  { key: 'glossary', label: '名詞', path: ROUTES.glossary },
];
export const NAV_ITEMS: readonly NavItem[] = ALL_NAV.filter((n) => n.key !== 'genes' || LIVE.genes);

/** Which primary section a pathname belongs to ('/repo/companies/tsmc/' → 'companies'). */
export function sectionOf(pathname: string): RouteKey | null {
  const p = stripBase(pathname);
  if (p === '/' || p === '') return 'home';
  for (const item of NAV_ITEMS) if (p === item.path || p.startsWith(item.path)) return item.key;
  if (p.startsWith(ROUTES.methodology)) return 'methodology';
  if (p.startsWith(ROUTES.about)) return 'about';
  if (p.startsWith(ROUTES.updates)) return 'updates';
  return null;
}
