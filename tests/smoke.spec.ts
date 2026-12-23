import { test, expect } from '@playwright/test';
import { decide } from '../src/scripts/form';

const pages: { path: string; h1: string }[] = [
  { path: '/', h1: 'I build web software, then I try to break it.' },
  { path: '/projects/', h1: 'Projects' },
  { path: '/projects/clinical-lab-portal/', h1: 'Clinical-lab portal' },
  { path: '/projects/client-reporting-engine/', h1: 'Client-reporting engine' },
  { path: '/projects/time-off-service/', h1: 'Time-off service' },
  { path: '/projects/nexushq/', h1: 'NexusHQ' },
  { path: '/about/', h1: 'About me' },
];

for (const p of pages) {
  test(`${p.path} renders its h1, its search tags and no console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(p.path);
    await expect(page.locator('main h1')).toHaveText(p.h1);
    expect((await page.title()).length).toBeLessThanOrEqual(65);
    const description = await page.locator('meta[name=description]').getAttribute('content');
    expect(description!.length).toBeGreaterThan(100);
    expect(description!.length).toBeLessThanOrEqual(160);
    expect(errors).toEqual([]);
  });
}

test('header links reach every page', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/\/projects\/$/);
  await nav.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await nav.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('the leave form follows the rules of the real service', () => {
  const ask = { name: 'Sam', days: 10, online: true, balance: 10 };
  expect(decide(ask)).toMatchObject({ status: 'approved', balance: 0 });
  expect(decide({ ...ask, days: 11 })).toMatchObject({ status: 'rejected', balance: 10 });
  expect(decide({ ...ask, online: false })).toMatchObject({ status: 'error', balance: 10 });
});

test('a visitor can break the form and see it logged', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Days off').fill('14');
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(page.locator('#ask output')).toContainText('Rejected.');
  await page.getByLabel('HR system is on').uncheck();
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(page.locator('#ask output')).toContainText('nothing was approved');
  await expect(page.locator('#log li')).toHaveCount(2);
});

test('the scan and the report respond', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Date 19 March' }).click();
  await expect(page.locator('[data-scan] .say')).toContainText('Found it');
  await page.getByLabel('Ad clicks').uncheck();
  await expect(page.locator('[data-feed]')).toContainText('Missing: Google Ads');
});

test('six bookings for one time leave one booked', async ({ page }) => {
  await page.goto('/projects/nexushq/');
  await page.getByRole('button', { name: 'Book all six' }).click();
  await expect(page.getByText('Booked', { exact: true })).toHaveCount(1);
  await expect(page.getByText('That time has just been taken')).toHaveCount(5);
});
