import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The one place the public address lives. Canonical links, Open Graph tags, the sitemap and
// robots.txt all derive from it. Give the full address, with the path for a GitHub project page
// (https://<user>.github.io/<repo>/) or without one for a custom domain. SITE_URL overrides it in CI.
const SITE_URL = process.env.SITE_URL || 'https://fardanahmed.github.io/';
const { origin, pathname } = new URL(SITE_URL);

export default defineConfig({
  site: origin,
  base: pathname,
  trailingSlash: 'always',
  // The old address is in applications that were already sent.
  redirects: { '/projects/time-off-service/': `${pathname}projects/spent-once/` },
  integrations: [sitemap({ filter: (page) => !page.includes('time-off-service') })],
  build: { inlineStylesheets: 'always' },
  // Astro 7 drops spaces at line ends by default; this keeps the words apart.
  compressHTML: true,
  // Code in the articles is plain ink, like the rest of the sheet.
  markdown: { syntaxHighlight: false },
});
