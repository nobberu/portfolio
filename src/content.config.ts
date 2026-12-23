import { defineCollection, z } from "astro:content";
import { file } from "astro/loaders";

const point = z.object({
  title: z.string(),
  text: z.string(),
});

const work = defineCollection({
  loader: file("src/content/work/case-studies.json"),
  schema: z.object({
    title: z.string(),
    project: z.string(),
    year: z.string(),
    role: z.string(),
    stack: z.array(z.string()),
    collaboration: z.string().optional(),
    repo: z.string().url(),
    deck: z.string(),
    summary: z.string(),
    facts: z.array(z.object({ label: z.string(), value: z.string() })),
    coverKey: z.string(),
    coverAlt: z.string(),
    coverCaption: z.string(),
    sections: z.array(
      z.object({
        heading: z.string(),
        body: z.array(z.string()).default([]),
        points: z.array(point).default([]),
      }),
    ),
    gallery: z
      .array(
        z.object({
          imageKey: z.string(),
          alt: z.string(),
          caption: z.string(),
        }),
      )
      .default([]),
    next: z.string(),
    nextNote: z.string(),
  }),
});

export const collections = { work };
