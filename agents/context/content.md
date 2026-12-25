# Content

- Always use the full, capitalized product name **Design Studio** in public
  copy, including setup prompts and Agent descriptions. Use **Design Studios**
  for the plural. Do not shorten the product name to “studio.” Preserve literal
  source paths, commands, and upstream system names where required.

## Design Studio installation and publishing

- Use “agent harness” for the environment where someone works with their coding agent.
- The starter repository owns the [installation guide](https://github.com/itspatmorgan/design-studio/blob/main/src/platform/context/installing.md). Link to that guide rather than maintaining separate installation methods on the landing page.
- Keep plugins out of the current launch flow. Agent harness logos are examples, not plugin installation choices.
- Present installation and optional publishing as distinct steps in one setup flow: Design Studio builds a static website; the person's agent helps configure their chosen host using the Design Studio [publishing guide](https://github.com/itspatmorgan/design-studio/blob/main/src/platform/context/publishing.md).
- Use Vercel, Netlify, and Cloudflare as hosting examples, while making clear that other static-site hosts work too.
- Keep the Human page and `/design-studio/agent.txt` aligned about installation, repository ownership, updates, and publishing.

## Public Terminology

- Use "Work", not "Projects" or "Experience", for the public portfolio/career section.
- Use "Writing", not "Blog".
- Use "Studio" for Patrick's own Design Studio and the explorations shown from it, not "Lab" or "Tools".
- Use "Kind Words", not "Commendations" or "Testimonials".

The internal content collection for Work is still named `projects`; do not
rename it casually.

## Work

The four case studies are told on Work, each a row of its slides at
`/work#<slug>` (their long pages were retired on 2026-12-22 and redirect there).
Their words come from `src/site/_data/case-studies.ts` and their demos from
`src/site/_data/decks.tsx`, both from the studio's itspatmorgan.com prototype: change a
case study in the studio, then pull it here.

## Writing

Writing lives in `src/content/writing/*.md`.

Common frontmatter:

```yaml
title: "Article Title"
description: "Short description"
publishedDate: 2026-02-22
categories: ["Category"]
theme: "AI"
tags: ["tag1", "tag2"]
visual: { version: 2, pattern: contours, seed: 44 }  # written by generate-writing-art
image: "/images/writing/article-slug/feature.jpg"
canonicalUrl: "https://www.unknownarts.com/p/article-slug"
draft: false
```

Writing can be synced from the local Obsidian vault with `pnpm sync-writing`.
The website owns `theme`, `visual`, and generated `image` frontmatter for
writing. Obsidian sync preserves those fields.

Use `theme` for broad reader-facing grouping, such as `AI`, `Design`, `Systems
Thinking`, or `Creative Practice`. Use `tags` for lower-level metadata.

## Linking Design Studio

When copy names Design Studio as the product (such as "built with Design
Studio"), link the product page, `/design-studio`. Link the case study,
`/work/design-studio`, only when pointing at the story of making it.
