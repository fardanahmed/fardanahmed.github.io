# fardanahmed.github.io

My portfolio site: static pages built with Astro. Each project page has a small demo you can try to break.

Two colours have one meaning each on every page: teal is what a machine did, red is what a person did. The marks describe what a product does, never how it was built.

Articles are Markdown files in `src/content/writing/`. Each one needs a share picture at `public/og/writing-<file name>.png`; the tests fail without it.

The pictures of the demos on the home page are made by `node tools/proof-shots.mjs <address of the served site>`. It prints where the marked field stands, for `picture.field` in `src/data/projects.ts`.

```bash
npm install
npm run dev       # http://localhost:4321
npm run check     # types in .astro files
npm run build     # static output in dist/
npm test          # Playwright: axe on every page, search tags, links, every screen width, the form rules
```

Every push to `main` runs the checks. If they pass, the site is published to GitHub Pages.

## License

MIT.
