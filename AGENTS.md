# AGENTS.md

Patrick Morgan's site, itspatmorgan.com: a static Astro 7 site on Cloudflare
Workers. This repository does one job, publishing the site reliably, and holds
only what that needs. It's public, so treat it as production.

Nobody designs here. How the site looks, reads and moves is decided in
[Patrick's studio](https://github.com/itspatmorgan/pm-studio), then brought over.
[Architecture](agents/context/architecture.md) explains how the two fit together.

## Where a change goes

| To change | Go to |
| --- | --- |
| A page's design or words, a demo, a share card | The studio, then the `bring-design-over` skill. Its [guide to the site](https://github.com/itspatmorgan/pm-studio/blob/main/src/systems/uads/context/site.md) covers audience, wording and names |
| An essay | Its file in `src/content/writing`. A new one comes from Notion with the `publish-article` skill |
| Addresses, titles, descriptions, redirects, the feed, hosting, checks | Here |

## Commands

```bash
pnpm dev          # localhost:4321
pnpm check        # type check
pnpm test         # script tests, the agent docs, and that pages match the studio's
pnpm build        # writes dist/ (never edit dist/ by hand)
pnpm check:site   # after a build: links, titles, descriptions, share images
pnpm studio:pull  # bring UADS and the pages over from pm-studio's newest commit
pnpm studio:essays # give a studio checkout the site's essays
pnpm essay <text.md>   # add a finished essay from its text
pnpm generate:writing-art --slug <slug>   # an essay's art and share image
pnpm image <file>  # resize a new image and save it as WebP (share cards stay JPG)
```

Node 24 and pnpm 12 are pinned in `.mise.toml` (pnpm 12 installs UADS's inner packages from GitHub).

## Rules for every task

- Stay a simple static site: no backend, and a new library only when it clearly removes more work than it adds.
- Run `git status` first. Build on changes you find; never revert them.
- Never edit a page the studio owns in `src/site`, or copy a UADS part here to change it. The tests catch it.
- Never invent a number, quote or date.
- Use `@/` imports.
- No plans, QA notes, screenshots or scratch files in the repository.

## Done means

- `pnpm check`, `pnpm test`, `pnpm build` and `pnpm check:site` pass.
- Anything visitors would notice waits for Patrick, with a preview link and before and after sheets.
- A change visitors can't see can merge when checks are green and the built pages match the live site's.

## Skills

They live in `agents/skills/` and load through `.claude/skills` and `.agents/skills`.

| When the task is | Use |
| --- | --- |
| Taking a finished design from the studio live | `bring-design-over` |
| Publishing or changing an Unknown Arts essay | `publish-article` |

For more, read [images and share cards](agents/context/assets.md),
[essays](agents/context/publishing.md) and
[hosting, dependencies and automation](agents/context/deployment.md).
