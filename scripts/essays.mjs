// The essays as UADS's parts take them, read from the essays collection (src/content/writing), newest first: when, its address, its
// title and line, its art, its theme, and whether Patrick features it. The pages import them as `virtual:essays`, and the site
// publishes the same list at /writing/essays.json, where the itspatmorgan.com prototype in Patrick's studio reads it. Drafts are left out.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const THEMES = ['Design', 'Creative practice', 'AI', 'Systems thinking', 'Career'];
const themeOf = name => THEMES.find(t => t.toLowerCase() === String(name ?? '').trim().toLowerCase()) ?? 'Creative practice';

/** Every published essay in `dir`, newest first. Fails on one without art, since every essay's page draws it. */
export function readEssays(dir = COLLECTION) {
  const essays = [];
  for (const file of readdirSync(dir).filter(f => /\.mdx?$/.test(f))) {
    const match = readFileSync(path.join(dir, file), 'utf8').match(/^---\n([\s\S]*?)\n---/);
    if (!match) throw new Error(`${file} has no frontmatter`);
    const data = YAML.parse(match[1]);
    if (data.draft) continue;
    if (!data.visual?.pattern || !data.visual?.seed) throw new Error(`${file} has no art: give it a visual (pnpm generate:writing-art --slug ${file.replace(/\.mdx?$/, '')})`);
    const date = data.publishedDate instanceof Date ? data.publishedDate.toISOString().slice(0, 10) : String(data.publishedDate).slice(0, 10);
    essays.push({ date, slug: file.replace(/\.mdx?$/, ''), title: data.title, about: data.description, pattern: data.visual.pattern, seed: data.visual.seed, theme: themeOf(data.theme), featured: !!data.featured });
  }
  return essays.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

const ID = 'virtual:essays';
const COLLECTION = path.resolve(import.meta.dirname, '../src/content/writing');

/** `virtual:essays`, rebuilt when an essay changes. */
export function essays() {
  const dir = COLLECTION;
  return {
    name: 'essays',
    resolveId: id => (id === ID ? `\0${ID}` : null),
    load: id => (id === `\0${ID}` ? `export default ${JSON.stringify(readEssays(dir))};` : null),
    configureServer(server) {
      server.watcher.add(dir);
      const changed = file => {
        if (!file.startsWith(dir)) return;
        const mod = server.moduleGraph.getModuleById(`\0${ID}`);
        if (mod) server.reloadModule(mod);
      };
      for (const event of ['add', 'change', 'unlink']) server.watcher.on(event, changed);
    },
  };
}
