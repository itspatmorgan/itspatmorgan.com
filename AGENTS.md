# AGENTS.md

Patrick Morgan's portfolio and publishing site, itspatmorgan.com: a static Astro 7
site on Cloudflare Workers. The repository is public and is part of the work, so
treat it as production.

The site is designed in Patrick's studio and assembled here: its parts come from
UADS, installed at a pinned commit, and its pages from the studio's itspatmorgan.com
prototype. Change a design there, then bring it here. Read
[architecture](agents/context/architecture.md) before changing anything visitors see.

## Commands

```bash
pnpm dev          # localhost:4321
pnpm check        # type check
pnpm test         # script tests and the agent docs check
pnpm build        # writes dist/ (never edit dist/ by hand)
pnpm check:site   # after a build: links, titles, descriptions, share images
pnpm image <file>  # resize a new image and save it as WebP (share cards stay JPG)
pnpm essay <text.md>   # add a finished essay from its text (use publish-article)
pnpm generate:writing-art --slug <slug>   # an essay's art and share image
pnpm studio:pull   # bring the itspatmorgan.com prototype's pages into src/site
pnpm studio:essays # give the studio the site's essays
```

Node 24 is pinned in `.mise.toml`, and pnpm 12 there and in `package.json` (pnpm 12 installs UADS's inner packages from GitHub).

## Before you start

- For anything visitors see, read [audience](agents/audience.md) and the
  [design principles](agents/principles/design.md). For everything else, the
  [engineering principles](agents/principles/engineering.md).
- Run `git status`. Build on changes you find; never revert them.
- If a skill below fits the task, use it. Read the [context](agents/context/)
  file for the area the task touches.

## Rules for every task

- No plans, QA notes, screenshots or scratch files in the repository.
- Use UADS before inventing, and add to it in the studio, not here. Never copy a
  UADS part into the site to change it.
- Light and dark, phones at 390px and reduced motion are all first-class.
- Sentence case. No all-caps labels or eyebrows.
- Essays live in `src/content/writing`; a page's words live in its file in `src/site/`, as in the prototype.
- Show real product, never stand-ins. Never invent metrics, quotes or dates.
- No "hire me" or availability language.
- `@/` imports. Add a library only when it clearly removes more work than it adds.

## Done means

- `pnpm check`, `pnpm test`, `pnpm build` and `pnpm check:site` pass.
- A visible change is reviewed before Patrick sees it: run the review-change
  loop (review, fix, repeat until clean, three rounds at most), then send him
  the preview link, before and after shots, and only what you couldn't settle.
- A change visitors can't see can merge when checks are green. Anything visible
  waits for Patrick.
- Before closing, run wrap-up: every correction Patrick made becomes a rule, and
  a check where one can run.

## Skills

Skills live in `agents/skills/` and load automatically through `.claude/skills`
and `.agents/skills`.

| When the task is | Use |
| --- | --- |
| Publishing an Unknown Arts article | `publish-article` |
| Checking a change before Patrick sees it, or reviewing an area for cleanup | `review-change` |
| Finishing a piece of work | `wrap-up` |

How the agent docs are organized, and where a new rule goes:
[agents/README.md](agents/README.md).
