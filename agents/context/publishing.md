# Publishing

Writing holds every Unknown Arts essay, one Markdown file each in
`src/content/writing/`. Patrick drafts in Notion and sends the newsletter from
Substack. The `publish-article` skill then brings the finished essay here. From
then on the file here is the original: edit it here, and never copy over it
from Notion. The Obsidian vault is only an archive and plays no part.

Substack stays each essay's canonical address, so `canonicalUrl` points at
unknownarts.com.

## Adding an essay

`pnpm essay` takes the essay's text as a Markdown file:

```bash
pnpm essay <text.md> --title "Title" --description "One line" --date 2026-01-31 --theme AI --url https://www.unknownarts.com/p/title
```

It turns Notion's markup into Markdown, points links to other issues at their
copy here, saves the pictures beside the essay's art, writes the file and draws
the art. It stops on markup the site can't set, a missing picture or a missing
detail, and never replaces an essay that's already here.

- `--theme` is one of AI, Design, Systems Thinking, Creative Practice or
  Career. It picks the family of patterns the art comes from. Notion's themes
  are a different list.
- `--tags "one, two"` for finer metadata.
- `--featured` puts it under Featured on the Writing page. Those are Patrick's
  picks, so ask.

The file's details, all checked by `src/content.config.ts`:

```yaml
title: "Article Title"
description: "Short description"
publishedDate: 2026-02-22
theme: "AI"
tags: ["tag1", "tag2"]
visual: { version: 2, pattern: contours, seed: 44 }  # written by generate:writing-art
image: "/images/writing/article-slug/feature.jpg"
canonicalUrl: "https://www.unknownarts.com/p/article-slug"
featured: true  # only Patrick's picks
```

## Editorial art

Article art is drawn by UADS's pattern engine. An article's `visual` names
its pattern, seed and any settings changed from their designed values; the page
draws it live, following light and dark, and its caption links to Pattern
Engine in Studio with the article's art loaded.

`pnpm generate:writing-art` gives articles without art their theme's default
and draws each share image, the art's dark still, at
`public/images/writing/<slug>/feature.jpg`, in headless Chromium with the same
WebGL code. It needs Playwright's Chromium once (`pnpm exec playwright install
chromium`, or `CHROMIUM_PATH` pointing at a Chromium binary).

To change one article's art: tune it in Pattern Engine (the link under the
art), copy its frontmatter into the article, then redraw its share image with
`pnpm generate:writing-art --slug <slug>`.

## Cross-posts

An interview first published in someone else's newsletter and cross-posted to
Unknown Arts carries `crossPost` (publication, author, original `url`,
`unknownArtsUrl`), and its `canonicalUrl` is the original. Its description says
it's an interview and with whom; the article ends with "First published in
<publication>, <author>'s newsletter, and cross-posted to Unknown Arts." Trim
the host's own promotions (events, courses, sign-offs).
