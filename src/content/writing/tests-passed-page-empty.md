---
title: All 144 tests passed and the page was empty
description: An npm override cleared an audit warning and emptied the API docs page. No test saw it. What the one docs test checked, and what a test has to look at.
date: 2026-12-24
project: recite-right
---

On 24 December 2026 I pinned one package inside another to clear a security warning. The warning went away and all 144 tests passed. The API docs page had no routes on it.

This article shows the pin, why nothing failed, and the test that would have caught it. The project is [Recite Right](https://github.com/fardanahmed/recite-right), an Express API. It is a fork of an open-source starter, [node-express-boilerplate](https://github.com/hagopj13/node-express-boilerplate), and the docs page comes from that starter. In 2025 I added quizzes written by Gemini.

## The pin

The packages were old. `npm audit` listed 37 known vulnerabilities in production packages, and 5 of them were critical. Most went away with newer versions. The last three, all moderate, sat inside `swagger-jsdoc`, the tool that builds the docs page from comments in the route files. They were about `glob` and `minimatch`, two packages it uses to find those files.

`swagger-jsdoc` was already on its newest version, 6.3.0, so there was nothing to upgrade to. I forced a newer `minimatch` into it:

```json
"overrides": {
  "swagger-jsdoc": {
    "minimatch": "11.0.22"
  }
}
```

[The commit with the pin](https://github.com/fardanahmed/recite-right/pull/3/commits/a46f910bc0b4b9e73aac654b8ddb3dbd86acd3e6)

An override tells npm to install that version there, whatever the parent package asked for. The warnings about `minimatch` were gone after it and the test run was green.

## What broke

`swagger-jsdoc` 6.3.0 finds the route files with a package called `glob`, version 11.1.0. That `glob` asks for `minimatch` version 10. I had given it version 11.

The app did not crash. `glob` loaded and ran without an error, and it found no files:

```js
glob.sync('src/routes/v1/*.js')   // []
```

The folder has seven files that match. An empty list is a valid answer from a file search, so `swagger-jsdoc` raised no error either. It built a document with `"paths": {}`, and Swagger UI drew a page with a title and nothing under it. On the current version the same call builds 17 routes.

## Why 144 tests said nothing

The project had one test for the docs:

```js
test('should return 404 when running in production', async () => {
  config.env = 'production';
  await request(app).get('/v1/docs').send().expect(httpStatus.NOT_FOUND);
  config.env = process.env.NODE_ENV;
});
```

[tests/integration/docs.test.js, lines 10 to 14](https://github.com/fardanahmed/recite-right/blob/ec1ce75b85846ef0995abebbed17d3c8b682c2cc/tests/integration/docs.test.js#L10-L14)

It checks that the page is hidden in production. No test asked what is on the page when it is shown.

The other tests could not notice. The docs route is mounted only in development, and the tests run in another mode. The file search still ran every time the app loaded, and every time it returned an empty list without an error. A test can only fail on something it looks at, and no test looked at this.

A test for status 200 would have passed as well. The empty page answers 200.

## The fix

The pin moved one level up. I now override `glob` as a whole, so it arrives with the `minimatch` it was written for:

```json
"overrides": {
  "swagger-jsdoc": {
    "glob": "15.0.10"
  }
}
```

[package.json, lines 95 to 99](https://github.com/fardanahmed/recite-right/blob/ec1ce75b85846ef0995abebbed17d3c8b682c2cc/package.json#L95-L99)

With that, `npm audit` finds no vulnerabilities in production packages, and the page has its routes back. The fix was committed four minutes after the pin, before the pull request was merged.

The same commit added the test that was missing:

```js
test('should list the routes, not an empty page', async () => {
  const docs = express().use('/v1/docs', docsRoute);
  await request(docs).get('/v1/docs/').send().expect(httpStatus.OK);
  const res = await request(docs).get('/v1/docs/swagger-ui-init.js').send();
  expect(res.text).toContain('"/v1/quiz"');
  expect(res.text).toContain('"/v1/surah/get-surah/{surahId}"');
});
```

[tests/integration/docs.test.js, lines 16 to 22](https://github.com/fardanahmed/recite-right/blob/ec1ce75b85846ef0995abebbed17d3c8b682c2cc/tests/integration/docs.test.js#L16-L22)

It mounts the docs route by itself, because the app hides it outside development. Then it reads the script that Swagger UI loads its data from, and looks for two routes by name. With the first pin in place, this test fails.

## What a test has to look at

- Look at content, not at the status code. Pick one thing you know must be on the page and search for it by name.
- Be careful with any code that collects files or rows and then builds something from them. Docs pages, sitemaps, feeds and menus all work this way, and an empty result looks like success to them. Test for one item you know is there.
- Before you override a package, read which version its parent asks for. `npm ls minimatch` shows the tree. If the version you want is outside that range, override the parent.
- After `npm audit` reaches zero, run the feature that the patched package serves. The audit only tells you which versions are installed.
- When a fault gets past the tests, add the test first and watch it fail. Then apply the fix.

Recite Right has more than 150 tests now. The tests for sign-in and users come from the starter. The ones for quizzes, search, surah text and the routes on the docs page were added in this project. Nobody uses it yet. [The code](https://github.com/fardanahmed/recite-right) is on GitHub.
