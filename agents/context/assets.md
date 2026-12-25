# Assets

## Images

Run every new raster image through `pnpm image <file>` before it ships. It
turns the image upright, strips metadata, scales it down to 2400px wide (2x the
showcase stage; `--width` for less) and saves WebP beside it, or JPG for share
cards. `--replace` removes the original. It prints the width and height to put
on the `<img>`, so the page doesn't shift while it loads. SVGs and GIFs stay as
they are.

Favicons use `public/favicon.svg` as the canonical dots mark. After changing it,
run `node scripts/generate-favicons.mjs` to regenerate every PNG, Apple touch
icon, and ICO fallback. Raster variants use the light-theme palette; the SVG
adapts to the browser color scheme. Keep favicon URLs stable for crawlers.
The generator also updates the legacy `images/brand/logo-{dark,light}-256.png`
URLs with the current mark so external references cannot fetch retired branding.

| Path | Purpose |
| --- | --- |
| `/images/writing/<slug>/` | Essay pictures, and each essay's generated `feature.jpg` |
| `/images/share/*.jpg` | 1200x630 share cards for pages and case studies |

Pictures on the pages themselves come with UADS or from the studio's media shelf (see `architecture.md`).

## Share Images

Every public page passes a 1200x630 JPG as `image` to `Page.astro`; pages without one fall back to
`/images/share/home.jpg`. Essays use their generated `feature.jpg`. Use JPG or PNG, not WebP, since some apps ignore
WebP previews.

The cards are designed in the studio, as visuals in the itspatmorgan.com prototype ([share-cards](https://github.com/itspatmorgan/pm-studio/tree/main/src/prototypes/patrick/itspatmorgan-com/visuals/share-cards)
in pm-studio), one per page, all on one layout (`_components/ShareCard.tsx` there): the mark and the address, the page's
title and line, and the drawing or product the page itself shows. To change one, change its visual, export it as JPEG
(Save to cloud, so the prototype keeps it), and copy it here under the page's name:

```bash
node src/modules/visuals/node/export.ts patrick/itspatmorgan-com/visuals/share-cards/<page> --save --type jpeg   # in pm-studio
```

## Related Files

- `public/images/`
