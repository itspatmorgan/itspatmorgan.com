# Architecture

How the site fits together and where each thing lives. Content rules are in
`content.md`; build and hosting are in `deployment.md`.

## Designed in the studio, assembled here

The site's design lives in Patrick's studio (the `pm-studio` repository, at
studio.itspatmorgan.com), not here:

- **UADS**, the Unknown Arts Design System ([UADS's folder](https://github.com/itspatmorgan/pm-studio/tree/main/src/systems/uads) there), holds
  every part a page is made of: type, sections, figures, the drawings, the case
  study demos (in its `personal/` package) and their shared code (its `kit/`
  package). Its first look, Paper, is this site.
- **The itspatmorgan.com prototype** ([its folder](https://github.com/itspatmorgan/pm-studio/tree/main/src/prototypes/patrick/itspatmorgan-com) there) is each
  page as it should be, built from UADS.

The site installs UADS from GitHub at a pinned commit
(`@unknown-arts/uads` in `package.json`), so a design reaches production
only when that pin moves. `src/site/` holds the prototype's pages as the site
runs them; `src/pages/` gives each an address.

To change how something looks or works, change it in the studio: UADS for a
part, the prototype for a page, its visuals for a picture
(share cards, figures). Then bring it here: move the pin to the studio's
commit, and run `pnpm studio:pull`, which copies the prototype's pages into
`src/site/` as the site runs them (UADS as installed, pictures as addresses,
the site's own `Link`). It leaves the site's own files alone: how it links,
its shell, an essay's page and where its essays come from
(`scripts/studio.mjs` lists them).
Words on pages live in those page files; essays live in `src/content/writing`.

## Stack

- Astro 7, static output. Each page is one React island (`client:load`),
  rendered to HTML at build time, then woken in the browser, so it reads
  without scripts and works as it does in the studio.
- Tailwind CSS v4 through `@tailwindcss/vite`. `src/styles/global.css` loads
  UADS's theme and `site/tailwind.css`, the Tailwind theme Studio builds from
  UADS's tokens, so its classes mean the same here.
- Content collections with Zod 4 schemas, in `src/content.config.ts`.
- `@/` imports map to `src/`.

## Where things live

| Area | Source of truth |
| --- | --- |
| A page's design and words | The itspatmorgan.com prototype in the studio; here, `src/site/<page>.tsx` |
| Addresses, titles, descriptions, share images | `src/pages/` |
| Every page's head: metadata, theme before first paint | `src/layouts/Page.astro`, `src/data/site.ts` |
| Parts, drawings, demos | UADS, installed in `node_modules/@unknown-arts/uads` |
| Pictures and films from the studio | Its public media shelf (`scripts/hosted-media.mjs`) |
| Essays | `src/content/writing/`, synced from Obsidian (see `publishing.md`) |
| The essay list every page draws (Writing, the timeline, an essay's neighbors) | The essays collection, read by `scripts/essays.mjs` into `virtual:essays` and handed to UADS's `EssaysProvider` in `src/site/_components/site.tsx`. The site publishes it at `/writing/essays.json`, which the studio's pages read; `pnpm studio:essays` refreshes the studio's copy. `check:site` fails if Writing counts fewer than the collection has |
| Share cards | The itspatmorgan.com prototype's visuals in the studio (`share-cards/<page>`), exported as JPEG into `public/images/share/` |
| Redirects | `public/_redirects` |
| Feed and sitemap | `src/pages/writing/rss.xml.ts`, `src/pages/sitemap.xml.ts`, `public/robots.txt` |

## Pictures and films

The studio keeps large media in `hosted-media/` folders whose files aren't in
Git; each folder's `media.json` lists them, and a file released for a public
site has its address on media.itspatmorgan.com there. `scripts/hosted-media.mjs`
makes an import of such a file that address, and fails the build for one that
isn't released. It also keeps a picture imported by UADS or `src/site/` an
address rather than Astro's image object, as in the studio. Release a file from
the studio with `pnpm media release <path>`.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Home |
| `/work`, `/work/<slug>` | Work, and the four case studies |
| `/design-studio` | Design Studio. `/design-studio/agent.txt` is its setup guide for agents |
| `/writing`, `/writing/<slug>` | Every Unknown Arts essay, at the addresses they've always had |
| `/principles` | 50 principles for makers |
| `/about`, `/colophon` | About, and how the site is made |
| `/links` | Where the bios point: what to see first, in one column |
| `/writing/essays.json` | Every published essay, for the studio |
| `/writing/rss.xml`, `/sitemap.xml`, `/robots.txt` | For readers and search engines |
| `/design-studio-demo/` | A build of Design Studio, added by CI; its deep links load through `404.astro` |
