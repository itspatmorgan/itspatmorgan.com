import { useEffect, useRef, type Ref } from 'react';
import { patternById, type Theme } from './index';
import { createPatternRenderer, type PatternRenderer, type RenderMode, type RenderStats } from './renderer';

export interface PatternCanvasProps {
  /** A pattern's id, as in `patterns`. */
  pattern: string;
  seed?: number;
  theme?: Theme;
  mode?: RenderMode;
  /** Plays the pattern's motion; off, it holds its still. Reduced motion always holds the still. */
  motion?: boolean;
  /** Follows the pointer. */
  pointer?: boolean;
  className?: string;
  /** Describes the art for people who can't see it. Leave empty for decoration. */
  label?: string;
  onStats?: (stats: RenderStats) => void;
  /** The running renderer, for tools that draw frames on demand (export, contact sheets). */
  renderer?: Ref<PatternRenderer | null>;
}

/** A pattern from the pattern engine, sized to its box. Give it a box with a size, such as an aspect ratio. */
export default function PatternCanvas({ pattern, seed = 1, theme = 'dark', mode = 'standard', motion = true, pointer = true, className, label, onStats, renderer }: PatternCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const running = useRef<PatternRenderer | null>(null);
  const stats = useRef(onStats);
  stats.current = onStats;

  useEffect(() => {
    const found = patternById(pattern);
    if (!canvas.current || !found) return;
    const r = createPatternRenderer(canvas.current, { pattern: found, seed, theme, mode, motion, pointer, onStats: (s) => stats.current?.(s) });
    running.current = r;
    if (typeof renderer === 'function') renderer(r);
    else if (renderer) renderer.current = r;
    return () => {
      r.dispose();
      running.current = null;
      if (typeof renderer === 'function') renderer(null);
      else if (renderer) renderer.current = null;
    };
    // One renderer per canvas; changes below go through set(), which keeps the clock where it can.
  }, []);

  useEffect(() => {
    const found = patternById(pattern);
    if (found) running.current?.set({ pattern: found, seed, theme, mode, motion, pointer });
  }, [pattern, seed, theme, mode, motion, pointer]);

  return <canvas ref={canvas} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ display: 'block', width: '100%', height: '100%' }} />;
}
