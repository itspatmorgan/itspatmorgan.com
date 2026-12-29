# Architecture

How the site fits together and where each thing lives. Build and hosting are in
`deployment.md`.

## Designed in the studio, assembled here

Two things come from Patrick's studio, the `pm-studio` repository:

- **UADS**, the Unknown Arts Design System
  ([its folder](https://github.com/itspatmorgan/pm-studio/tree/main/src/systems/uads)):
  every part a page is made of, from type to the case study demos.
- **The itspatmorgan.com prototype**
  ([its folder](https://github.com/itspatmorgan/pm-studio/tree/main/src/prototypes/patrick/itspatmorgan-com)):
  each page as it should be, built from UADS.

`pnpm studio:pull` brings both over from one pm-studio commit. It points
`@unknown-arts/uads` in `package.json` at that commit, installs it, and copies
the prototype's pages into `src/site/` as the site runs them. So a design
reaches production only when someone brings it.

`studio-lock.json` records the commit and a fingerprint of each page it brought.
`pnpm test` fails when a page here differs from it, or when UADS and the pages
come from different commits.

A few files in `src/site/` are the site's own, and the pull leaves them alone:
how it links, its shell, an essay's page, where its essays come from, and the
Design Studio release it names. `scripts/studio.mjs` lists them.

## Stack

- Astro 7, static output. Each page is one React island (`client:load`),
  rendered to HTML at build time, then woken in the browser, so it reads
  without scripts and works as it does in the studio.
- Tailwind CSS v4 through `@tailwindcss/vite`. `src/styles/global.css` loads
  UADS's theme and its `site/tailwind.css`, the Tailwind theme Studio builds
  from UADS's tokens, so its classes mean the same here.
- Content collections with Zod 4 schemas, in `src/content.config.ts`.

## Where things live

| Area | Source of truth |
| --- | --- |
| A page's design and words | The prototype in the studio; here, `src/site/<page>.tsx` |
| Addresses, titles, descriptions, share images | `src/pages/` |
| Every page's head: metadata, theme before first paint | `src/layouts/Page.astro`, `src/data/site.ts` |
| Pictures and films from the studio | Its public media shelf (`scripts/hosted-media.mjs`) |
| Essays | `src/content/writing/` (see `publishing.md`) |
| The essay list pages draw | The essays collection, read by `scripts/essays.mjs` into `virtual:essays` and given to UADS in `src/site/_components/site.tsx`. The studio reads the same list at `/writing/essays.json`; `pnpm studio:essays` refreshes its copy |
| The Design Studio release visitors are told to install | `src/site/_data/release.ts`, set by Design Studio's releases |
| Design Studio's guide for agents, `/design-studio/agent.txt` | `src/data/design-studio-agent.txt`. Keep it saying the same as the page about installing and publishing |
| Share cards | The prototype's visuals, exported into `public/images/share/` (see `assets.md`) |
| Redirects | `public/_redirects`. The case studies' old pages lead to their rows on Work |
| Feed and sitemap | `src/pages/writing/rss.xml.ts`, `src/pages/sitemap.xml.ts`, `public/robots.txt` |

## Pictures and films

The studio keeps large media in `hosted-media/` folders whose files aren't in
Git; each folder's `media.json` lists them, and a file released for a public
site has its address on media.itspatmorgan.com there. `scripts/hosted-media.mjs`
makes an import of such a file that address, and fails the build for one that
isn't released. It also keeps a picture imported by UADS or `src/site/` an
address rather than Astro's image object, as in the studio. Release a file by
running `pnpm shelf` in the studio; merging there publishes it.
