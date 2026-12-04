// Snapshots sync: Studio's Featured list comes in board order, without the case studies Work already shows, with its links
// made absolute (or site paths, for the site's own pages).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { feedFrom, resolveLink, snapshotsFrom } from './sync-snapshots.mjs';

const entry = (visual, title, links, clip = null) => ({ visual, line: 'Line', title, summary: 'Summary.', links, clip });
const manifest = {
  contributions: {
    visuals: {
      featured: [
        entry('aaaaaaaaaaaaaaaa', 'Tool', [{ label: 'Open it', href: '/prototypes/p/artifacts/a' }, { label: 'Read', href: 'https://itspatmorgan.com/writing' }], { video: '/featured/tool.mp4', poster: '/featured/tool.jpg' }),
        entry('bbbbbbbbbbbbbbbb', 'Case study', [{ label: 'Read the case study', href: 'https://itspatmorgan.com/work/sublime-agents' }]),
        entry('cccccccccccccccc', 'Mark', [{ label: 'Open its page', href: '/systems/s/components/logo' }]),
      ],
    },
  },
};

test('keeps board order and leaves out what Work already shows', () => {
  assert.deepEqual(snapshotsFrom(manifest).map((s) => s.title), ['Tool', 'Mark']);
});

test('makes Studio links absolute and the site\'s own links paths', () => {
  const [tool] = snapshotsFrom(manifest);
  assert.deepEqual(tool.links.map((l) => l.href), ['https://studio.itspatmorgan.com/prototypes/p/artifacts/a', '/writing']);
  assert.equal(resolveLink('https://example.com/x'), 'https://example.com/x');
});

test('serves clips from the site', () => {
  const [tool, mark] = snapshotsFrom(manifest);
  assert.equal(tool.clip.video, '/snapshots/tool.mp4');
  assert.equal(tool.clip.poster, '/snapshots/tool.jpg');
  assert.equal(mark.clip, null);
});

test('fails on a manifest without a Featured list', () => {
  assert.throws(() => snapshotsFrom({}), /Featured list/);
});

test('the synced file has snapshots, each with a title and a first link', () => {
  const { snapshots } = JSON.parse(readFileSync(new URL('../src/data/snapshots.json', import.meta.url), 'utf8'));
  assert.ok(snapshots.length > 0);
  for (const s of snapshots) {
    assert.ok(s.title && s.links.length, `${s.id} needs a title and a link`);
    assert.ok(!s.clip || !('from' in s.clip), `${s.id}'s clip was not copied`);
  }
});

test('the old Lab redirects send people to the Studio pages the site links to', () => {
  const pages = readFileSync(new URL('../src/data/snapshots.ts', import.meta.url), 'utf8');
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  const paths = [...pages.matchAll(/\$\{studioUrl\}(\/[^`]+)`/g)].map((m) => m[1]);
  assert.equal(paths.length, 3);
  for (const p of paths) assert.ok(redirects.includes(`https://studio.itspatmorgan.com${p} 301`), `_redirects should send a /lab page to ${p}`);
});

test('the feed leads with featured pieces, then takes turns across projects, and leaves case studies to Work', () => {
  const version = (studioId, status = 'selected') => ({ studioId, path: `${studioId}/v01.tsx`, status });
  const visual = (id, project, versions) => ({ id, project, projectStudioId: `${project}-id`, folder: id.split('/')[1], type: 'scene', versions });
  const feedManifest = {
    artifactDescriptions: {},
    contributions: {
      visuals: {
        featured: [
          { visual: 'b2', title: 'Feature', line: 'L', summary: 'S.', links: [{ label: 'Open', href: '/visuals/b-id' }], clip: null },
          { visual: 'c1', title: 'Case', line: 'L', summary: 'S.', links: [{ label: 'Read', href: 'https://itspatmorgan.com/work/c' }], clip: null },
        ],
        projects: [{ id: 'a', title: 'A', visuals: ['a/one', 'a/two'] }, { id: 'b', title: 'B', visuals: ['b/one', 'b/two', 'b/scene'] }, { id: 'c', title: 'C', visuals: ['c/card', 'c/more'] }],
        visuals: [
          visual('a/one', 'a', [version('a1')]),
          visual('a/two', 'a', [version('a2', 'rejected'), version('a2b')]),
          visual('b/one', 'b', [version('b1')]),
          visual('b/two', 'b', [version('b2')]),
          { ...visual('b/scene', 'b', [version('b3')]), type: 'case-study-scene' },
          visual('c/card', 'c', [version('c1')]),
          visual('c/more', 'c', [version('c2')]),
        ],
      },
    },
  };
  const feed = feedFrom(feedManifest);
  assert.deepEqual(feed.map((i) => i.id), ['b2', 'a1', 'b1', 'a2b']);
  assert.equal(feed[0].title, 'Feature');
  assert.equal(feed[1].title, 'One');
  assert.equal(feed[1].href, 'https://studio.itspatmorgan.com/visuals/a-id/artifacts/a1');
});
