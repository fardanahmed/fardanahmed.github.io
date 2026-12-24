import { test, expect } from '@playwright/test';
import { articles, published } from './articles';
import { decide } from '../src/scripts/form';
import { projects } from '../src/data/projects';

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
  ...published,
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
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 780 }, { width: 360, height: 740 }]) {
    await page.setViewportSize(size);
    await page.goto('/');
    for (const name of ['Resume (PDF)', 'Email me', 'LinkedIn']) await expect(page.getByRole('main').getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 });
    // The three stand in one row, and "part-time" is not cut in two.
    expect(new Set(await page.locator('.reach a').evaluateAll((all) => all.map((a) => a.getBoundingClientRect().top))).size, `${size.width} px`).toBe(1);
    expect(await page.getByText('part-time', { exact: true }).evaluate((e) => e.getClientRects().length)).toBe(1);
  }
  const missing = await page.goto('/no-such-page/');
  expect(missing!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is not here.');
  await expect(page.getByRole('link', { name: 'home page' })).toHaveAttribute('href', '/');
});

test('an article appears on its date and not before', async ({ request }) => {
  const [list, feed, map] = await Promise.all(['/writing/', '/rss.xml', '/sitemap-0.xml'].map(async (p) => (await request.get(p)).text()));
  for (const { path, out } of articles) {
    expect((await request.get(path)).status(), path).toBe(out ? 200 : 404);
    for (const text of [list, feed, map]) expect(text.includes(path), path).toBe(out);
  }
});

test('the articles are listed, in the feed, and carry their own data and source links', async ({ page, request }) => {
  const feed = await (await request.get('/rss.xml')).text();
  expect(feed.match(/<item>/g)).toHaveLength(published.length);
  await page.goto('/writing/');
  const links = page.locator('main dt a');
  await expect(links).toHaveCount(published.length);
  for (const href of await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')!))) {
    await page.goto(href);
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(data).toMatchObject({ '@type': 'Article', headline: await page.locator('main h1').textContent(), datePublished: await page.locator('main time').getAttribute('datetime') });
    expect(data.datePublished).toMatch(/^\d{4}-\d\d-\d\d$/);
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

test('the home page says where I work, in the words of the About page', async ({ page }) => {
  await page.goto('/');
  const lines = await page.locator('.now dd').allTextContents();
  expect(lines).toHaveLength(3);
  await page.goto('/about/');
  const about = await page.locator('main').innerText();
  // The degree line ends with its year, which the About page prints as a date.
  for (const line of lines) expect(about).toContain(line.replace(/, 2026$/, ''));
});

test('the first screen has one yellow button and the first project begins on it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2, name: 'NexusHQ' })).toBeInViewport({ ratio: 1 });
  const yellow = await page.locator('.btn:not(.sr-only)').evaluateAll((all) =>
    all.filter((b) => b.getBoundingClientRect().top < innerHeight && b.getBoundingClientRect().width > 0 && getComputedStyle(b).backgroundColor === 'rgb(255, 229, 107)').map((b) => b.textContent),
  );
  expect(yellow).toEqual(['Resume (PDF)']);
  // The fields of the form keep their labels above them.
  for (const label of ['Your name', 'Days off']) await expect(page.getByText(label, { exact: true })).toBeVisible();
});

for (const path of ['/', '/projects/nexushq/', '/writing/six-people-one-slot/'])
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 780 }, { width: 320, height: 700 }])
    test(`${path} at ${size.width} px: "Hire me" in the header reaches the contact block`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto(path);
      const hire = page.getByRole('banner').getByRole('link', { name: 'Hire me' });
      await expect(hire).toBeInViewport({ ratio: 1 });
      // It never covers the menu, and on a phone it stands in the row of the name.
      const [h, name, nav] = await Promise.all(['.hire', '.name', 'nav'].map((s) => page.locator(`.top ${s}`).boundingBox()));
      expect(h!.x >= nav!.x + nav!.width || h!.y + h!.height <= nav!.y || h!.y >= nav!.y + nav!.height).toBe(true);
      if (size.width < 720) expect(Math.abs(h!.y + h!.height / 2 - (name!.y + name!.height / 2))).toBeLessThan(4);
      await hire.click();
      await expect(page.getByRole('heading', { name: 'Hiring? Write to me.' })).toBeInViewport();
      await expect(page.getByRole('link', { name: 'Read my resume (PDF)' })).toBeInViewport();
    });

test('on a phone the first demo is open, the others are folded, and a folded one opens and works', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/');
  expect(await page.locator('details.fold').evaluateAll((all) => all.map((d) => (d as HTMLDetailsElement).open))).toEqual([true, false, false, false, false, false]);
  await expect(page.getByRole('button', { name: 'Book all six' })).toBeVisible();
  const say = page.locator('[data-read] .say');
  await expect(say).toBeHidden();
  await page.locator('summary', { hasText: 'One Column' }).click();
  // This demo draws its line from the layout, so it is the one to try after it was folded.
  await expect(say).toHaveText('Software gets: Work Skills City School Teaching maths 2022 to 2026 First aid');
  await page.getByRole('radio', { name: 'One column' }).check();
  await expect(say).toHaveText('Software gets: Work City School 2022 to 2026 Skills Teaching maths First aid');
  expect((await page.locator('[data-read] path').boundingBox())!.height).toBeGreaterThan(50);
  // A request from the form at the top opens the demo that lists it.
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(page.locator('#log li').first()).toBeVisible();
  // A wide screen shows every demo and no row to fold it.
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('details.fold:not([open])')).toHaveCount(0);
  await expect(page.locator('details.fold > summary').first()).toBeHidden();
});

test('without JavaScript every demo is open and the header link still works', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 780 } });
  const page = await context.newPage();
  await page.goto('/');
  expect(await page.locator('details.fold[open]').count()).toBe(6);
  await expect(page.getByText('Untick a source and see what the report prints.')).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Hire me' })).toHaveAttribute('href', '#contact');
  await expect(page.locator('#contact')).toHaveCount(1);
  await context.close();
});

test('a project page shows three facts under its title, and its proof line is the one on the home page', async ({ page }) => {
  for (const p of projects) {
    await page.goto(`/projects/${p.slug}/`);
    await expect(page.locator('.glance dt')).toHaveText(['Built with', 'Checked', 'Where it stands']);
    await expect(page.locator('.glance dd').nth(1)).toHaveText(p.proof);
    // A number in the proof line is also in the list of checks, so the two cannot drift apart.
    for (const n of p.proof.match(/\d+/g) ?? []) expect(p.checked.join(' '), `${p.name}: ${n}`).toContain(n);
  }
  await page.goto('/');
  for (const p of projects) await expect(page.locator(`section[aria-labelledby="${p.slug}"] .text`)).toContainText(`Checked: ${p.proof}`);
});

test('the NexusHQ page gives a phone its own picture, and a picture opens', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/projects/nexushq/');
  const shown = page.locator('.side .shot:visible');
  await expect(shown).toHaveCount(1);
  await expect(shown.locator('img')).toHaveAttribute('alt', /on a phone/);
  expect((await request.get((await shown.getAttribute('href'))!)).headers()['content-type']).toMatch(/^image\//);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('.side .shot:visible img')).toHaveAttribute('alt', /first screen/);
});

test('an article on a wide screen has a card beside it that stays in view and never covers the text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/writing/six-people-one-slot/');
  const card = page.getByRole('complementary', { name: 'About the author' });
  await expect(card.getByRole('link', { name: 'Resume (PDF)' })).toBeInViewport();
  await card.getByRole('link', { name: 'Quarter hours' }).click();
  await expect(page.getByRole('heading', { name: 'Quarter hours' })).toBeInViewport();
  await expect(card.getByRole('link', { name: 'Email me' })).toBeInViewport({ ratio: 1 });
  const [c, text] = await Promise.all([card.boundingBox(), page.locator('.read > .sheet').boundingBox()]);
  expect(c!.x).toBeGreaterThanOrEqual(text!.x + text!.width);
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(card).toBeHidden();
});

test('links that stand alone are tall enough to tap, and the footer has the menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  for (const path of ['/', '/projects/', '/writing/', '/writing/six-people-one-slot/']) {
    await page.goto(path);
    const low = await page.locator('.more a, .facts dt a, .facts .open a, .back a, .foot a, .top a, .reach a').evaluateAll((all) =>
      all.filter((a) => a.getBoundingClientRect().height > 0 && a.getBoundingClientRect().height < 44).map((a) => `${a.textContent} ${a.getBoundingClientRect().height}`),
    );
    expect(low, path).toEqual([]);
  }
  const foot = page.getByRole('contentinfo').getByRole('navigation', { name: 'Footer' });
  for (const name of ['Home', 'Projects', 'Writing', 'About', 'Email me']) await expect(foot.getByRole('link', { name })).toBeVisible();
  await page.goto('/about/');
  await expect(page.getByRole('main').getByRole('link', { name: 'Resume (PDF)', exact: true })).toBeInViewport();
  await page.goto('/');
  await expect(page.locator('.also.three time')).toHaveCount(3);
});

test('narrower than 360 px the resume has a row of its own and the other two share the next', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const [resume, email, linkedin] = await page.locator('.reach a').evaluateAll((all) => all.map((a) => a.getBoundingClientRect()));
  expect(resume.width).toBeGreaterThan(270);
  expect(email.top).toBeGreaterThan(resume.top);
  expect(linkedin.top).toBe(email.top);
  expect(Math.abs(linkedin.right - resume.right)).toBeLessThan(1);
});

test('the 3D pad starts on the first key and takes the place of the flat drawing', async ({ page }) => {
  await page.goto('/');
  // The sheet has its size in the page itself, so it does not jump when the script draws it.
  await expect(page.locator('#paper .flat')).toHaveAttribute('width', '1000');
  await expect(page.locator('#paper .flat')).toBeVisible();
  await page.getByLabel('Your name').fill('Sam');
  await expect(page.locator('#paper')).toHaveClass(/is-3d/);
  await expect(page.locator('#paper canvas')).toHaveCount(2);
  await expect(page.locator('#paper .flat')).toBeHidden();
});
