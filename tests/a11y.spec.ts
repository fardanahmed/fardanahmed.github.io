import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

// axe-core on every page of the built site; serious and critical findings fail, lesser ones are printed.
const pages = ['/', '/projects/', '/projects/clinical-lab-portal/', '/projects/client-reporting-engine/', '/projects/spent-once/', '/projects/four-eyes/', '/projects/one-column/', '/projects/nexushq/', '/about/', '/writing/', '/writing/when-the-answer-never-arrives/', '/writing/six-people-one-slot/', '/writing/tests-passed-page-empty/', '/writing/old-settings-come-back/'];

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
