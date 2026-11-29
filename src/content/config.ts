import { defineCollection, z } from 'astro:content';

const blogCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    slug: z.string().optional(),
    date: z.string(),
    excerpt: z.string().optional(),
    author: z.string().default('Shamim Hair Wig Expert')
  })
});

export const collections = {
  blog: blogCollection
};
