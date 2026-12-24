import { readdirSync, readFileSync } from 'node:fs';

// Every article file with its title and date. A later date means: not on the site yet.
export const articles = readdirSync('src/content/writing').filter((f) => f.endsWith('.md')).map((f) => {
  const text = readFileSync(`src/content/writing/${f}`, 'utf8');
  return {
    path: `/writing/${f.replace(/\.md$/, '')}/`,
    h1: text.match(/^title: (.+)$/m)![1],
    out: Date.parse(text.match(/^date: (\d{4}-\d\d-\d\d)$/m)![1]) <= Date.now(),
  };
});
export const published = articles.filter((a) => a.out);
