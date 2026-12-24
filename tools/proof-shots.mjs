// The pictures of the home page: each project's own demo, in the state that shows its point, for light and dark screens.
// Prints where the one field that matters stands, in percent of the picture, for `picture.field` in src/data/projects.ts.
// Build and serve the site first (npm run build, npm run preview), then: node tools/proof-shots.mjs http://localhost:4321
import { chromium } from '@playwright/test';

const base = process.argv[2];
if (!base) throw new Error('Give the address of the served site.');
const shots = {
  'clinical-lab-portal': { field: '[data-fix]' },
  'four-eyes': { act: (p) => p.click('button[value=approve]'), field: '.say' },
  'spent-once': { act: async (p) => { await p.fill('[name=who]', 'Sara'); await p.uncheck('[name=online]'); await p.click('[type=submit]'); }, field: '#log li' },
  'client-reporting-engine': { act: (p) => p.uncheck('[value="Google Ads"]'), field: 'td.gone' },
};
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
for (const colorScheme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 700, height: 900 }, deviceScaleFactor: 2, colorScheme, reducedMotion: 'reduce' });
  for (const [slug, { act, field }] of Object.entries(shots)) {
    await page.goto(`${base}/projects/${slug}/`);
    // Larger letters, so the words can still be read when a phone shows the picture at half its size.
    await page.addStyleTag({ content: 'html { font-size: 125% }' });
    await act?.(page);
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
    const demo = page.locator('.try');
    await demo.screenshot({ path: `src/assets/shots/${slug}-proof${colorScheme === 'dark' ? '-dark' : ''}.png` });
    const [d, f] = [await demo.boundingBox(), await demo.locator(field).boundingBox()];
    const pct = (n, of) => Math.round((n / of) * 1000) / 10;
    if (colorScheme === 'light') console.log(slug, JSON.stringify([pct(f.x - d.x, d.width), pct(f.y - d.y, d.height), pct(f.width, d.width), pct(f.height, d.height)]));
  }
  await page.close();
}
await browser.close();
