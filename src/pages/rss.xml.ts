import type { APIRoute } from 'astro';
import { articles } from '../data/writing';

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

// Written by hand: three fields per article do not need a package.
export const GET: APIRoute = async ({ site }) => {
  const at = (path: string) => new URL(path, site).href;
  const items = (await articles()).map((a) => `
    <item>
      <title>${esc(a.data.title)}</title>
      <link>${at(a.path)}</link>
      <guid>${at(a.path)}</guid>
      <pubDate>${a.data.date.toUTCString()}</pubDate>
      <description>${esc(a.data.description)}</description>
    </item>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Writing by Fardan Ahmed Khan</title>
    <link>${at(`${import.meta.env.BASE_URL}writing/`)}</link>
    <description>Articles about faults in my own code, with the fix and the test.</description>
    <language>en</language>
    <atom:link href="${at(`${import.meta.env.BASE_URL}rss.xml`)}" rel="self" type="application/rss+xml" />${items.join('')}
  </channel>
</rss>
`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
