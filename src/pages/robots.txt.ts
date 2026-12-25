import type { APIRoute } from 'astro';

// Generated so the sitemap address follows the single SITE_URL setting in astro.config.mjs.
export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL(`${import.meta.env.BASE_URL}sitemap-index.xml`, site);
  // A search engine reads one robots file for each host, so the sitemaps of the tools are named here too.
  const tools = ['review-desk', 'stack-to-sheet'].map((tool) => `Sitemap: ${new URL(`/${tool}/sitemap-index.xml`, site)}\n`).join('');
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n${tools}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
