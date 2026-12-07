// The links page (/links): where the LinkedIn and X bios point, and the page a new visitor lands on. A link-in-bio page, not a
// second homepage: one phone-width column of sections, each led by at most one large image card with up to two smaller
// links under it.
// Design Studio leads. Case studies come from their collection and media from src/data/media.ts; this file holds
// the rest of the words, the pictures and the order.
import { mediaFeatures } from "@/data/media";

export type LinkCard = {
  label: string;
  /** One short line under the label. */
  detail: string;
  href: string;
  /** A real picture of the destination: an article's art, a media cover, or a page's share card. */
  image: string;
  /** "right" shows a share card's visual alone, past its headline. "mark" fits a logo inside a small row picture. */
  focus?: "center" | "right" | "mark";
  /** Marks a video, with a play badge over the picture. */
  video?: boolean;
};

/** A row in a section's list: a small square picture, or the GitHub mark. */
export type LinkRow = Omit<LinkCard, "video" | "image"> & { image: string | "github" };

export const linksPage = {
  name: "Patrick Morgan",
  // The homepage hero's current work, as three short beats. The line wraps only between beats.
  beats: ["Designing at Sublime.", "Writing Unknown Arts.", "Building Design Studio."],
  description: "Patrick Morgan's Design Studio, newsletter, writing, interviews and work, in one place.",
};

const media = (href: string) => {
  const feature = mediaFeatures.find((item) => item.href === href);
  if (!feature) throw new Error(`The links page lists ${href}, which src/data/media.ts no longer has`);
  return feature;
};
const row = (href: string): LinkRow => {
  const feature = media(href);
  return { label: feature.title, detail: feature.sub, href: feature.href, image: feature.image };
};

// Design Studio leads the page: it's the work Patrick most wants people to find.
export const designStudio = {
  card: {
    label: "Design Studio",
    detail: "An open-source prototyping environment",
    href: "/design-studio",
    image: "/images/share/design-studio.jpg",
  } satisfies LinkCard,
  rows: [
    { label: "Source on GitHub", detail: "itspatmorgan/design-studio", href: "https://github.com/itspatmorgan/design-studio", image: "github" },
    { label: "Design Studio case study", detail: "How I designed and built it", href: "/work/design-studio", image: "/images/share/work-design-studio.jpg", focus: "right" },
  ] satisfies LinkRow[],
};

const dive = media("https://www.youtube.com/watch?v=628c4YuxAEM");
export const watchAndListen = {
  card: { label: dive.title, detail: dive.sub, href: dive.href, image: dive.image, video: true } satisfies LinkCard,
  rows: [
    row("https://x.com/itspatmorgan/status/2114742504738443277"),
    row("https://maven.com/p/0e87f2/build-your-own-ai-design-sandbox"),
  ] satisfies LinkRow[],
};

// Two Unknown Arts essays Patrick picked, under the newsletter card. They link to unknownarts.com, where he wants them read,
// and show each essay's own cover from Substack, cropped square and saved small in public/images/unknown-arts/essays/.
export const essays: (Omit<LinkRow, "detail"> & { published: string })[] = [
  {
    label: "Build a Design OS",
    published: "2026-08-30",
    href: "https://www.unknownarts.com/p/build-a-design-os",
    image: "/images/unknown-arts/essays/build-a-design-os.webp",
  },
  {
    label: "How I Rebuilt My Portfolio With Claude Code",
    published: "2026-05-24",
    href: "https://www.unknownarts.com/p/how-i-rebuilt-my-portfolio-with-claude",
    image: "/images/unknown-arts/essays/how-i-rebuilt-my-portfolio-with-claude.webp",
  },
];

export const workCard: LinkCard = {
  label: "Work",
  detail: "Case studies from 14+ years of work",
  href: "/work",
  image: "/images/share/work.jpg",
  focus: "right",
};
// The case studies listed under the Work card, in this order. Design Studio's sits in its own section.
export const caseStudyOrder = ["sublime-agents", "query-language"];

export const moreRows: LinkRow[] = [
  // Patrick's own Design Studio replaces the Lab as the home for experiments.
  { label: "Studio", detail: "My prototypes and experiments", href: "https://studio.itspatmorgan.com", image: "/images/studio-case/design-studio-mark.svg", focus: "mark" },
  { label: "About", detail: "I've never been easy to put in a box.", href: "/about", image: "/images/share/about.jpg", focus: "right" },
  { label: "Community", detail: "Writing, events, and community", href: "/community", image: "/images/share/community.jpg", focus: "right" },
];
