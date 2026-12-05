// The Studio feed: a selection of design work from Patrick's own Design Studio (studio.itspatmorgan.com), synced with
// `pnpm sync:studio` (scripts/sync-studio.mjs). It's the visuals featured in Studio, in board order, less the ones a case
// study already shows. The homepage shows the first three; /studio shows them all.
import file from "@/data/studio-feed.json";

export type FeedItem = (typeof file.feed)[number];

export const studioUrl = file.source;
export const feed: FeedItem[] = file.feed;

// Visuals the site draws live with its own components (src/components/studio-feed/StudioFeedVisual.astro), by their Studio
// IDs. Every other feed item shows the stills the sync drew in Studio, in light and dark.
export const drawings: Record<string, "pattern-engine" | "pixel-wave" | "pixel-mark"> = {
  z29gs4rdpkeb3kc2: "pattern-engine",
  kr6jxa701c70653w: "pixel-wave",
  egxhnxp9k7qpmsts: "pixel-mark",
};

// Each tile's shape on the homepage row: the lead is wide, the rest square. The row splits its width in proportion, so the
// tiles share one height.
export const tileRatio = (index: number) => (index === 0 ? 1200 / 630 : 1);

// Studio pages the site links to by name, by their permanent addresses. Articles open their feature art's settings in the
// Pattern Engine; public/_redirects sends the old /lab/<slug> pages here too.
export const studioPages = {
  patternEngine: `${studioUrl}/prototypes/vjwrvf5t8z1cbwy3/artifacts/tc3b4fm8y98jv6nx`,
  pixelWave: `${studioUrl}/systems/v4576ka1mbpbqdp1/components/pixel-wave-text`,
  pixelMark: `${studioUrl}/systems/v4576ka1mbpbqdp1/components/logo`,
};
