# Publishing

Writing on the site holds every Unknown Arts article, one per unique piece.
Articles synced with `website: true` are featured (`featured: true`): the
homepage shows the newest of those as its entry point. Obsidian owns each
article's body; the website owns its `theme`, `visual` and generated `image`.
The `publish-article` skill runs the normal workflow. Substack stays the
official archive of every send, so every copy here keeps its `canonicalUrl` pointing at unknownarts.com.

## Writing sync

The normal path is targeted: one article per run.

```bash
pnpm sync-writing -- --title "Article Title" --theme AI --with-art --dry-run
pnpm sync-writing -- --title "Article Title" --theme AI --with-art
```

- Use `--slug article-slug` instead of `--title` when easier. Targeted sync
  won't overwrite an existing article unless you pass `--overwrite`, and even
  then it keeps the website-owned fields.
- Only notes with `website: true` sync. The script strips Obsidian-only fields,
  slugifies the title, removes newsletter boilerplate and writes
  `src/content/writing/<slug>.md`.
- The vault is on Patrick's computer, so a cloud session can't run this. Set
  `OBSIDIAN_VAULT` in the shell or in an untracked `.env.local` (see
  `.env.example`). The script reads `10 Writing/03 Published/`, falling back to
  `Newsletters/`. `OBSIDIAN_NEWSLETTERS_DIR` names an exact source folder and
  wins over the vault root. Shell values win over `.env.local`.
- Untargeted `pnpm sync-writing` adds `website: true` articles the site doesn't
  have yet and keeps the ones it has, since those are edited here after they
  land (tags, links, what the homepage features). To bring one up to date with
  the vault on purpose, sync it by `--title` or `--slug` with `--overwrite`.
- Source notes can start with a blank line before the H1; the article's only
  H1 comes from `WritingLayout`.
- Articles may have no `image`.

## Archive

The vault's `Newsletters/` folder holds one note per unique article; superseded
sends sit in `Archive/Newsletters/` with `supersededBy`. Every note without
`website: true` comes over as an archive copy:

```bash
node scripts/sync-writing.mjs --archive --dry-run
node scripts/sync-writing.mjs --archive
```

- Archive copies aren't featured: they're on the Writing page with everything
  else, never on the homepage.
- Substack's header art, banners, embeds, subscribe asks and audio are
  dropped. Images inside the story come over as WebP beside the article;
  2022-era ones in Substack's retired bucket can only be fetched from Patrick's
  machine, through Substack's CDN. Links to other issues are rewritten to their
  site copy, through `supersededBy` for old sends. Feature art comes from
  `generate-writing-art.mjs`, as for featured articles.
- Every article has one of the five themes, which picks the family of patterns
  its art comes from. Give a newly imported article its theme before
  generating art; without one it draws from Creative Practice's family. The
  slug picks the family member and the seed, so articles on one topic look
  related but not alike.
- An issue with no description borrows its opening sentence.
- Existing files are kept unless `--overwrite` is given, and featured articles
  are never replaced by an archive copy.
- Featuring an archive article: set `website: true` in the vault, then run the
  targeted sync with `--overwrite`.

## Editorial art

Article art is drawn by the kit's pattern engine. An article's `visual` names
its pattern, seed and any settings changed from their designed values; the page
draws it live, following light and dark, and its caption links to Pattern
Engine in Studio with the article's art loaded. The pattern families per theme
are `themeFamilies` in UADS's `kit/src/pattern-engine/visual.ts`.

`pnpm generate:writing-art` gives articles without art their theme's default
and draws each share image, the art's dark still, at
`public/images/writing/<slug>/feature.jpg`, in headless Chromium with the same
WebGL code. It needs Playwright's Chromium once (`pnpm exec playwright install
chromium`, or `CHROMIUM_PATH` pointing at a Chromium binary). It keeps art
already chosen unless asked:

```bash
node scripts/generate-writing-art.mjs --slug article-slug --dry-run
node scripts/generate-writing-art.mjs --overwrite-visual
node scripts/generate-writing-art.mjs --overwrite-image
```

To change one article's art: tune it in Pattern Engine (the link under the
art), copy its frontmatter into the article, then redraw its share image with
`node scripts/generate-writing-art.mjs --slug article-slug`; a targeted run
always redraws the image.

## Themes

Use `theme` for broad reader-facing groups (AI, Design, Systems Thinking,
Creative Practice, Career) and `tags` for finer metadata. Frontmatter is in
`content.md`.

## Cross-posts

An interview first published in someone else's newsletter and cross-posted to
Unknown Arts carries `crossPost` (publication, author, original `url`,
`unknownArtsUrl`) in the vault, and its `canonicalUrl` is the original. Its
description says it's an interview and with whom, so the Writing index shows
it; the article ends with "First published in <publication>, <author>'s
newsletter, and cross-posted to Unknown Arts." Trim the host's own promotions
(events, courses, sign-offs) from the body in the vault.
