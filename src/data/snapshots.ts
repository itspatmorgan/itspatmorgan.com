// The Studio feed: design work from Patrick's own Design Studio (studio.itspatmorgan.com), synced with `pnpm sync:snapshots`
// (scripts/sync-snapshots.mjs). `snapshots` are Studio's featured pieces, less the case studies, for the homepage row.
import file from "@/data/snapshots.json";

export type Snapshot = (typeof file.snapshots)[number];

export const studioUrl = file.source;

// Snapshots the site draws live (src/components/snapshots/SnapshotVisual.astro), by their Studio visual ID. Any other
// snapshot plays its clip from Studio, and one with neither is left out.
export const drawings: Record<string, "pattern-engine" | "pixel-wave" | "pixel-mark"> = {
  z29gs4rdpkeb3kc2: "pattern-engine",
  kr6jxa701c70653w: "pixel-wave",
  egxhnxp9k7qpmsts: "pixel-mark",
};

export const snapshots: Snapshot[] = file.snapshots.filter((s) => drawings[s.id] || s.clip);

// The Studio feed (/studio): every visual in Studio at its current pick, featured first, as Studio drew it.
export type FeedItem = (typeof file.feed)[number];
export const feed: FeedItem[] = file.feed;

// Each tile's shape on the homepage row and the Snapshots page: the lead is wide, the rest square. The row splits its
// width in proportion, so the tiles share one height.
export const tileRatio = (index: number) => (index === 0 ? 1200 / 630 : 1);

// Studio pages the site links to by name, by their permanent addresses. Articles open their feature art's settings in the
// Pattern Engine; public/_redirects sends the old /lab/<slug> pages here too.
export const studioPages = {
  patternEngine: `${studioUrl}/prototypes/vjwrvf5t8z1cbwy3/artifacts/tc3b4fm8y98jv6nx`,
  pixelWave: `${studioUrl}/systems/v4576ka1mbpbqdp1/components/pixel-wave-text`,
  pixelMark: `${studioUrl}/systems/v4576ka1mbpbqdp1/components/logo`,
};
