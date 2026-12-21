import type { ComponentProps } from 'react';

// The pages were designed in Patrick's studio, where a link names the view it opens (`work`, `case-studies/expansion`). Here each
// view is an address on the site.
export function href(to: string) {
  if (/^(https?:|mailto:|#|\/)/.test(to)) return to;
  if (to === 'home') return '/';
  return `/${to.replace(/^case-studies\//, 'work/')}`;
}

export function Link({ to, ...props }: { to: string } & Omit<ComponentProps<'a'>, 'href'>) {
  return <a href={href(to)} {...props} />;
}
