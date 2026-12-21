import type { ComponentProps } from 'react';

// The pages were designed in Patrick's studio, where a link names the view it opens (`work`, `case-studies/expansion`). Here each
// view is an address on the site.
export function href(to: string) {
  if (/^(https?:|mailto:|#|\/)/.test(to)) return to;
  if (to === 'home') return '/';
  // The pages outside the navigation are grouped in the prototype, and each is at the site's top level.
  return `/${to.replace(/^case-studies\//, 'work/').replace(/^more-pages\//, '')}`;
}

export function Link({ to, ...props }: { to: string } & Omit<ComponentProps<'a'>, 'href'>) {
  return <a href={href(to)} {...props} />;
}
