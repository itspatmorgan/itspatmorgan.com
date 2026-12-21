import { useRef, type ReactNode } from 'react';
import { Article } from '@unknown-arts/uads/components/article';
import { EssayArt, everyEssay, monthOf } from '@unknown-arts/uads/components/essay-timeline';
import { Opens } from '@unknown-arts/uads/components/opens';
import { visualSearch } from '@unknown-arts/uads/components/pattern-engine';
import { useDark } from '@unknown-arts/uads/components/theme-hooks';
import { link, listed, Out, rowLink, small } from '@unknown-arts/uads/components/type';
import { PATTERNS } from './_data/site';
import { EssayLink } from './_components/essay-link';
import { Site } from './_components/site';

// An essay's page: its words, drawn as the prototype's article view draws them, ending with the essays on either side of it.

function Beside({ at }: { at: number }) {
  const root = useRef<HTMLElement>(null);
  const dark = useDark(root);
  return (
    <nav ref={root} aria-label="More essays" className="mt-12 grid border-y border-(--line) md:mt-16 md:grid-cols-2 md:gap-x-8">
      {[{ i: at + 1, says: '← Older' }, { i: at - 1, says: 'Newer →' }].map(({ i, says }, k) => {
        const e = everyEssay[i];
        return e && (
          <EssayLink key={e.slug} slug={e.slug} className={`group flex items-center gap-5 py-5 ${k ? 'max-md:border-t border-(--line) md:flex-row-reverse md:text-right' : ''}`}>
            <EssayArt essay={e} dark={dark} plays className="w-16 shrink-0 border border-(--line) transition-colors group-hover:border-(--pen)" />
            <span>
              <span className={`${small} block`}>{says}</span>
              <span className={`${listed} ${rowLink} mt-1 block`}>{e.title}</span>
              <span className="sr-only">{monthOf(e.date)}</span>
            </span>
          </EssayLink>
        );
      })}
    </nav>
  );
}

export default function EssayPage({ slug, published, children }: { slug: string; /** Where it was first published. */ published: { name: string; url: string }; children?: ReactNode }) {
  const at = everyEssay.findIndex(e => e.slug === slug);
  const essay = everyEssay[at];
  return (
    <Site in="writing">
      <Article
        essay={essay}
        opens={visual => <Opens name="Pattern Engine" label="Open in Pattern Engine" {...PATTERNS(visualSearch(visual, { article: essay.slug }))} />}
        source={<>First published in <a href={published.url} target="_blank" rel="noopener noreferrer" className={`${link} whitespace-nowrap`}>{published.name} <Out /></a></>}
        after={<Beside at={at} />}
      >
        {children}
      </Article>
    </Site>
  );
}
