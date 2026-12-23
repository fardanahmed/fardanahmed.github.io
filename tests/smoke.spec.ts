import { test, expect } from '@playwright/test';

const pages: { path: string; h1: string }[] = [
  { path: '/', h1: 'Full-stack software engineer. I build complete web products and test what I build.' },
  { path: '/projects/', h1: 'Projects' },
  { path: '/about/', h1: 'About' },
];

for (const p of pages) {
  test(`${p.path} renders its h1 and no console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(p.path);
    await expect(page.locator('main h1')).toHaveText(p.h1);
    expect(errors).toEqual([]);
  });
}

test('header links reach every page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/\/projects\/$/);
  await page.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/\/$/);
});
