import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const lessons = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/lessons' }),
  schema: z.object({
    title: z.string(), // বাংলা শিরোনাম
    titleAr: z.string(), // আরবি শিরোনাম
    module: z.number().int().min(1).max(10),
    section: z.enum(['nahw', 'sarf', 'imla']),
    order: z.number().default(0), // মডিউলের ভেতরে ক্রম
    bookPage: z.string(), // যেমন "১১–১২"
    source: z.string().optional(), // যেমন "হাতে-লেখা ইলমুস সরফ নোট"
    status: z.enum(['খসড়া', 'যাচাইকৃত']).default('খসড়া'),
    summary: z.string().optional(),
    quiz: z
      .array(
        z.object({
          q: z.string(),
          options: z.array(z.string()).min(2),
          answer: z.number().int().min(0), // সঠিক উত্তরের ক্রমিক নম্বর, ০ থেকে শুরু
          explain: z.string().optional(),
        }),
      )
      .default([]),
  }),
});

export const collections = { lessons };
