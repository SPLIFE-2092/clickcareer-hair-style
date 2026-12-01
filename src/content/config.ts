import { defineCollection, z } from 'astro:content';

const blogCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    slug: z.string().optional(),
    date: z.string(),
    excerpt: z.string().optional(),
    author: z.string().default('Editorial Team')
  })
});

export const collections = {
  blog: blogCollection
};
