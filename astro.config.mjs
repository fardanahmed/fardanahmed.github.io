import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';

// The one place the public address lives. Canonical links, Open Graph tags, the sitemap and
// robots.txt all derive from it. Give the full address, with the path for a GitHub project page
// (https://<user>.github.io/<repo>/) or without one for a custom domain. SITE_URL overrides it in CI.
const SITE_URL = process.env.SITE_URL || 'https://fardanahmed.github.io/';
const { origin, pathname } = new URL(SITE_URL);

// On a phone each row of a table becomes a small block without the head, so every cell carries the name of its column.
const tableLabels = {
  name: 'table-labels',
  element: {
    filter: ['table'],
    visit(table, ctx) {
      const rows = (n) => (n.children ?? []).flatMap((c) => (c.tagName === 'tr' ? [c.children.filter((x) => x.tagName)] : rows(c)));
      const [head, ...body] = rows(table);
      const names = head.map((th) => ctx.textContent(th).trim());
      for (const cells of body) cells.slice(1).forEach((td, i) => ctx.setProperty(td, 'data-label', names[i + 1]));
    },
  },
};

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
  markdown: { syntaxHighlight: false, processor: satteri({ hastPlugins: [tableLabels] }) },
});
