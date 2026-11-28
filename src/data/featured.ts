// The work featured in pm-studio, shown on /snapshots and the homepage. pm-studio owns the list (its Visuals module's
// featured.ts) and publishes it in its manifest as `contributions.visuals.featured`. Each build reads the live list;
// when the Studio can't be reached, it uses the last saved copy in featured.json, which `pnpm sync-featured` refreshes.
// The site shows the pieces that have a recorded clip, in the Studio's order.
import saved from "./featured.json";

export const studioUrl = "https://studio.itspatmorgan.com";

/** A featured piece as pm-studio publishes it (FeaturedPiece in its src/modules/visuals/featured.ts). */
type StudioFeatured = {
  visual: string;
  line: string;
  title: string;
  summary: string;
  links: { label: string; href: string }[];
  clip: { video: string; poster: string } | null;
};

export type FeaturedEntry = {
  id: string;
  title: string;
  /** What the piece is and why it matters, from the Studio's peek. */
  summary: string;
  /** Where the piece goes deeper: the Studio's first link for it. */
  href: string;
  clip: { video: string; poster: string };
};

function isList(value: unknown): value is StudioFeatured[] {
  return Array.isArray(value) && value.every((entry) =>
    entry && typeof entry.visual === "string" && typeof entry.title === "string" && typeof entry.summary === "string" &&
    Array.isArray(entry.links) && entry.links.length > 0 && typeof entry.links[0]?.href === "string" &&
    (entry.clip === null || (typeof entry.clip?.video === "string" && typeof entry.clip?.poster === "string")));
}

export async function fetchFeatured(): Promise<StudioFeatured[] | undefined> {
  try {
    const response = await fetch(`${studioUrl}/prototypes/manifest.json`, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return undefined;
    const list = (await response.json())?.contributions?.visuals?.featured;
    return isList(list) ? list : undefined;
  } catch {
    return undefined;
  }
}

const live = await fetchFeatured();
if (!live) console.warn("[featured] pm-studio's featured list wasn't reachable, so the build uses src/data/featured.json.");

/** The featured pieces with a clip, in the Studio's order, with absolute links and clip URLs. */
export const featured: FeaturedEntry[] = (live ?? (saved.featured as StudioFeatured[]))
  .filter((entry): entry is StudioFeatured & { clip: NonNullable<StudioFeatured["clip"]> } => entry.clip !== null)
  .map((entry) => ({
    id: entry.visual,
    title: entry.title,
    summary: entry.summary,
    href: new URL(entry.links[0]!.href, studioUrl).toString(),
    clip: {
      video: new URL(entry.clip.video, studioUrl).toString(),
      poster: new URL(entry.clip.poster, studioUrl).toString(),
    },
  }));

/** The Studio's front page, where its Featured board shows every featured piece live. */
export const featuredWorkUrl = `${studioUrl}/`;

/** The Pattern Engine in pm-studio. It opens with the settings in its address, which article visuals link with. */
export const patternEngineUrl = `${studioUrl}/prototypes/vjwrvf5t8z1cbwy3/artifacts/tc3b4fm8y98jv6nx`;
