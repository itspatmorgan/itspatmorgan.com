// The links page (/links): where the LinkedIn and X bios point. A link-in-bio page, not a second homepage: one phone-width
// column of image cards to the few things people come for. The newest essay comes from the writing collection and the
// interview from src/data/media.ts; this file holds the rest of the words, the pictures and the order.
import { mediaFeatures } from "@/data/media";

export type LinkCard = {
  label: string;
  /** One short line under the label. */
  detail: string;
  href: string;
  /** A real picture of the destination: an article's art, a media cover, or a page's share card. */
  image: string;
  /** Which part of the picture the crop keeps. A share card's visual sits on its right. */
  focus?: "center" | "right";
  /** Marks a video, with a play badge over the picture. */
  video?: boolean;
};

export const linksPage = {
  name: "Patrick Morgan",
  // The homepage hero's current work, as three short beats. The line wraps only between beats.
  beats: ["Designing at Sublime.", "Writing Unknown Arts.", "Building Design Studio."],
  description: "Patrick Morgan's newsletter, newest essay, Design Studio and work, in one place.",
};

const dive = mediaFeatures.find((item) => item.href === "https://www.youtube.com/watch?v=628c4YuxAEM");
if (!dive) throw new Error("The links page shows the Dive Club interview, which src/data/media.ts no longer has");

// Two square cards side by side, under the newest essay.
export const pairCards: LinkCard[] = [
  { label: "Design Studio", detail: "Open source", href: "/design-studio", image: "/images/share/design-studio.jpg" },
  { label: "Work", detail: "Case studies", href: "/work", image: "/images/share/work.jpg", focus: "right" },
];

export const interviewCard: LinkCard = { label: dive.title, detail: dive.sub, href: dive.href, image: dive.image, video: true };

// The last link, a plain button: the rest of the site.
export const homeLink = { label: "itspatmorgan.com", detail: "About, writing, Lab and more", href: "/" };
