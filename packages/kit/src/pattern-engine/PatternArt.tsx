import { useRef } from 'react';
import { useDark } from '../hooks';
import PatternCanvas from './PatternCanvas';
import type { PatternVisual } from './visual';

interface Props {
  visual: Pick<PatternVisual, 'pattern' | 'seed' | 'settings'>;
  /** Plays the pattern's motion. Reduced motion always holds the still. */
  motion?: boolean;
  /** Follows the pointer. */
  pointer?: boolean;
  className?: string;
}

/**
 * A pattern drawn as a page's art: it fills its positioned parent and follows the page's light or dark mode.
 * Article pages and the Studio feed use it.
 */
export function PatternArt({ visual, motion = true, pointer = true, className }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const dark = useDark(root);
  return (
    <div ref={root} aria-hidden="true" className={className} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <PatternCanvas pattern={visual.pattern} seed={visual.seed} settings={visual.settings} theme={dark ? 'dark' : 'light'} motion={motion} pointer={pointer} />
    </div>
  );
}
