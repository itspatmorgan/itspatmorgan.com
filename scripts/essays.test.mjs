import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { readEssays } from './essays.mjs';

const essay = (fields) => `---\n${fields}\n---\nWords.\n`;

test('the essays are the collection’s, newest first, with drafts left out and themes as the site names them', () => {
  const dir = mkdtempSync(join(tmpdir(), 'essays-'));
  writeFileSync(join(dir, 'older.md'), essay('title: Older\ndescription: One\npublishedDate: 2024-01-02\ntheme: Systems Thinking\nvisual:\n  version: 2\n  pattern: field\n  seed: 4'));
  writeFileSync(join(dir, 'newer.md'), essay('title: Newer\ndescription: Two\npublishedDate: 2025-03-04\ntheme: AI\nfeatured: true\nvisual:\n  version: 2\n  pattern: sphere\n  seed: 9'));
  writeFileSync(join(dir, 'draft.md'), essay('title: Draft\ndescription: Three\npublishedDate: 2026-01-01\ndraft: true'));
  assert.deepEqual(readEssays(dir), [
    { date: '2025-03-04', slug: 'newer', title: 'Newer', about: 'Two', pattern: 'sphere', seed: 9, theme: 'AI', featured: true },
    { date: '2024-01-02', slug: 'older', title: 'Older', about: 'One', pattern: 'field', seed: 4, theme: 'Systems thinking', featured: false },
  ]);
});

test('a published essay without art fails, since its page draws it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'essays-'));
  writeFileSync(join(dir, 'bare.md'), essay('title: Bare\ndescription: One\npublishedDate: 2024-01-02'));
  assert.throws(() => readEssays(dir), /bare\.md has no art/);
});

test('every essay in the collection has what its page needs', () => {
  const essays = readEssays();
  assert.ok(essays.length > 150);
  for (const e of essays) assert.ok(e.title && e.about && e.date.match(/^\d{4}-\d\d-\d\d$/), e.slug);
});
