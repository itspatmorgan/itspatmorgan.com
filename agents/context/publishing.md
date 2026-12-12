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
- Untargeted `pnpm sync-writing` re-syncs every article. It's maintenance, not
  publishing; preview it with `node scripts/sync-writing.mjs --dry-run`.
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
- Every article has one of the five themes, which picks its art's pattern, so
  the index shows all five. Give a newly imported article its theme before
  generating art; without one it falls back to the default flow field. The
  slug varies the pattern's settings within its theme's ranges, so articles on
  one topic look related but not alike.
- An issue with no description borrows its opening sentence.
- Existing files are kept unless `--overwrite` is given, and featured articles
  are never replaced by an archive copy.
- Featuring an archive article: set `website: true` in the vault, then run the
  targeted sync with `--overwrite`.

## Editorial art

`pnpm generate:writing-art` makes a deterministic 1200x630 feature image at
`public/images/writing/<slug>/feature.jpg` and writes the article's `visual`
metadata and `image` path. It doesn't overwrite existing visual decisions unless
asked:

```bash
node scripts/generate-writing-art.mjs --slug article-slug --dry-run
node scripts/generate-writing-art.mjs --overwrite-visual
node scripts/generate-writing-art.mjs --overwrite-image
```

Keep the visual schema stable before adding new variants.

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
