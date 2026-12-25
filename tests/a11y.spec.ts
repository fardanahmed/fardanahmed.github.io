import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { published } from './articles';

// axe-core on every page of the built site; serious and critical findings fail, lesser ones are printed.
const pages = ['/', '/privacy/', '/projects/', '/projects/clinical-lab-portal/', '/projects/client-reporting-engine/', '/projects/spent-once/', '/projects/stack-to-sheet/', '/projects/four-eyes/', '/projects/one-column/', '/projects/nexushq/', '/projects/review-desk/', '/about/', '/writing/', '/paper-forms-to-data/', ...published.map((a) => a.path)];

for (const path of pages) {
  test(`axe: ${path} has no serious or critical violations`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
      .analyze();
    const blocking = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    const lesser = results.violations.filter((v) => !blocking.includes(v));
    if (lesser.length > 0) {
      console.log(`[axe ${path}] lesser: ${lesser.map((v) => `${v.impact} ${v.id} (${v.nodes.length})`).join(', ')}`);
    }
    expect(blocking.map((v) => `${v.impact} ${v.id}: ${v.help}`)).toEqual([]);
  });
}
