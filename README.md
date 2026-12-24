# fardanahmed.github.io

My portfolio site: static pages built with Astro, and a three.js leave form on the home page that you can try to break. The form follows the same rules as [Spent Once](https://github.com/fardanahmed/spent-once).

Articles are Markdown files in `src/content/writing/`. Each one needs a share picture at `public/og/writing-<file name>.png`; the tests fail without it.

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
