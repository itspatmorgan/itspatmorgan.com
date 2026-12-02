// The links page (/links): one address for a LinkedIn or X bio that takes people straight to the thing they came for.
// The page draws the newest writing and the media rows from their own collections; this file holds the rest of its words.
import { mediaFeatures } from "@/data/media";

export type LinkRow = {
  title: string;
  /** One line under the title: a page's own lead, a date or a source. */
  line: string;
  href: string;
  /** A 1200x630 image (a share card, an article's art or a media cover), or "github" for the repository's mark. */
  image: string;
  /** Set a short line, such as a date or a repository, in Geist Mono. */
  mono?: boolean;
};

export const linksPage = {
  title: "Patrick Morgan",
  // The homepage hero's current-work line, said in the first person.
  lead: "Designing agentic email security at Sublime, writing Unknown Arts, and building Design Studio.",
  description: "Patrick Morgan's newsletter, newest writing, Design Studio, interviews and work, in one place.",
};

export const designStudioLinks: LinkRow[] = [
  {
    title: "Design Studio",
    line: "An open source, AI prototype sandbox for designers and product managers who build with agents.",
    href: "/design-studio",
    image: "/images/share/design-studio.jpg",
  },
  {
    title: "Source on GitHub",
    line: "itspatmorgan/design-studio",
    href: "https://github.com/itspatmorgan/design-studio",
    image: "github",
    mono: true,
  },
];

// Talks, interviews and press, in the order the Work page lists them. The launch post leads, since it's Design Studio's own.
const media = (href: string): LinkRow => {
  const feature = mediaFeatures.find((item) => item.href === href);
  if (!feature) throw new Error(`The links page lists ${href}, which src/data/media.ts no longer has`);
  return { title: feature.title, line: feature.sub, href: feature.href, image: feature.image };
};
export const watchAndListenLinks: LinkRow[] = [
  media("https://www.youtube.com/watch?v=628c4YuxAEM"),
  media("https://maven.com/p/0e87f2/build-your-own-ai-design-sandbox"),
  media("https://x.com/itspatmorgan/status/2114742504738443277"),
  media("https://designwithai.substack.com/p/design-studio"),
];

// The rest of the site, each with its page's own lead (About uses its headline, since its lead runs long).
export const siteLinks: LinkRow[] = [
  { title: "Work", line: "14+ years moving between strategy, design, and code.", href: "/work", image: "/images/share/work.jpg" },
  { title: "About", line: "I've never been easy to put in a box.", href: "/about", image: "/images/share/about.jpg" },
  { title: "Lab", line: "A gallery of tools, experiments, and interactions I've built.", href: "/lab", image: "/images/share/lab.jpg" },
  { title: "Community", line: "Showing up for creative people through writing, events, and community.", href: "/community", image: "/images/share/community.jpg" },
];

