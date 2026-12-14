import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { patterns } from "@itspatmorgan/kit/pattern-engine";

// The words on a case study page (src/pages/work/<id>.astro). The page places the visuals and the
// order of slides; this holds what they say.
const caseStudy = z.object({
  company: z.object({ name: z.string(), logo: z.string() }),
  subline: z.string(),
  // The search and share description, when it differs from the subline.
  shareDescription: z.string().optional(),
  shareImage: z.string(),
  brief: z.object({ when: z.string(), role: z.string(), team: z.string(), outcome: z.string() }),
  slides: z.record(z.string(), z.object({ title: z.string(), line: z.string().optional() })),
});

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    type: z.enum(["professional", "experiment"]),
    description: z.string(),
    skills: z.array(z.string()),
    // Optional for a case study whose cards show its live demo instead (see ProjectDemo).
    thumbnail: z.string().optional(),
    thumbnailDark: z.string().optional(),
    thumbnailWide: z.string().optional(),
    thumbnailWideDark: z.string().optional(),
    heroImage: z.string().optional(),
    sortOrder: z.number(),
    draft: z.boolean().default(false),
    // The project card summary on the homepage; the Work page uses `description`.
    summary: z.string().optional(),
    caseStudy: caseStudy.optional(),
  }),
});

// An article's art: a pattern from the kit's pattern engine, its seed, and any settings changed from their designed
// value (see packages/kit/src/pattern-engine/visual.ts). Article pages draw it live; share images are its still.
const visualSetting = z.number().optional();
const writingVisual = z.object({
  version: z.literal(2),
  pattern: z.enum(patterns.map((pattern) => pattern.id) as [string, ...string[]]),
  seed: z.number().int().min(1),
  settings: z
    .object({ scale: visualSetting, detail: visualSetting, weight: visualSetting, ink: visualSetting, speed: visualSetting, grain: visualSetting })
    .strict()
    .optional(),
});

const writing = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/writing" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishedDate: z.coerce.date(),
    categories: z.array(z.string()).default([]),
    theme: z.string().optional(),
    tags: z.array(z.string()).default([]),
    visual: writingVisual.optional(),
    image: z.string().optional(),
    canonicalUrl: z.url().optional(),
    // A piece first published in someone else's newsletter (an interview) and cross-posted to
    // Unknown Arts. Its canonicalUrl is the original.
    crossPost: z
      .object({
        publication: z.string(),
        author: z.string(),
        url: z.url(),
        unknownArtsUrl: z.url().optional(),
      })
      .optional(),
    draft: z.boolean().default(false),
    // Hand-picked articles, the homepage's entry point into the writing. Every article is on the
    // Writing page; the rest of the back catalogue comes in with `sync-writing --archive`.
    featured: z.boolean().default(false),
  }),
});

export const collections = { projects, writing };
