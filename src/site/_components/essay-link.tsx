import type { ComponentProps } from 'react';

/** Opens an essay's page. */
export function EssayLink({ slug, ...props }: { slug: string } & Omit<ComponentProps<'a'>, 'href' | 'ref'>) {
  return <a href={`/writing/${slug}`} {...props} />;
}
