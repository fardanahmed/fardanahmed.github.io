import { test, expect } from '@playwright/test';
import { published } from './articles';

// Nothing may scroll sideways, on any screen, with normal or doubled text.
const pages = ['/', '/privacy/', '/projects/', '/projects/clinical-lab-portal/', '/projects/four-eyes/', '/projects/one-column/', '/projects/stack-to-sheet/', '/projects/spent-once/', '/projects/nexushq/', '/projects/review-desk/', '/projects/client-reporting-engine/', '/about/', '/writing/', '/paper-forms-to-data/', ...published.map((a) => a.path)];

for (const path of pages) {
  test(`${path} fits every width`, async ({ page }) => {
    await page.goto(path);
    for (const size of ['100%', '200%'])
      for (const width of [320, 390, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const over = await page.evaluate((s) => {
          document.documentElement.style.fontSize = s;
          const wide = document.documentElement.scrollWidth - innerWidth;
          const worst = [...document.querySelectorAll("main *, header *")].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.tagName + "." + e.className);
          return { wide, worst: wide > 0 ? worst.slice(0, 4) : [] };
        }, size);
        expect(over, `${width}px wide, text ${size}`).toMatchObject({ worst: [] });
      }
  });
}

// Zoom, or a font size set on the page, does not show what this shows. The browser's own letter size does: a media query in rem follows it, one in px does not.
test('with the letters of the browser at 200 % on a phone, nothing sticks out and no word falls into pieces', async ({ playwright }, info) => {
  test.setTimeout(90_000);
  const browser = await playwright.chromium.launch({ ...info.project.use.launchOptions, args: ['--blink-settings=defaultFontSize=32'] });
  for (const width of [390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, baseURL: info.project.use.baseURL });
    for (const path of ['/', '/projects/', '/projects/one-column/', '/projects/client-reporting-engine/', '/projects/four-eyes/', '/about/', '/paper-forms-to-data/', '/writing/old-settings-come-back/']) {
      await page.goto(path);
      const found = await page.evaluate(() => {
        const pieces: string[] = [];
        const walk = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode()); ) {
          const el = n.parentElement!;
          // On a phone the head of a table is kept for screen readers only, like .sr-only.
          if (el.closest('pre, code, .sr-only, .prose thead') || !el.getClientRects().length) continue;
          // An address or a file path may break anywhere. An ordinary word on three lines or more is the fault.
          for (const m of n.textContent!.matchAll(/[^\s@/]+(?=\s|$)/g)) {
            const range = document.createRange();
            range.setStart(n, m.index);
            range.setEnd(n, m.index + m[0].length);
            const lines = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size;
            if (lines > 2 && !/[@/]/.test(n.textContent!.slice(Math.max(0, m.index - 30), m.index))) pieces.push(`${m[0]}: ${lines} lines`);
          }
        }
        return { letters: parseFloat(getComputedStyle(document.documentElement).fontSize), wide: document.documentElement.scrollWidth - innerWidth, pieces };
      });
      expect(found, `${path} at ${width} px`).toEqual({ letters: 32, wide: 0, pieces: [] });
    }
    await page.close();
  }
  await browser.close();
});
