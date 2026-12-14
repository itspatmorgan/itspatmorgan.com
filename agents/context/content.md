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

Work entries live in `src/content/projects/*.md`. Each live case study has its
own page, `src/pages/work/<slug>.astro`, which places the visuals; the entry
holds the words. An entry with no page does not render. Start a new case study
with `pnpm new case-study <slug> "Title"`: it writes the entry with
`draft: true` (hidden from Work and the homepage, and not indexed), the page,
a product stylesheet and one scene, with a TODO in every placeholder. A test
fails if a published entry still has a TODO.

Common frontmatter:

```yaml
title: "Project Title"          # also the case study headline
type: "professional"
description: "Short description" # the Work page card
skills: ["Skill 1", "Skill 2"]
sortOrder: 1
draft: false
summary: "Homepage card line"    # optional; falls back to description
caseStudy:
  company: { name: "Company", logo: "/images/logos/square-company.svg" }
  subline: "One line under the headline"
  shareDescription: "Search and share text, when it differs from the subline"
  shareImage: "/images/share/work-slug.jpg"
  brief: { when: "2024", role: "Role", team: "Team", outcome: "Outcome" }
  slides:
    problem:
      title: "Slide headline"
      line: "Optional one line under it"
```

The page renders a slide with `<Slide {...slide('problem')}>`; a slide id the
entry lacks fails the build. Thumbnails (`thumbnail`, `thumbnailDark`,
`thumbnailWide`, `thumbnailWideDark`) are optional, for a card without a live
visual. Drafts that need embeds can use MDX.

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

## Studio

Design work and explorations are made in Patrick's own Design Studio
(studio.itspatmorgan.com, the `itspatmorgan/pm-studio` repository), not on the
site. Use these words for it, in docs, code and conversation:

- **Visuals:** what Patrick makes in Studio's Visuals section.
- **Featured:** the visuals he pins to Studio's front page board.
- **Studio feed:** the nav item, homepage section and `/studio` page title, in
  sentence case. The site's selection from Studio: the featured visuals, in
  board order, less any a case study already shows (Work rolls those up). The
  homepage section shows the first three; `/studio` is a one-column feed of
  them all. Each item is the visual, its title and line, one more line (the
  featured summary) and "Open in Studio ↗".
- **Sync the Studio feed:** `pnpm sync:studio`, which writes
  `src/data/studio-feed.json` and draws a light and dark still of each visual
  from Studio's own view page into `public/studio/`.

To add to the feed, feature a visual in Studio and sync. The site draws a
visual live instead of its stills when `drawings` in `src/data/studio-feed.ts`
names it. Let the visuals carry it: no intro lines or extra links inside
homepage sections, and no more text per item than a visitor needs to read the
picture.

"Studio" is Patrick's space; "Design Studio" is the product it runs on. Keep
them apart in copy: say "my own Design Studio" or "built with Design Studio",
never "Design Studio" for his space alone.


## Linking Design Studio

When copy names Design Studio as the product (such as "built with Design
Studio"), link the product page, `/design-studio`. Link the case study,
`/work/design-studio`, only when pointing at the story of making it.
