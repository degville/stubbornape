import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { TAG_IDS } from './data/tags';
import { VERDICT_RATINGS } from './utils/verdict';

const members = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/members' }),
  schema: z.object({
    handle: z.string(),
    name: z.string(),
    joined: z.string(),
    role: z.string(),
    sig: z.string(),
  }),
});

const areas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/areas' }),
  schema: z.object({
    code: z.string(),
    title: z.string(),
    description: z.string(),
    order: z.number(),
  }),
});

const topics = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/topics' }),
  schema: z.object({
    msgId: z.number(),
    title: z.string(),
    excerpt: z.string().optional(),
    category: z.string().optional(),
    projectUrl: z.string().url().optional(),
    edition: z.number().optional(),
    lead: z.boolean().optional(),
    art: z.string().optional(),
    author: reference('members'),
    area: reference('areas'),
    tags: z.array(z.enum(TAG_IDS)).min(1).max(4),
    verdict: z
      .object({
        rating: z.enum(VERDICT_RATINGS),
        note: z.string().optional(),
      })
      .optional(),
    publishedAt: z.string(),
    updatedAt: z.string().optional(),
    inResponseTo: z.number().optional(),
    replies: z
      .array(
        z.object({
          from: z.string(),
          date: z.string(),
          body: z.string(),
        })
      )
      .optional(),
  }),
});

const editions = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/editions' }),
  schema: z.object({
    edition: z.number(),
    title: z.string(),
    deliveredAt: z.string(),
  }),
});

const letters = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/letters' }),
  schema: z.object({
    letterId: z.number(),
    subject: z.string(),
    from: z.string(),
    location: z.string().optional(),
    receivedAt: z.string(),
    publishedAt: z.string().optional(),
    inResponseTo: z.number().optional(),
    reply: z
      .object({
        by: z.string(),
        body: z.string(),
      })
      .optional(),
  }),
});

export const collections = { members, areas, topics, editions, letters };
