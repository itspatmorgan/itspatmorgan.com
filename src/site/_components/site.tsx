import type { ReactNode } from 'react';
import { EssaysProvider } from '@unknown-arts/uads/components/essay-timeline';
import { UadsProvider, type UadsLink } from '@unknown-arts/uads/components/provider';
import { SiteShell } from '@unknown-arts/uads/components/site-shell';
import { DESIGNED } from '../_data/site';
import { useWriting } from '../_data/writing';
import { Link } from './link';

// The places there are. Community sits inside About.
const pages = [
  { id: 'work', name: 'Work', to: 'work' },
  { id: 'design-studio', name: 'Design Studio', to: 'design-studio' },
  { id: 'writing', name: 'Writing', to: 'writing' },
  { id: 'principles', name: 'Principles', to: 'principles' },
  { id: 'about', name: 'About', to: 'about' },
];

const siteLink: UadsLink = props => <Link {...props} />;

type Place = 'home' | 'work' | 'design-studio' | 'writing' | 'principles' | 'about' | 'colophon' | 'links' | 'not-found';

export function Site({ in: current, view = current, children }: { in: Place; /** The view it was designed in, when that isn't its place's own. */ view?: keyof typeof DESIGNED; children: ReactNode }) {
  return (
    <UadsProvider link={siteLink}>
      <EssaysProvider essays={useWriting()}>
        <SiteShell home="home" pages={pages} current={current} colophon="colophon" tool="design-studio" designed={DESIGNED[view]}>
          {children}
        </SiteShell>
      </EssaysProvider>
    </UadsProvider>
  );
}
