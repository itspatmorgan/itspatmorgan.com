import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { checkSite, essayCountProblems, KEPT, localUrls, metaProblems, missingAddresses, strayMarkdown } from './check-site.mjs';

const head = (image = 'https://itspatmorgan.com/images/share/home.jpg') =>
  `<title>Page</title><meta name="description" content="About the page"><meta property="og:image" content="${image}">`;

function site(pages) {
  const dist = mkdtempSync(join(tmpdir(), 'check-site-'));
  mkdirSync(join(dist, 'images/share'), { recursive: true });
  writeFileSync(join(dist, 'images/share/home.jpg'), '');
  for (const [path, html] of Object.entries(pages)) {
    mkdirSync(join(dist, path, '..'), { recursive: true });
    writeFileSync(join(dist, path), html);
  }
  return dist;
}

test('reads local URLs from links, images, srcset and share tags', () => {
  const html = `<a href="/work/?x=1#top">Work</a><a href="https://example.com/a">Out</a><a href="//cdn.example.com/x">CDN</a>
    <img src="/a.png" srcset="/a-1x.png 1x, /a-2x.png 2x"><meta property="og:image" content="https://itspatmorgan.com/b.jpg">`;
  assert.deepEqual(localUrls(html), ['/work/', '/a.png', '/b.jpg', '/a-1x.png', '/a-2x.png']);
});

test('passes a site whose links resolve', () => {
  const dist = site({
    'index.html': `${head()}<a href="/work/">Work</a><a href="/about">About</a>`,
    'work/index.html': `${head()}<a href="/">Home</a>`,
    'about/index.html': head(),
  });
  assert.deepEqual(checkSite(dist).problems, []);
});

test('reports broken links, missing metadata and a missing share image', () => {
  const dist = site({
    'index.html': `${head()}<a href="/gone/">Gone</a><img src="/images/missing.png">`,
    'work/index.html': '<title></title>',
    'about/index.html': head('https://itspatmorgan.com/images/share/about.jpg'),
  });
  assert.deepEqual(checkSite(dist).problems.sort(), [
    '/about/index.html: broken local link /images/share/about.jpg',
    '/index.html: broken local link /gone/',
    '/index.html: broken local link /images/missing.png',
    '/work/index.html: missing <title>',
    '/work/index.html: missing meta description',
    '/work/index.html: missing og:image',
  ]);
});

test('skips links into the Design Studio demo only when the build has no demo', () => {
  const pages = { 'index.html': `${head()}<a href="/design-studio-demo/">Demo</a>` };
  assert.deepEqual(checkSite(site(pages)).problems, []);
  const dist = site(pages);
  mkdirSync(join(dist, 'design-studio-demo/assets'), { recursive: true });
  assert.deepEqual(checkSite(dist).problems, ['/index.html: broken local link /design-studio-demo/']);
});

test('treats Design Studio demo routes as resolved once the demo is there, but still checks its files', () => {
  const dist = site({
    'index.html': `${head()}<a href="/design-studio-demo/prototypes/abc">Prototype</a><img src="/design-studio-demo/assets/gone.png">`,
    'design-studio-demo/index.html': `${head()}<div id="root"></div>`,
  });
  assert.deepEqual(checkSite(dist).problems, ['/index.html: broken local link /design-studio-demo/assets/gone.png']);
});

test('a link a _redirects rule catches resolves', () => {
  const dist = site({
    'index.html': `${head()}<a href="/lab/">Lab</a><a href="https://itspatmorgan.com/lab/pixel-wave/">Wave</a><a href="/old/x">Old</a><a href="/labs">Labs</a>`,
  });
  writeFileSync(join(dist, '_redirects'), '# moved\n/lab /studio 301\n/lab/pixel-wave https://studio.example.com/w 301\n/old/* /new 301\n');
  assert.deepEqual(checkSite(dist).problems, ['/index.html: broken local link /labs']);
});

test('every address the site served stays a page or a redirect, essays included', () => {
  const dist = mkdtempSync(join(tmpdir(), 'check-site-'));
  const writing = mkdtempSync(join(tmpdir(), 'check-site-writing-'));
  writeFileSync(join(writing, 'an-essay.md'), '---\ntitle: An essay\n---\n');
  writeFileSync(join(writing, 'a-draft.md'), '---\ntitle: A draft\ndraft: true\n---\n');
  assert.ok(missingAddresses(dist, writing).some(p => p.startsWith('/writing/an-essay:')));
  assert.ok(!missingAddresses(dist, writing).some(p => p.startsWith('/writing/a-draft:')));
  // A page or a redirect keeps an address.
  writeFileSync(join(dist, 'index.html'), '');
  writeFileSync(join(dist, '_redirects'), [...KEPT.filter(p => p !== '/'), '/writing/rss.xml', '/sitemap.xml', '/robots.txt', '/principles', '/writing/an-essay'].map(p => `${p} / 301`).join('\n'));
  assert.deepEqual(missingAddresses(dist, writing), []);
});

test('the Writing page must count every published essay', () => {
  const dist = mkdtempSync(join(tmpdir(), 'check-site-'));
  mkdirSync(join(dist, 'writing'));
  writeFileSync(join(dist, 'writing/index.html'), '<button aria-pressed="true">All<!-- --> <span class="n">0</span></button>');
  assert.deepEqual(essayCountProblems(dist, 3), ['/writing: lists 0 essays, but the collection has 3']);
  writeFileSync(join(dist, 'writing/index.html'), '<button aria-pressed="true">All<!-- --> <span class="n">3</span></button>');
  assert.deepEqual(essayCountProblems(dist, 3), []);
});

test('flags a picture with no address', () => {
  const head = '<title>T</title><meta name="description" content="d"><meta property="og:image" content="/i.jpg">';
  assert.deepEqual(metaProblems(`${head}<img src="/a.webp" alt=""><img alt="" src="https://media.example/b.webp">`), []);
  assert.deepEqual(metaProblems(`${head}<img alt="" class="x"><img src="" alt="">`), ['2 <img> with no src']);
});

test('finds Markdown an essay shows as typed, and lets intended asterisks be', () => {
  const page = (/** @type {string} */ body) => `<article><astro-slot>${body}</astro-slot></article>`;
  assert.deepEqual(strayMarkdown(page('<p><strong>Bold</strong> and <em>italic</em>, and why give a f**k, *ahem*.</p><pre><code>**kept**</code></pre>')), []);
  assert.deepEqual(strayMarkdown(page('<p>**Set your mind</p><blockquote><p>*"What we need</p></blockquote><p>see [this](https://x.y)</p>')), ['**Set your mind', '*"What we need', 'see [this](https://x.y)']);
});
