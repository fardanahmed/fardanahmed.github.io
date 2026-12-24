import { test, expect } from '@playwright/test';
import { decide } from '../src/scripts/form';

const pages: { path: string; h1: string }[] = [
  { path: '/', h1: 'I build web software, then I try to break it.' },
  { path: '/projects/', h1: 'Projects' },
  { path: '/projects/clinical-lab-portal/', h1: 'Clinical-lab portal' },
  { path: '/projects/client-reporting-engine/', h1: 'Client-reporting engine' },
  { path: '/projects/spent-once/', h1: 'Spent Once' },
  { path: '/projects/four-eyes/', h1: 'Four Eyes' },
  { path: '/projects/nexushq/', h1: 'NexusHQ' },
  { path: '/projects/one-column/', h1: 'One Column' },
  { path: '/about/', h1: 'About me' },
  { path: '/writing/', h1: 'Writing' },
  { path: '/writing/when-the-answer-never-arrives/', h1: 'What to do when the answer never arrives' },
  { path: '/writing/six-people-one-slot/', h1: 'Six people, one slot' },
  { path: '/writing/tests-passed-page-empty/', h1: 'All 144 tests passed and the page was empty' },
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
    // The picture a shared link shows must exist.
    const image = new URL((await page.locator('meta[property="og:image"]').getAttribute('content'))!).pathname;
    expect((await page.request.get(image)).headers()['content-type']).toBe('image/png');
    expect(errors).toEqual([]);
  });
}

test('header links reach every page', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/\/projects\/$/);
  await nav.getByRole('link', { name: 'Writing' }).click();
  await expect(page).toHaveURL(/\/writing\/$/);
  await nav.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await nav.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('the leave form follows the rules of the real service', () => {
  const ask = { name: 'Sam', days: 10, online: true, balance: 10 };
  expect(decide(ask)).toMatchObject({ status: 'approved', balance: 0 });
  expect(decide({ ...ask, days: 11 })).toMatchObject({ status: 'rejected', balance: 10 });
  expect(decide({ ...ask, online: false })).toMatchObject({ status: 'unclear', balance: 10 });
});

test('a visitor can break the form and see it logged', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#log')).toContainText('3 days taken once');
  await page.getByLabel('Days off').fill('14');
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(page.locator('#ask output')).toContainText('Rejected.');
  await page.getByLabel('HR system is on').uncheck();
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(page.locator('#ask output')).toContainText('Not clear yet');
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(page.locator('#ask output')).toContainText('already have a request');
  await page.getByLabel('Days off').fill('4');
  await page.getByLabel('HR system is on').check();
  await expect(page.locator('#ask output')).toContainText('Asked again');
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

test('two columns mix the words, one column does not', async ({ page }) => {
  await page.goto('/projects/one-column/');
  const say = page.locator('[data-read] .say');
  await expect(say).toHaveText('Software gets: Work Skills City School Teaching maths 2022 to 2026 First aid');
  await page.getByLabel('One column').check();
  await expect(say).toHaveText('Software gets: Work City School 2022 to 2026 Skills Teaching maths First aid');
});

test('a claim needs three people', async ({ page }) => {
  await page.goto('/projects/four-eyes/');
  const say = page.locator('[data-claim] .say');
  const as = async (who: RegExp, action: string) => {
    await page.getByLabel(who).check();
    await page.getByRole('button', { name: action }).click();
  };
  await as(/^Amir/, 'Approve');
  await expect(say).toContainText('your own expense');
  await as(/^Bilal/, 'Pay it back');
  await expect(say).toContainText('Nobody has approved');
  await as(/^Bilal/, 'Approve');
  await as(/^Bilal/, 'Pay it back');
  await expect(say).toContainText('You approved it');
  await as(/^Noor/, 'Pay it back');
  await expect(say).toContainText('Paid back by Noor');
});

test('the old project address still works', async ({ page }) => {
  await page.goto('/projects/time-off-service/');
  await expect(page).toHaveURL(/\/projects\/spent-once\/$/);
});

test('the resume and the live projects open from the home page', async ({ page, request }) => {
  await page.goto('/');
  const resume = await request.get((await page.getByRole('link', { name: /resume \(PDF\)/ }).getAttribute('href'))!);
  expect(resume.headers()['content-type']).toContain('application/pdf');
  await expect(page.getByRole('link', { name: 'Try it, no sign-up' })).toHaveAttribute('href', 'https://www.nexushq.tech/try/');
  await expect(page.getByRole('link', { name: 'Open Spent Once' })).toHaveAttribute('href', 'https://fardanahmed.github.io/spent-once/');
  await expect(page.getByRole('link', { name: 'Open Four Eyes' })).toHaveAttribute('href', 'https://fardanahmed.github.io/four-eyes/');
  await expect(page.getByRole('link', { name: 'Open One Column' })).toHaveAttribute('href', 'https://fardanahmed.github.io/one-column/');
});

test('the resume and the ways to write are on the first screen, and a wrong address gets a way back', async ({ page }) => {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 780 }]) {
    await page.setViewportSize(size);
    await page.goto('/');
    for (const name of ['Resume (PDF)', 'Email me', 'LinkedIn']) await expect(page.getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 });
  }
  const missing = await page.goto('/no-such-page/');
  expect(missing!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is not here.');
  await expect(page.getByRole('link', { name: 'home page' })).toHaveAttribute('href', '/');
});

test('the articles are listed, in the feed, and carry their own data and source links', async ({ page, request }) => {
  const feed = await (await request.get('/rss.xml')).text();
  expect(feed.match(/<item>/g)).toHaveLength(3);
  await page.goto('/writing/');
  const links = page.locator('main dt a');
  await expect(links).toHaveCount(3);
  for (const href of await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')!))) {
    await page.goto(href);
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(data).toMatchObject({ '@type': 'Article', headline: await page.locator('main h1').textContent(), datePublished: '2026-12-24' });
    expect(feed).toContain(`<link>${data.mainEntityOfPage}</link>`);
    // Every code sample is followed by a link to the commit it was copied from.
    const samples = await page.locator('.prose pre').count();
    expect(samples).toBeGreaterThan(3);
    expect(await page.locator('.prose pre + p a[href*="github.com/fardanahmed/"]').count()).toBeGreaterThanOrEqual(samples - 1);
  }
});

test('a project page links to its article', async ({ page }) => {
  await page.goto('/projects/spent-once/');
  await page.getByRole('link', { name: 'What to do when the answer never arrives' }).click();
  await expect(page.locator('main h1')).toHaveText('What to do when the answer never arrives');
});

test('a project page shows its links first and uses the full width', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/nexushq/');
  await expect(page.getByRole('link', { name: 'Try it, no sign-up' })).toBeInViewport({ ratio: 1 });
  const [sheet, head] = await Promise.all(['.sheet', '.top'].map((s) => page.locator(s).evaluate((e) => e.getBoundingClientRect().width)));
  expect(sheet).toBeGreaterThan(head * 0.8);
});
