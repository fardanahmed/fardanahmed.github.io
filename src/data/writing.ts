import { getCollection } from 'astro:content';
import { projects, smaller } from './projects';

export const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Newest first. Each article is about one project: a page on this site, or a repository.
// An article with a later date stays out of a real build until that day. The weekly run in ci.yml brings it in.
export async function articles() {
  const base = import.meta.env.BASE_URL;
  return (await getCollection('writing', (a) => import.meta.env.DEV || a.data.date.getTime() <= Date.now()))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
    .map((a) => {
      const page = projects.find((p) => p.slug === a.data.project);
      const repo = smaller.find((s) => s.href?.endsWith(`/${a.data.project}`));
      if (!page && !repo) throw new Error(`${a.id}: no project called ${a.data.project}`);
      return {
        ...a,
        path: `${base}writing/${a.id}/`,
        image: `/og/writing-${a.id}.png`,
        about: page ? { name: page.name, href: `${base}projects/${page.slug}/` } : { name: repo!.name, href: repo!.href! },
      };
    });
}
