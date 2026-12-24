import { test, expect } from '@playwright/test';

// Nothing may scroll sideways, on any screen, with normal or doubled text.
const pages = ['/', '/projects/', '/projects/clinical-lab-portal/', '/projects/four-eyes/', '/projects/one-column/', '/projects/spent-once/', '/projects/nexushq/', '/projects/client-reporting-engine/', '/about/', '/writing/', '/writing/when-the-answer-never-arrives/', '/writing/six-people-one-slot/', '/writing/tests-passed-page-empty/', '/writing/old-settings-come-back/'];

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
