// The links page (/links): where the LinkedIn and X bios point. A link-in-bio page, not a second homepage: one phone-width
// column of buttons to the few things people come for. The newest essay comes from the writing collection and the
// interview from src/data/media.ts; this file holds the rest of the words and the order.
import { mediaFeatures } from "@/data/media";

export type LinkButton = {
  label: string;
  /** One short line under the label. */
  detail: string;
  href: string;
};

export const linksPage = {
  name: "Patrick Morgan",
  // The homepage hero's current work, as three short beats. The line wraps only between beats.
  beats: ["Designing at Sublime.", "Writing Unknown Arts.", "Building Design Studio."],
  description: "Patrick Morgan's newsletter, newest essay, Design Studio and work, in one place.",
};

const media = (href: string): LinkButton => {
  const feature = mediaFeatures.find((item) => item.href === href);
  if (!feature) throw new Error(`The links page lists ${href}, which src/data/media.ts no longer has`);
  return { label: feature.title, detail: feature.sub, href: feature.href };
};

// After the newsletter card and the newest essay, in this order.
export const linkButtons: LinkButton[] = [
  { label: "Design Studio", detail: "An open-source prototyping environment", href: "/design-studio" },
  media("https://www.youtube.com/watch?v=628c4YuxAEM"),
  { label: "Work", detail: "Case studies from 14+ years of work", href: "/work" },
  { label: "itspatmorgan.com", detail: "About, writing, Lab and more", href: "/" },
];
