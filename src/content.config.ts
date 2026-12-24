import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  writing: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/writing' }),
    schema: z.object({
      title: z.string().max(45),
      // Same limits the tests hold every page to.
      description: z.string().min(101).max(160),
      date: z.coerce.date(),
      // A slug from src/data/projects.ts, or the repository name of a smaller project.
      project: z.string(),
    }),
  }),
};
