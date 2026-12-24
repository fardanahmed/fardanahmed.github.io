import { test, expect } from '@playwright/test';
import { articles, published } from './articles';
import { decide } from '../src/scripts/form';
import { projects } from '../src/data/projects';

// The first heading of the home page.
const SENTENCE = 'I build the step where a person checks the machine.';

const pages: { path: string; h1: string }[] = [
  { path: '/', h1: SENTENCE },
  { path: '/projects/', h1: 'Projects' },
  { path: '/projects/clinical-lab-portal/', h1: 'Clinical-lab portal' },
  { path: '/projects/client-reporting-engine/', h1: 'Client-reporting engine' },
  { path: '/projects/spent-once/', h1: 'Spent Once' },
  { path: '/projects/four-eyes/', h1: 'Four Eyes' },
  { path: '/projects/nexushq/', h1: 'NexusHQ' },
  { path: '/projects/one-column/', h1: 'One Column' },
  { path: '/about/', h1: 'About me' },
  { path: '/writing/', h1: 'Writing' },
  { path: '/paper-forms-to-data/', h1: 'From paper form to checked data' },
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
  await page.getByRole('banner').getByRole('link', { name: 'Fardan Ahmed Khan' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('the leave form follows the rules of the real service', () => {
  const ask = { name: 'Sam', days: 10, online: true, balance: 10 };
  expect(decide(ask)).toMatchObject({ status: 'approved', balance: 0 });
  expect(decide({ ...ask, days: 11 })).toMatchObject({ status: 'rejected', balance: 10 });
  expect(decide({ ...ask, online: false })).toMatchObject({ status: 'unclear', balance: 10 });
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
  await expect(page.getByRole('link', { name: 'Open One Column' })).toHaveAttribute('href', 'https://fardanahmed.github.io/one-column/');
  // A project row on the home page has one link, to its own page. The live address is on the list of projects.
  for (const row of await page.locator('.proof').all()) await expect(row.locator('.more a')).toHaveCount(1);
  await page.goto('/projects/');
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

test('a project page shows its links first and uses the full width', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/nexushq/');
  await expect(page.getByRole('link', { name: 'Try it, no sign-up' })).toBeInViewport({ ratio: 1 });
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

test('a project page shows three facts under its title, and its proof line is the one on the home page', async ({ page }) => {
  for (const p of projects) {
    await page.goto(`/projects/${p.slug}/`);
    await expect(page.locator('.glance dt')).toHaveText(['Built with', 'Checked', 'Where it stands']);
    await expect(page.locator('.glance dd').nth(1)).toHaveText(p.proof);
    // A number in the proof line is also in the list of checks, so the two cannot drift apart.
    for (const n of p.proof.match(/\d+/g) ?? []) expect(p.checked.join(' '), `${p.name}: ${n}`).toContain(n);
  }
  await page.goto('/');
  for (const p of projects.filter((p) => p.picture)) await expect(page.locator('.proof', { has: page.getByRole('heading', { name: p.name }) })).toContainText(`Checked: ${p.proof}`);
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

test('links that stand alone are tall enough to tap, and the footer has the menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  for (const path of ['/', '/projects/', '/writing/', '/writing/six-people-one-slot/']) {
    await page.goto(path);
    const low = await page.locator('.more a, .list h2 a, .list .open a, .back a, .foot a, .top a, .reach a, .doors a, .acts a').evaluateAll((all) =>
      all.filter((a) => a.getBoundingClientRect().height > 0 && a.getBoundingClientRect().height < 44).map((a) => `${a.textContent} ${a.getBoundingClientRect().height}`),
    );
    expect(low, path).toEqual([]);
  }
  const foot = page.getByRole('contentinfo').getByRole('navigation', { name: 'Footer' });
  for (const name of ['Home', 'Projects', 'Writing', 'About', 'Email me']) await expect(foot.getByRole('link', { name })).toBeVisible();
  await page.goto('/about/');
  await expect(page.getByRole('main').getByRole('link', { name: 'Resume (PDF)', exact: true })).toBeInViewport();
  await page.goto('/');
  await expect(page.locator('.rows.dated time')).toHaveCount(3);
});

test('the heading is the plain sentence, and the date on the form is checked with one press, by keyboard too', async ({ page }) => {
  await page.goto('/');
  const h1 = page.locator('main h1');
  await expect(h1).toHaveText(SENTENCE);
  await expect(page.getByRole('heading', { level: 1, name: SENTENCE, exact: true })).toHaveCount(1);
  // The form shows what was written. What the machine read is in the line under it.
  const press = page.locator('.hero').getByRole('button', { name: /14 March.*19 March/ });
  await expect(press).toHaveText('14 March');
  const glass = () => page.locator('.mag, .mag-rim').evaluateAll((all) => all.map((e) => getComputedStyle(e).opacity));
  const tick = () => press.locator('.tick').evaluate((e) => [getComputedStyle(e).opacity, getComputedStyle(e.querySelector('path')!).strokeDashoffset]);
  await expect.poll(glass).toEqual(['1', '1']);
  expect((await tick())[0]).toBe('0');
  await expect(page.getByRole('status').locator(':visible')).toHaveText('The machine read "19 March". It was not sure. Press the date.');
  // The first stop is "Skip to content", then the header and the ways in, so walk to it.
  for (let i = 0; i < 12 && !(await press.evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(press).toBeFocused();
  await expect(page.locator('.mag-rim')).toHaveCSS('outline-style', 'solid');
  const before = await page.locator('.hero').evaluate((e) => e.getBoundingClientRect().height);
  await page.keyboard.press('Enter');
  await expect(press).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.note[role=status] > :visible')).toHaveText('Checked by a person: you. That step is what I build.');
  // The glass is gone, the date has a person's tick, and nothing on the screen has moved.
  await expect.poll(glass).toEqual(['0', '0']);
  await expect.poll(tick).toEqual(['1', '0px']);
  expect(await page.locator('.hero').evaluate((e) => e.getBoundingClientRect().height)).toBe(before);
  await page.keyboard.press('Space');
  await expect(press).toHaveAttribute('aria-pressed', 'false');
  // On a phone the person's line is longer than the machine's. The words under the form still stay where they are.
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 780 });
    const top = () => page.locator('.hero h1').evaluate((e) => e.getBoundingClientRect().top);
    const rest = await top();
    await press.click();
    await expect(page.locator('.note[role=status] > :visible')).toHaveText('Checked by a person: you. That step is what I build.');
    expect(await top(), `${width} px`).toBe(rest);
    await press.click();
  }
});

test('the lens shows the form larger, follows the pointer and goes back to the date', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const lens = page.locator('.mag-rim');
  const middle = (e: Element) => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const away = async (to: [number, number]) => { const at = await lens.evaluate(middle); return Math.hypot(at[0] - to[0], at[1] - to[1]); };
  const date = (await page.locator('button.lens .glass').evaluate(middle)) as [number, number];
  // It reads down the form once and stops at the date.
  await expect.poll(() => away(date)).toBeLessThan(60);
  const name = (await page.locator('.sheet > dl dd').first().evaluate(middle)) as [number, number];
  await page.mouse.move(...name);
  await expect.poll(() => away(name)).toBeLessThan(3);
  await page.mouse.move(100, 600);
  await expect.poll(() => away(date)).toBeLessThan(60);
  // What is under the lens is a copy for the eye: larger, out of reach and unknown to a screen reader.
  const copy = page.locator('.mag-copy');
  expect(await copy.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)).toBeGreaterThan(1.5);
  expect(await copy.evaluate((e: HTMLElement) => e.inert && !!e.closest('[aria-hidden="true"]'))).toBe(true);
  await expect(page.getByText('Order form. The patient is made up.').locator('visible=true')).toHaveCount(2);
  await expect(page.getByRole('status')).toHaveCount(1);
});

test('with reduced motion the checked state is there at once', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  await page.locator('button.lens').click();
  // Nothing waits and nothing takes time: the glass and the tick have no delay and no duration worth the name.
  for (const [part, pseudo] of [['.mag', ''], ['.mag-rim', ''], ['button.lens .tick path', '']]) {
    const [delay, duration] = await page.locator(part).evaluate((e, pseudo) => [getComputedStyle(e, pseudo || null).transitionDelay, getComputedStyle(e, pseudo || null).transitionDuration], pseudo);
    for (const value of [...delay.split(', '), ...duration.split(', ')]) expect(parseFloat(value), `${part}${pseudo}`).toBeLessThan(0.001);
  }
  await expect.poll(() => page.locator('.mag-rim').evaluate((e) => getComputedStyle(e).opacity)).toBe('0');
  await expect.poll(() => page.locator('button.lens .tick path').evaluate((e) => getComputedStyle(e).strokeDashoffset)).toBe('0px');
  await context.close();
});

test('after the press one "back" leaves the page', async ({ page }) => {
  await page.goto('/about/');
  await page.goto('/');
  await page.locator('button.lens').click();
  await expect(page.locator('.hero')).toHaveAttribute('data-ok', '');
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/about\/$/);
});

test('the first screen says who I am, shows both ways in and has one filled button, with or without JavaScript', async ({ page, browser }) => {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 780 }, { width: 360, height: 740 }]) {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(page.getByText('Full-stack software engineer in Lahore. Open to remote roles and relocation.')).toBeInViewport({ ratio: 1 });
    for (const name of [/^I have a process with paper or AI in it/, /^I'm hiring/]) await expect(page.locator('.doors').getByRole('link', { name }), `${size.width} px`).toBeInViewport({ ratio: 1 });
    expect(await page.getByText('part-time', { exact: true }).evaluate((e) => e.getClientRects().length)).toBe(1);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('.reach').getByRole('link', { name: 'Resume (PDF)', exact: true })).toBeInViewport({ ratio: 1 });
  // One filled button on the first screen. Email, LinkedIn and GitHub are in the last block.
  await expect(page.locator('.hero .btn')).toHaveText(["I'm hiring"]);
  await expect(page.locator('.hero a')).toHaveCount(3);
  for (const name of ['Message me on LinkedIn', 'See my code on GitHub']) await expect(page.locator('.person .acts').getByRole('link', { name })).toHaveCount(1);
  // The next part begins on the first screen, so it is plain that the page goes on.
  await expect(page.getByRole('heading', { name: 'What I built' })).toBeInViewport();
  const missing = await page.goto('/no-such-page/');
  expect(missing!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is not here.');
  await expect(page.getByRole('link', { name: 'home page' })).toHaveAttribute('href', '/');
  // Somebody who never presses the word, or cannot, has the whole page.
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 780 } });
  const plain = await context.newPage();
  await plain.goto('/');
  await expect(plain.locator('main h1')).toHaveText(SENTENCE);
  await expect(plain.locator('.doors a').first()).toHaveAttribute('href', '#contact');
  await expect(plain.locator('.doors a').last()).toHaveAttribute('href', '/paper-forms-to-data/');
  await expect(plain.locator('#contact')).toHaveCount(1);
  await expect(plain.locator('.proof')).toHaveCount(4);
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

test('the two marks describe a product, never the builder', async ({ page }) => {
  for (const p of pages) {
    await page.goto(p.path);
    // A mark stands beside what a product does. "I", "my" or "me" beside one would say who did the building.
    const marked = await page.locator('.m, .p').allInnerTexts();
    for (const text of marked) expect(text, p.path).not.toMatch(/\b(I|I'm|I've|my|me)\b/i);
    for (const text of marked) expect(text, p.path).toMatch(/^(Machine|Person) /);
    const article = p.path.startsWith('/writing/') && p.path !== '/writing/';
    if (article) {
      expect(marked, p.path).toEqual([]);
      await expect(page.locator('.made')).toHaveText('I use AI tools for code and text. What is described here was run, and the code is linked.');
    }
  }
  await page.goto('/about/');
  await expect(page.getByRole('main')).toContainText('I use AI tools for code and text.');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'The person is me.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'What I built' })).toBeVisible();
});

test('each of the four projects on the home page has a picture with a drop of glass on one field', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const rows = page.locator('.proof');
  await expect(rows).toHaveCount(4);
  for (const row of await rows.all()) {
    const img = row.locator('img');
    await expect(img).toHaveAttribute('loading', 'lazy');
    for (const attr of ['width', 'height', 'sizes', 'alt']) expect(await img.getAttribute(attr), attr).toBeTruthy();
    await expect(row.locator('.shot .pen')).toHaveCount(1);
  }
  // The page stays light when the phone is set to dark.
  const context = await browser.newContext({ colorScheme: 'dark', isMobile: true, hasTouch: true, viewport: { width: 390, height: 780 } });
  const phone = await context.newPage();
  await phone.goto('/');
  expect(await phone.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(253, 236, 229)');
  await context.close();
});

test('the demos of the lab portal, the report and the leave form respond', async ({ page }) => {
  await page.goto('/projects/clinical-lab-portal/');
  await page.getByRole('button', { name: 'Date 19 March' }).click();
  await expect(page.locator('[data-scan] .say')).toContainText('Found it');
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
  await expect(write).toHaveCount(2);
  for (const a of await write.all()) expect(await a.getAttribute('href')).toMatch(/^mailto:[^?]+\?subject=A%20paper%20form&body=What%20the%20form%20is/);
  // On a phone each row of a table is a small block with its labels.
  await page.setViewportSize({ width: 390, height: 780 });
  expect(await page.locator('.prose td[data-label]').first().evaluate((td) => getComputedStyle(td, '::before').content)).toContain('Fields');
  await page.goto('/');
  await page.getByRole('link', { name: /^I have a process with paper or AI in it/ }).click();
  await expect(page.locator('main h1')).toHaveText('From paper form to checked data');
});

test('a picture on the home page leads to the demo it shows, and one "back" returns to the same place', async ({ page }) => {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 780 }]) {
    await page.setViewportSize(size);
    await page.goto('/');
    const picture = page.locator('.proof .shot').nth(1);
    await picture.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => scrollY);
    await picture.click();
    await expect(page).toHaveURL(/\/projects\/four-eyes\/#try$/);
    // The demo begins on the screen, with nothing over its first line, and the next press works.
    const top = () => page.locator('#try').evaluate((e) => Math.round(e.getBoundingClientRect().top));
    await expect.poll(top, `${size.width} px`).toBeLessThan(size.height / 2);
    expect(await top(), `${size.width} px`).toBeGreaterThanOrEqual(0);
    await page.getByRole('button', { name: 'Approve' }).click();
    await expect(page.locator('[data-claim] .say')).toContainText('your own expense');
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before - 40);
    expect(await page.evaluate(() => scrollY)).toBeLessThan(before + 40);
  }
});

test('the lists read well: first lines level, the four projects first, and a phone gets the demo before the long text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/');
  expect((await page.locator('.list h2').allTextContents()).slice(0, 4)).toEqual(['Clinical-lab portal', 'Four Eyes', 'Spent Once', 'Client-reporting engine']);
  await page.goto('/');
  expect(await page.locator('.proof h3').allTextContents()).toEqual(['Clinical-lab portal', 'Four Eyes', 'Spent Once', 'Client-reporting engine']);
  // A title of two lines: the text beside it starts at the title's first line, not at its last.
  await page.goto('/writing/');
  for (const row of await page.locator('.list.big > div').all()) {
    const [title, text] = await Promise.all([row.locator('h2 a'), row.locator('p').first()].map((l) => l.evaluate((e) => e.getClientRects()[0].top)));
    expect(Math.abs(title - text)).toBeLessThan(24);
  }
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/projects/nexushq/');
  const y = async (s: string) => (await page.locator(s).first().boundingBox())!.y;
  expect(await y('#try')).toBeGreaterThan(await y('.glance'));
  expect(await y('#try')).toBeLessThan(await y('.cols .text'));
  expect(await y('.shots')).toBeGreaterThan(await y('.cols .text'));
});
