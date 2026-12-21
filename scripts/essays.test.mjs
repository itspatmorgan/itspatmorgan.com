// The Writing page, its timeline and each essay's art come from UADS's list of essays (components/essay-timeline/essays.ts),
// which the studio draws them from too. Until that list is made from src/content/writing, it must list the same essays here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const root = new URL('..', import.meta.url).pathname;
const listed = () => {
  const uads = realpathSync(join(root, 'node_modules/@unknown-arts/uads'));
  const source = readFileSync(join(uads, 'components/essay-timeline/essays.ts'), 'utf8');
  return [...source.matchAll(/^\s*\["(\d{4}-\d{2}-\d{2})", "([^"]+)", "((?:[^"\\]|\\.)*)"/gm)].map(([, date, slug, title]) => ({ date, slug, title: JSON.parse(`"${title}"`) }));
};
const published = () => {
  const dir = join(root, 'src/content/writing');
  return readdirSync(dir)
    .filter(f => /\.mdx?$/.test(f))
    .map(f => ({ slug: f.replace(/\.mdx?$/, ''), data: parse(readFileSync(join(dir, f), 'utf8').split(/^---$/m)[1]) }))
    .filter(e => !e.data.draft);
};

test("UADS's essay list matches the site's essays", () => {
  const list = listed();
  const essays = published();
  assert.ok(list.length > 100, 'read the list');
  assert.deepEqual(list.map(e => e.slug).sort(), essays.map(e => e.slug).sort());
  for (const e of essays) {
    const item = list.find(l => l.slug === e.slug);
    assert.equal(item.title, e.data.title, `${e.slug}: title`);
    assert.equal(item.date, new Date(e.data.publishedDate).toISOString().slice(0, 10), `${e.slug}: date`);
  }
});
