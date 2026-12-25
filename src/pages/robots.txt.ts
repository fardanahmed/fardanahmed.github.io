import type { APIRoute } from 'astro';

// Generated so the sitemap address follows the single SITE_URL setting in astro.config.mjs.
export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL(`${import.meta.env.BASE_URL}sitemap-index.xml`, site);
  // A search engine reads one robots file for each host, so the desk's sitemap is named here too.
  const desk = new URL('/review-desk/sitemap-index.xml', site);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\nSitemap: ${desk}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
