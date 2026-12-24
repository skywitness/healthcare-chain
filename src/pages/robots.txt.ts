// /robots.txt, generated so the Sitemap line follows SITE_URL (Astro.site) and BASE_PATH.
import type { APIRoute } from 'astro';
import { absoluteUrl, withBase } from '../lib/paths';

export const prerender = true;

export const GET: APIRoute = ({ site }) => {
  const lines = [
    '# 生技醫療產業鏈全景',
    'User-agent: *',
    `Allow: ${withBase('/')}`,
    '',
    `Sitemap: ${absoluteUrl('/sitemap-index.xml', site)}`,
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
