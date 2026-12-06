import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// 每篇文章一个目录：src/content/articles/<slug>/index.md
// 目录名即文章 URL：/articles/<slug>/
const articles = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    published: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { articles };
