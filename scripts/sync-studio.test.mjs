// Studio feed sync: Studio's featured visuals in board order, less the case studies, with links made absolute (or site
// paths, for the site's own pages).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { feedFrom, resolveLink } from './sync-studio.mjs';

const version = (studioId, status = 'selected') => ({ studioId, path: `${studioId}/v01.tsx`, status });
const visual = (id, project, versions, type = 'identity') => ({ id, project, projectStudioId: `${project}-id`, folder: id.split('/')[1], type, versions });
const manifest = {
  artifactDescriptions: { a1: { size: { width: 800, height: 450 } } },
  contributions: {
    visuals: {
      featured: [
        { visual: 'b2', title: 'Feature', line: 'Type study', summary: 'S.', links: [{ label: 'Open', href: '/systems/s/components/x' }, { label: 'Read', href: 'https://itspatmorgan.com/writing' }], clip: null },
        { visual: 'c1', title: 'Case', line: 'L', summary: 'S.', links: [{ label: 'Read', href: 'https://itspatmorgan.com/work/c' }], clip: null },
        { visual: 'a2', title: '', line: '', summary: '', links: [], clip: null },
      ],
      projects: [
        { id: 'a', title: 'A', line: 'Line A', visuals: ['a/one', 'a/two'] },
        { id: 'b', title: 'B', line: 'Line B', visuals: ['b/one', 'b/two', 'b/scene'] },
        { id: 'c', title: 'C', line: 'Line C', visuals: ['c/card', 'c/more'] },
      ],
      visuals: [
        visual('a/one', 'a', [version('a1')]),
        visual('a/two', 'a', [version('a2', 'rejected'), version('a2b', 'exploring')]),
        visual('b/one', 'b', [version('b1')]),
        visual('b/two', 'b', [version('b2')]),
        visual('b/scene', 'b', [version('b3')], 'case-study-scene'),
        visual('c/card', 'c', [version('c1')], 'project-card'),
        visual('c/more', 'c', [version('c2')]),
      ],
    },
  },
};

test('shows only featured visuals, in board order, at their picks, and leaves case studies to Work', () => {
  assert.deepEqual(feedFrom(manifest).map((i) => i.id), ['b2', 'a2b']);
});

test('a featured visual keeps its own words, and falls back to its folder and project', () => {
  const [feature, two] = feedFrom(manifest);
  assert.deepEqual([feature.title, feature.line, feature.summary], ['Feature', 'Type study', 'S.']);
  assert.deepEqual([two.title, two.line, two.summary], ['Two', 'A', null]);
});

test('links open in Studio, or on the site for its own pages', () => {
  const [feature, two] = feedFrom(manifest);
  assert.equal(feature.href, 'https://studio.itspatmorgan.com/systems/s/components/x');
  assert.equal(two.href, 'https://studio.itspatmorgan.com/visuals/a-id/artifacts/a2b');
  assert.equal(resolveLink('https://itspatmorgan.com/writing'), '/writing');
  assert.equal(resolveLink('https://example.com/x'), 'https://example.com/x');
  // A piece Studio opens immersive keeps that on the site, so it fills the window there too.
  assert.equal(resolveLink('/prototypes/p/artifacts/v?immersive'), 'https://studio.itspatmorgan.com/prototypes/p/artifacts/v?immersive');
});

test('fails on a manifest without visuals', () => {
  assert.throws(() => feedFrom({}), /no visuals or Featured list/);
});

test('the synced feed has items, each with a title, a link and its stills', () => {
  const { feed } = JSON.parse(readFileSync(new URL('../src/data/studio-feed.json', import.meta.url), 'utf8'));
  assert.ok(feed.length > 0);
  for (const item of feed) {
    assert.ok(item.title && item.href, `${item.id} needs a title and a link`);
    for (const theme of ['light', 'dark']) {
      assert.doesNotThrow(() => readFileSync(new URL(`../public/studio/${item.id}-${theme}.webp`, import.meta.url)), `${item.id} needs its ${theme} still`);
    }
  }
});

test('the old Lab redirects send people to the Studio pages the site links to', () => {
  const pages = readFileSync(new URL('../src/data/studio-feed.ts', import.meta.url), 'utf8');
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  const paths = [...pages.matchAll(/\$\{studioUrl\}(\/[^`]+)`/g)].map((m) => m[1]);
  assert.equal(paths.length, 3);
  for (const p of paths) assert.ok(redirects.includes(`https://studio.itspatmorgan.com${p} 301`), `_redirects should send a /lab page to ${p}`);
});

test('the Studio feed page names Design Studio with a link to its product page, not the case study', () => {
  const page = readFileSync(new URL('../src/pages/studio.astro', import.meta.url), 'utf8');
  assert.match(page, /href="\/design-studio"/);
  assert.doesNotMatch(page, /href="\/work\/design-studio"/);
});
