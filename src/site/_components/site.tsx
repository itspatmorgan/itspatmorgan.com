import type { ReactNode } from 'react';
import { EssaysProvider } from '@unknown-arts/uads/components/essay-timeline';
import { UadsProvider, type UadsLink } from '@unknown-arts/uads/components/provider';
import { SiteShell } from '@unknown-arts/uads/components/site-shell';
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

export function Site({ in: current, children }: { in: 'home' | 'work' | 'design-studio' | 'writing' | 'principles' | 'about' | 'colophon' | 'links' | 'not-found'; children: ReactNode }) {
  return (
    <UadsProvider link={siteLink}>
      <EssaysProvider essays={useWriting()}>
        <SiteShell home="home" pages={pages} current={current} colophon="colophon">
          {children}
        </SiteShell>
      </EssaysProvider>
    </UadsProvider>
  );
}
