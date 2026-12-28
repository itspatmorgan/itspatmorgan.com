import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { clean, details, issues, placePictures, slugify } from './new-essay.mjs';

const temp = () => mkdtempSync(path.join(tmpdir(), 'essay-'));

test('a page from Notion becomes the essay’s words, without its heading, empty paragraphs or notes', () => {
  const page = '# Draft\n\nHello <b>friends</b>,\n\n<p>\nIn <i>Inception</i>. \n</p>\n\n## One\n\nPatrick\n\n<p />\n\n---\n\n<p />\n\n<page url="https://app.notion.com/p/1">\nNotes\n</page>\n';
  assert.equal(clean(page), 'Hello **friends**,\n\nIn *Inception*. \n\n## One\n\nPatrick\n');
});

test('links to other issues go to their copy on the site, and others stay', () => {
  const links = new Map([['a-post', 'a-title']]);
  assert.equal(clean('[a](https://www.unknownarts.com/p/a-post?x=1) [b](https://unknownarts.co/p/unknown) [c](https://example.com/p/a-post)', links), '[a](/writing/a-title) [b](https://unknownarts.co/p/unknown) [c](https://example.com/p/a-post)\n');
  assert.equal(issues().get('i-set-out-to-write-a-guide-i-built'), 'i-set-out-to-write-a-guide-i-built-a-tool-instead');
});

test('markup the site can’t set stops it, except in code', () => {
  assert.throws(() => clean('<callout icon="x">Hi</callout>'), /callout/);
  assert.throws(() => clean('Words.\n\n# Another title'), /second title/);
  assert.equal(clean('Type `<callout>` here'), 'Type `<callout>` here\n');
});

test('a picture is saved at the size it’s shown and keeps its caption; a missing one stops it', async () => {
  const from = temp(), to = temp();
  writeFileSync(path.join(from, 'a.png'), await sharp({ create: { width: 2000, height: 1000, channels: 3, background: '#fff' } }).png().toBuffer());
  assert.equal(await placePictures('![A "b"](a.png "Costs $& more")', 'an-essay', { from, to }), '<img src="/images/writing/an-essay/an-essay-01.webp" alt="A &quot;b&quot;" width="1440" height="720" loading="lazy" decoding="async" />\n*Costs $& more*');
  assert.ok(existsSync(path.join(to, 'an-essay/an-essay-01.webp')));
  await assert.rejects(placePictures('![x](notion-file-block://1)', 'an-essay', { from, to }), /No picture/);
});

test('an essay needs its details, a real date and one of the site’s themes', () => {
  const all = { title: 'It’s: a title', description: 'One', date: '2026-01-31', theme: 'AI', url: 'https://www.unknownarts.com/p/a' };
  assert.deepEqual(details(all), { title: 'It’s: a title', description: 'One', publishedDate: '2026-01-31', categories: ['Newsletter'], theme: 'AI', canonicalUrl: 'https://www.unknownarts.com/p/a', draft: false });
  assert.equal(details({ ...all, featured: true }).featured, true);
  assert.throws(() => details({ ...all, url: undefined }), /--url/);
  assert.throws(() => details({ ...all, theme: 'Taste and curation' }), /not a theme/);
  assert.throws(() => details({ ...all, date: 'Jan 31' }), /not a date/);
  assert.equal(slugify('It’s: a title'), 'its-a-title');
});
