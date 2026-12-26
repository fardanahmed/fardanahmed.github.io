import { test, expect } from '@playwright/test';
import { articles, published } from './articles';
import { decide } from '../src/scripts/form';
import { projects } from '../src/data/projects';

// The first heading of the home page.
const SENTENCE = 'I turn paperwork into web apps.';

const pages: { path: string; h1: string }[] = [
  { path: '/', h1: SENTENCE },
  { path: '/projects/', h1: 'Projects' },
  { path: '/privacy/', h1: 'Privacy' },
  { path: '/projects/clinical-lab-portal/', h1: 'Clinical-lab portal' },
  { path: '/projects/client-reporting-engine/', h1: 'Client-reporting engine' },
  { path: '/projects/spent-once/', h1: 'Spent Once' },
  { path: '/projects/four-eyes/', h1: 'Four Eyes' },
  { path: '/projects/nexushq/', h1: 'NexusHQ' },
  { path: '/projects/review-desk/', h1: 'Review Desk' },
  { path: '/projects/one-column/', h1: 'One Column' },
  { path: '/projects/stack-to-sheet/', h1: 'Stack to Sheet' },
  { path: '/about/', h1: 'About me' },
  { path: '/writing/', h1: 'Writing' },
  { path: '/paper-forms-to-data/', h1: 'I turn your paper forms into a web app.' },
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
    // A link in the header that stays on the page has a place to go.
    for (const id of await page.locator('.top a[href^="#"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')!))) await expect(page.locator(id), id).toHaveCount(1);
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
  await page.getByRole('banner').getByRole('link', { name: 'Fardan Ahmed Khan' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('the leave form follows the rules of the real service', () => {
  const ask = { name: 'Sam', days: 10, online: true, balance: 10 };
  expect(decide(ask)).toMatchObject({ status: 'approved', balance: 0 });
  expect(decide({ ...ask, days: 11 })).toMatchObject({ status: 'rejected', balance: 10 });
  expect(decide({ ...ask, online: false })).toMatchObject({ status: 'unclear', balance: 10 });
});

test('a date with two readings is kept as the person says', async ({ page }) => {
  await page.goto('/projects/review-desk/');
  const say = page.locator('[data-date] .say');
  await page.getByRole('button', { name: '3 April 2026' }).click();
  await expect(say).toContainText('Kept as 3 April 2026');
  await page.getByRole('button', { name: "Can't read it" }).click();
  await expect(say).toContainText('Nobody has to guess');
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

test('the next form in the stack says how a date is meant', async ({ page }) => {
  await page.goto('/projects/stack-to-sheet/');
  const say = page.locator('[data-stack] .say');
  await expect(say).toContainText('It has to ask');
  await page.getByLabel('24/03/2026').check();
  await expect(say).toContainText('3 April, no question');
  await page.getByLabel('03/24/2026').check();
  await expect(say).toContainText('4 March, no question');
});

test('a claim needs three people', async ({ page }) => {
  await page.goto('/projects/four-eyes/');
  const say = page.locator('[data-claim] .say');
  const as = async (who: string, action: string, answer: string) => {
    await page.getByLabel(who).check();
    await page.getByRole('button', { name: action }).click();
    await expect(say).toHaveText(answer);
  };
  await as('Bilal', 'Approve', 'Refused. This is your own expense. Someone else has to decide.');
  await as('Noor', 'Approve', 'Refused. You do not have the permission for this.');
  await as('Hina', 'Pay it back', 'Refused. This expense is pending.');
  await as('Hina', 'Approve', 'Approved by Hina. Now someone else has to pay it.');
  await as('Bilal', 'Pay it back', 'Refused. You do not have the permission for this.');
  await as('Hina', 'Pay it back', 'Refused. You approved this expense. Someone else has to pay it.');
  await as('Noor', 'Pay it back', 'Paid back by Noor. Three people saw it, and all three are on record.');
  await as('Hina', 'Approve', 'Refused. This expense is reimbursed.');
});

test('the old project address still works', async ({ page }) => {
  await page.goto('/projects/time-off-service/');
  await expect(page).toHaveURL(/\/projects\/spent-once\/$/);
});

test('the resume and the live projects open from the home page', async ({ page, request }) => {
  await page.goto('/');
  const resume = await request.get((await page.getByRole('link', { name: /resume \(PDF\)/ }).getAttribute('href'))!);
  expect(resume.headers()['content-type']).toContain('application/pdf');
  await expect(page.getByRole('link', { name: 'Open One Column' })).toHaveAttribute('href', 'https://fardanahmed.github.io/one-column/');
  // Every project with a page of its own can be reached from the home page.
  for (const p of projects) expect(await page.locator(`main a[href="/projects/${p.slug}/"]`).count(), p.slug).toBeGreaterThan(0);
  await page.goto('/projects/');
  await expect(page.getByRole('link', { name: 'Try it, no sign-up' })).toHaveAttribute('href', 'https://www.nexushq.tech/try/');
  await expect(page.getByRole('link', { name: 'Open Spent Once' })).toHaveAttribute('href', 'https://fardanahmed.github.io/spent-once/');
  await expect(page.getByRole('link', { name: 'Open Four Eyes' })).toHaveAttribute('href', 'https://fardanahmed.github.io/four-eyes/');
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
  const links = page.locator('main .list h2 a');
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
    // On a phone a table has no head, so every cell after the first names its column.
    expect(await page.locator('.prose tbody td:not(:first-child):not([data-label])').count()).toBe(0);
  }
});

test('a project page links to its article', async ({ page }) => {
  await page.goto('/projects/spent-once/');
  await page.getByRole('link', { name: 'What to do when the answer never arrives' }).click();
  await expect(page.locator('main h1')).toHaveText('What to do when the answer never arrives');
});

test('a project page shows its links and its demo first, and uses the full width', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const p of projects) {
    await page.goto(`/projects/${p.slug}/`);
    if (p.links.length) await expect(page.getByRole('link', { name: p.links[0].label })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#try .try')).toBeInViewport({ ratio: 0.9 });
  }
  const [sheet, head] = await Promise.all(['.cols', '.top'].map((s) => page.locator(s).evaluate((e) => e.getBoundingClientRect().width)));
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

test('a project page shows two facts, and the list of projects names what each is built with', async ({ page }) => {
  for (const p of projects) {
    await page.goto(`/projects/${p.slug}/`);
    await expect(page.locator('.glance dt')).toHaveText(['Built with', 'Where it stands']);
    await expect(page.locator('.glance dd').nth(1)).toHaveText(p.state);
  }
  await page.goto('/projects/');
  for (const p of projects) await expect(page.locator('.work', { has: page.getByRole('heading', { name: p.name }) })).toContainText(p.stack);
});

test('the NexusHQ page gives a phone its own picture, and a picture opens', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/projects/nexushq/');
  const shown = page.locator('.shots .shot:visible');
  await expect(shown).toHaveCount(1);
  await expect(shown.locator('img')).toHaveAttribute('alt', /on a phone/);
  expect((await request.get((await shown.getAttribute('href'))!)).headers()['content-type']).toMatch(/^image\//);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('.shots .shot:visible img')).toHaveAttribute('alt', /first screen/);
});

test('an article on a wide screen has a card beside it that stays in view and never covers the text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/writing/six-people-one-slot/');
  const card = page.getByRole('complementary', { name: 'About the author' });
  await expect(card.getByRole('link', { name: 'Resume (PDF)' })).toBeInViewport();
  await card.getByRole('link', { name: 'Quarter hours' }).click();
  await expect(page.getByRole('heading', { name: 'Quarter hours' })).toBeInViewport();
  await expect(card.getByRole('link', { name: 'Email me' })).toBeInViewport({ ratio: 1 });
  const [c, text] = await Promise.all([card.boundingBox(), page.locator('.read > article').boundingBox()]);
  expect(c!.x).toBeGreaterThanOrEqual(text!.x + text!.width);
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(card).toBeHidden();
});

test('in the price table a name and its price stand on one line', async ({ page }) => {
  await page.goto('/paper-forms-to-data/');
  const off = await page.locator('.prose tbody tr:has(a)').evaluateAll((rows) => rows.map((row) => {
    const [name, price] = [row.querySelector('a')!.firstChild!, row.lastElementChild!.firstChild!].map((text) => {
      const range = document.createRange();
      range.selectNodeContents(text);
      return range.getBoundingClientRect().top;
    });
    return Math.round(name! - price!);
  }));
  expect(off.length).toBeGreaterThan(2);
  expect(new Set(off)).toEqual(new Set([0]));
});

test('links that stand alone are tall enough to tap, and the footer has the menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  for (const path of ['/', '/projects/', '/writing/', '/writing/six-people-one-slot/', '/paper-forms-to-data/']) {
    await page.goto(path);
    const low = await page.locator('.list h2 a, .list .open a, .back a, .foot a, .top a, .where a, .acts a, .work h2 a, .work h3 a, .also h3 a, .posts h3 a, .small h3 a, .prose tbody th a, .prose td:first-child a, .prose pre + p > a:only-child').evaluateAll((all) =>
      all.filter((a) => a.getBoundingClientRect().height > 0 && a.getBoundingClientRect().height < 44).map((a) => `${a.textContent} ${a.getBoundingClientRect().height}`),
    );
    expect(low, path).toEqual([]);
  }
  const foot = page.getByRole('contentinfo').getByRole('navigation', { name: 'Footer' });
  for (const name of ['Home', 'Projects', 'Writing', 'About', 'Email me']) await expect(foot.getByRole('link', { name })).toBeVisible();
  await page.goto('/about/');
  await expect(page.getByRole('main').getByRole('link', { name: 'Resume (PDF)', exact: true })).toBeInViewport();
  await page.goto('/');
  await expect(page.locator('.posts time')).toHaveCount(3);
});

test('the picture on the first screen: each line of the paper has its line in the app, and pointing at one lights up both', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: SENTENCE, exact: true })).toHaveCount(1);
  for (const part of ['dt', 'dd']) expect(await page.locator(`.app ${part}`).allTextContents()).toEqual(await page.locator(`.paper ${part}`).allTextContents());
  await expect(page.locator('.app dd')).toHaveText(['Airport taxi', '$38.50', '12 March', 'Amir Shah']);
  const lit = (box: string) => page.locator(`${box} dl > div`).evaluateAll((all) => all.map((e) => getComputedStyle(e, '::before').opacity));
  // The lines light up once by themselves when the page opens.
  await expect.poll(() => lit('.paper')).toEqual(['0', '0', '0', '0']);
  await page.locator('.paper dt').nth(1).hover();
  for (const box of ['.app', '.paper']) await expect.poll(() => lit(box), box).toEqual(['0', '1', '0', '0']);
});

test('the buttons on the home page and on the page for clients do what they say, and go back', async ({ page }) => {
  await page.goto('/');
  const claim = page.locator('.scene');
  await expect(claim.locator('.told')).toHaveText('Waits for approval', { useInnerText: true });
  await claim.getByRole('button', { name: 'Approve' }).click();
  await expect(claim.locator('.told')).toHaveText('Approved by Bilal Khan', { useInnerText: true });
  await claim.getByRole('button', { name: 'Start again' }).click();
  await expect(claim.locator('.told')).toHaveText('Waits for approval', { useInnerText: true });
  await expect(page.locator('.typed')).toContainText('Sara Malik', { useInnerText: true });
  await page.getByRole('button', { name: 'Correct it' }).click();
  await expect(page.locator('.typed')).toContainText('Sana Malik', { useInnerText: true });
  await expect(page.locator('.names [role=status]')).toHaveText('Corrected. In the portal, staff do this before the record is saved.', { useInnerText: true });
  // Sent again and again, booked once.
  const counts = page.locator('.count dd');
  await expect(counts).toHaveText(['3', '1']);
  await page.getByRole('button', { name: 'Send it again' }).click();
  await page.getByRole('button', { name: 'Send it again' }).click();
  await expect(counts).toHaveText(['5', '1']);
  await page.goto('/paper-forms-to-data/');
  await page.getByRole('button', { name: 'Correct it' }).click();
  await expect(page.locator('.app dd').first()).toHaveText('Sana Malik', { useInnerText: true });
});

test('the glass never covers the handwriting, and with reduced motion nothing on the first screen moves', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (const path of ['/', '/paper-forms-to-data/'])
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const box = await page.locator('.glass').evaluate((e) => e.getBoundingClientRect().toJSON());
      // Beside the paper on a computer, under its first line on a phone.
      const hand = await page.locator('.paper dd:visible').evaluateAll((all) => all.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().toJSON(); }));
      expect(hand.length, `${width} px`).toBeGreaterThan(0);
      // What stands in the app stands on the paper too.
      expect(await page.locator('.app dt:visible').allTextContents(), `${path} at ${width} px`).toEqual(await page.locator('.paper dt:visible').allTextContents());
      for (const h of hand) expect(h.right <= box.left + 2 || h.bottom <= box.top + 2, `${path} at ${width} px`).toBe(true);
      // The words under the picture are free.
      expect(await page.locator('.scene figcaption').evaluate((e) => e.getBoundingClientRect().top), `${path} at ${width} px`).toBeGreaterThanOrEqual(box.bottom);
    }
  expect(await page.evaluate(() => document.querySelector('.scene')!.getAnimations({ subtree: true }).length)).toBe(0);
  await context.close();
});

test('the first screen says who I am, shows the ways on and has one filled button, with or without JavaScript', async ({ page, browser }) => {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 780 }, { width: 360, height: 740 }]) {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(page.getByText(/^Full-stack software engineer\. .* with React, Next\.js and Node\.js\.$/)).toBeInViewport({ ratio: 1 });
    for (const name of ['See my work', 'Resume (PDF)']) await expect(page.locator('.words').getByRole('link', { name }), `${size.width} px`).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.paper')).toBeInViewport();
    expect(await page.getByText('part-time', { exact: true }).evaluate((e) => e.getClientRects().length)).toBe(1);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  // The headline has two lines from a phone to a large screen.
  for (const width of [320, 390, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.locator('h1').evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))), `${width} px`).toBe(2);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  // One way on among the words, one button in the app. Email, LinkedIn and GitHub are in the last block.
  await expect(page.locator('.words .btn')).toHaveText(['See my work']);
  await expect(page.locator('.scene .btn')).toHaveCount(1);
  for (const name of ['Message me on LinkedIn', 'See my code on GitHub']) await expect(page.locator('.person .acts').getByRole('link', { name })).toHaveCount(1);
  // The next part begins on the first screen, so it is plain that the page goes on.
  await expect(page.getByRole('heading', { name: 'My work' })).toBeInViewport();
  const missing = await page.goto('/no-such-page/');
  expect(missing!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is not here.');
  await expect(page.getByRole('link', { name: 'home page' })).toHaveAttribute('href', '/');
  // Without JavaScript the page is whole.
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 780 } });
  const plain = await context.newPage();
  await plain.goto('/');
  await expect(plain.locator('main h1')).toHaveText(SENTENCE);
  await expect(plain.locator('.words .btn')).toHaveAttribute('href', '#work');
  await expect(plain.locator('.where a')).toHaveAttribute('href', '/paper-forms-to-data/');
  await expect(plain.locator('.app dd').first()).toBeVisible();
  await expect(plain.locator('#contact')).toHaveCount(1);
  await context.close();
});

for (const path of ['/', '/projects/nexushq/', '/writing/six-people-one-slot/'])
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 780 }, { width: 320, height: 700 }])
    test(`${path} at ${size.width} px: "Write to me" in the header reaches the contact block`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto(path);
      const write = page.getByRole('banner').getByRole('link', { name: 'Write to me' });
      await expect(write).toBeInViewport({ ratio: 1 });
      await write.click();
      await expect(page.locator('#contact')).toBeInViewport();
      await expect(page.getByRole('link', { name: 'Read my resume (PDF)' })).toBeInViewport();
    });

test('on the privacy page "Write to me" leads to the contact block of the home page', async ({ page }) => {
  await page.goto('/privacy/');
  await page.getByRole('banner').getByRole('link', { name: 'Write to me' }).click();
  await expect(page).toHaveURL(/\/#contact$/);
  await expect(page.locator('#contact')).toBeInViewport();
});

test('every article says how AI was used, as About does, and its code samples start at the left edge', async ({ page }) => {
  for (const { path } of published) {
    await page.goto(path);
    await expect(page.locator('.made')).toHaveText('I use AI tools for code and text. What is described here was run, and the code is linked.');
    for (const code of await page.locator('pre').allInnerTexts()) expect(code, path).toMatch(/^\S/m);
  }
  await page.goto('/about/');
  await expect(page.getByRole('main')).toContainText('I use AI tools for code and text.');
});

test('the pictures wait until they are needed, a phone gets the phone picture, and the page stays light on a dark phone', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('main img')).toHaveCount(1);
  await page.goto('/projects/nexushq/');
  const images = page.locator('main img');
  await expect(images).toHaveCount(2);
  for (const img of await images.all()) {
    await expect(img).toHaveAttribute('loading', 'lazy');
    for (const attr of ['width', 'height', 'sizes', 'alt']) expect(await img.getAttribute(attr), attr).toBeTruthy();
  }
  const context = await browser.newContext({ colorScheme: 'dark', isMobile: true, hasTouch: true, viewport: { width: 390, height: 780 } });
  const phone = await context.newPage();
  await phone.goto('/');
  expect(await phone.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(243, 246, 249)');
  await phone.goto('/projects/one-column/');
  await expect(phone.locator('.shots img:visible')).toHaveCount(1);
  await expect(phone.locator('.shots img:visible')).toHaveAttribute('alt', /on a phone/);
  await context.close();
});

test('the demos of the lab portal, the report and the leave form respond', async ({ page }) => {
  await page.goto('/projects/clinical-lab-portal/');
  await page.getByRole('button', { name: 'Patient Sara Malik' }).click();
  await expect(page.locator('[data-scan] .say')).toContainText('Corrected.');
  await expect(page.getByRole('button', { name: 'Patient Sana Malik' })).toBeVisible();
  await page.goto('/projects/client-reporting-engine/');
  await page.getByLabel('Ad clicks').uncheck();
  await expect(page.locator('[data-feed]')).toContainText('Missing: Google Ads');
  await page.goto('/projects/spent-once/');
  const out = page.locator('#ask output');
  const hr = page.getByRole('switch');
  await page.getByLabel('Days off').fill('14');
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(out).toContainText('Rejected.');
  await hr.uncheck();
  await expect(page.getByText('HR system is off')).toBeVisible();
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(out).toContainText('Not clear yet');
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(out).toContainText('already have a request');
  await page.getByLabel('Days off').fill('4');
  await hr.check();
  await expect(out).toContainText('Asked again');
  await expect(page.locator('#log li')).toHaveCount(2);
  await expect(page.locator('#log li b').first()).toHaveText('Rejected');
});

test('the page for clients has its two tables, the price pages and a letter that is already begun', async ({ page }) => {
  await page.goto('/paper-forms-to-data/');
  await expect(page.locator('.prose table')).toHaveCount(2);
  for (const host of ['aws.amazon.com', 'cloud.google.com', 'azure.microsoft.com']) await expect(page.locator(`.prose table a[href*="${host}"]`)).toHaveCount(1);
  const write = page.getByRole('link', { name: 'Tell me about your form' });
  // At the top, in the card beside the text (from a laptop on) and in the last block.
  await expect(write).toHaveCount(3);
  for (const a of await write.all()) expect(await a.getAttribute('href')).toMatch(/^mailto:[^?]+\?subject=A%20paper%20form&body=What%20the%20form%20is/);
  // On a phone each row of a table is a small block with its labels.
  await page.setViewportSize({ width: 390, height: 780 });
  expect(await page.locator('.prose td[data-label^="Right, of"]').first().evaluate((td) => getComputedStyle(td, '::before').content)).toContain('Right, of');
  await page.goto('/');
  await page.getByRole('link', { name: 'freelance projects' }).click();
  await expect(page.locator('main h1')).toHaveText('I turn your paper forms into a web app.');
});

test('a link to a demo opens it with nothing over its first line, and one "back" returns to the same place', async ({ page }) => {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 780 }]) {
    await page.setViewportSize(size);
    await page.goto('/projects/four-eyes/#try');
    const top = () => page.locator('#try .try').evaluate((e) => Math.round(e.getBoundingClientRect().top));
    await expect.poll(top, `${size.width} px`).toBeLessThan(size.height / 2);
    expect(await top(), `${size.width} px`).toBeGreaterThanOrEqual(0);
    await page.getByRole('button', { name: 'Approve' }).click();
    await expect(page.locator('[data-claim] .say')).toContainText('your own expense');
    await page.goto('/');
    const link = page.getByRole('link', { name: 'How I built it: Spent Once' });
    await link.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => scrollY);
    await link.click();
    await expect(page).toHaveURL(/\/projects\/spent-once\/$/);
    await page.goBack();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before - 40);
    expect(await page.evaluate(() => scrollY)).toBeLessThan(before + 40);
  }
});

test('the lists read well: first lines level, the paperwork projects first, and a phone gets the demo before the long text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/');
  expect((await page.locator('.work h2').allTextContents()).slice(0, 5)).toEqual(['Clinical-lab portal', 'Stack to Sheet', 'Four Eyes', 'Spent Once', 'Client-reporting engine']);
  // A title of two lines: the text beside it starts at the title's first line, not at its last.
  await page.goto('/writing/');
  for (const row of await page.locator('.list.big > div').all()) {
    const [title, text] = await Promise.all([row.locator('h2 a'), row.locator('p').first()].map((l) => l.evaluate((e) => e.getClientRects()[0].top)));
    expect(Math.abs(title - text)).toBeLessThan(28);
  }
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/projects/nexushq/');
  const y = async (s: string) => (await page.locator(s).first().boundingBox())!.y;
  expect(await y('#try')).toBeGreaterThan(await y('.words'));
  expect(await y('#try')).toBeLessThan(await y('.text'));
  expect(await y('.shots')).toBeGreaterThan(await y('.text'));
});
