/**
 * Check the built site for broken links and missing page metadata.
 *
 * Run after `pnpm build`:
 *   node scripts/check-site.mjs [dist]
 *
 * Every page needs a title, a description and a share image that exists.
 * Every local link, image, video and stylesheet must resolve to a file in the
 * build. The Design Studio demo is added by CI after the Astro build, so a
 * local build skips links into it. The demo is a single-page app: its routes
 * (paths without a file extension) load through the root 404 page, so they
 * only need the demo to be there. A link that a rule in `_redirects` catches
 * (such as the old /lab pages, now in Studio) counts as resolving.
 */

import { readEssays } from './essays.mjs';
import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join, relative, resolve } from 'path';

const SITE = 'https://itspatmorgan.com';

/** Every address the site served before the redesign (v1, commit c29a77f), besides its essays. Each must still be a page or a
 * redirect, since links to them are out in the world. The essays' addresses come from src/content/writing. */
export const KEPT = [
  '/', '/about', '/colophon', '/community', '/design-studio', '/design-studio/agent.txt', '/links', '/studio', '/style-guide',
  '/work', '/work/sublime-agents', '/work/query-language', '/work/design-studio', '/work/expansion', '/writing',
  '/lab', '/lab/pattern-engine', '/lab/pixel-wave', '/lab/pixel-mark',
];
/** What the redesign adds, for readers and search engines. */
export const ADDED = ['/writing/rss.xml', '/sitemap.xml', '/robots.txt', '/principles'];
const STUDIO_DEMO = '/design-studio-demo/';

export function pagesIn(dir) {
  return readdirSync(dir, { recursive: true })
    .filter((file) => file.endsWith('.html'))
    .map((file) => join(dir, file));
}

/** The local paths a page points at: href, src, srcset, poster and share image URLs. */
export function localUrls(html) {
  const urls = [];
  const attribute = /\s(href|src|poster|content)=["']([^"']*)["']/g;
  for (const [, , value] of html.matchAll(attribute)) urls.push(value);
  for (const [, value] of html.matchAll(/\ssrcset=["']([^"']*)["']/g)) {
    for (const candidate of value.split(',')) urls.push(candidate.trim().split(/\s+/)[0]);
  }
  return urls
    .map((url) => (url.startsWith(SITE + '/') ? url.slice(SITE.length) : url))
    .filter((url) => url.startsWith('/') && !url.startsWith('//'))
    .map((url) => decodeURI(url.split(/[?#]/)[0]));
}

/** Whether a site path resolves to a file in the build, as the Worker serves it. */
export function resolves(dist, path) {
  if (path.startsWith(STUDIO_DEMO) && !/\.[a-z0-9]+$/i.test(path)) return existsSync(join(dist, STUDIO_DEMO, 'index.html'));
  const target = join(dist, path);
  if (existsSync(target) && statSync(target).isFile()) return true;
  return existsSync(join(target, 'index.html')) || existsSync(`${target.replace(/\/$/, '')}.html`);
}

/** The source paths of the build's `_redirects` rules: exact paths, or prefixes for rules ending in `/*`. */
export function redirectSources(dist) {
  const file = join(dist, '_redirects');
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.trim().split(/\s+/)[0])
    .filter((source) => source && source.startsWith('/'));
}

/** Whether a `_redirects` rule catches a site path, with or without its trailing slash. */
export function redirected(sources, path) {
  const bare = path.replace(/\/$/, '') || '/';
  return sources.some((source) =>
    source.endsWith('/*') ? path.startsWith(source.slice(0, -1)) : source.replace(/\/$/, '') === bare);
}

export function metaProblems(html) {
  const problems = [];
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1].trim();
  if (!title) problems.push('missing <title>');
  if (!/<meta name="description" content="[^"]+"/.test(html)) problems.push('missing meta description');
  if (!/<meta property="og:image" content="[^"]+"/.test(html)) problems.push('missing og:image');
  // A picture with no address, such as one a part looked for and didn't find (a hosted file it searched for, not imported).
  const blank = (html.match(/<img\b(?![^>]*\bsrc="[^"]+")[^>]*>/g) ?? []).length;
  if (blank) problems.push(`${blank} <img> with no src`);
  return problems;
}

export function checkSite(dist) {
  const skipStudio = !existsSync(join(dist, STUDIO_DEMO));
  const problems = [];
  const sources = redirectSources(dist);
  for (const file of pagesIn(dist)) {
    const html = readFileSync(file, 'utf8');
    const page = '/' + relative(dist, file);
    // Redirect stubs and the 404 page carry no share metadata of their own.
    if (!/http-equiv="refresh"/.test(html) && !page.endsWith('/404.html')) {
      for (const problem of metaProblems(html)) problems.push(`${page}: ${problem}`);
    }
    for (const url of new Set(localUrls(html))) {
      if (skipStudio && url.startsWith(STUDIO_DEMO)) continue;
      if (!resolves(dist, url) && !redirected(sources, url)) problems.push(`${page}: broken local link ${url}`);
    }
  }
  return { problems, skipStudio };
}

/** The addresses the site served (KEPT, each essay in `writing`) and adds (ADDED) that this build no longer has. */
export function missingAddresses(dist, writing = 'src/content/writing') {
  const sources = redirectSources(dist);
  const essays = existsSync(writing)
    ? readdirSync(writing).filter(f => /\.mdx?$/.test(f) && !/^draft:\s*true/m.test(readFileSync(join(writing, f), 'utf8'))).map(f => `/writing/${f.replace(/\.mdx?$/, '')}`)
    : [];
  return [...KEPT, ...ADDED, ...essays].filter(path => !resolves(dist, path) && !redirected(sources, path)).map(path => `${path}: an address the site serves is gone`);
}

/** Whether the Writing page, as built, counts every published essay: it's drawn from the collection, so none should be missing. */
export function essayCountProblems(dist, published) {
  const file = join(dist, 'writing/index.html');
  if (!existsSync(file)) return ['/writing: not built'];
  const shown = readFileSync(file, 'utf8').match(/>All(?:<!-- -->)?\s*<span[^>]*>(\d+)</)?.[1];
  return Number(shown) === published ? [] : [`/writing: lists ${shown ?? 'no'} essays, but the collection has ${published}`];
}

/** Asterisks an essay means to show, as words, not emphasis. */
export const LITERAL_ASTERISKS = [/f\*\*k/gi, /\*ahem\*/g];

/** Markdown an essay's page shows as typed: asterisks, a link's brackets or a heading's hashes left in its words. */
export function strayMarkdown(html) {
  const start = html.indexOf('<astro-slot>');
  if (start < 0) return [];
  let words = html.slice(start, html.indexOf('</astro-slot>', start)).replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, '\n');
  for (const literal of LITERAL_ASTERISKS) words = words.replace(literal, '');
  const marks = [/\*\*/, /(^|[\s(“"'])\*[^\s*]/, /[^\s*]\*($|[\s.,;:!?)”"'])/, /\]\(https?:/, /^\s*#{1,6}\s/];
  return words.split('\n').filter(line => marks.some(m => m.test(line))).map(line => line.trim().slice(0, 70));
}

/** Every essay page with Markdown left in its words. */
export function strayMarkdownProblems(dist) {
  const dir = join(dist, 'writing');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter(d => d.isDirectory() && existsSync(join(dir, d.name, 'index.html')))
    .flatMap(d => strayMarkdown(readFileSync(join(dir, d.name, 'index.html'), 'utf8')).map(line => `/writing/${d.name}: Markdown left as typed: ${line}`));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dist = resolve(process.argv[2] ?? 'dist');
  const checked = checkSite(dist);
  const { skipStudio } = checked;
  const problems = [...checked.problems, ...missingAddresses(dist), ...essayCountProblems(dist, readEssays().length), ...strayMarkdownProblems(dist)];
  if (skipStudio) console.log(`Skipped links into ${STUDIO_DEMO}; CI adds the demo after the build.`);
  if (problems.length) {
    console.error(problems.join('\n'));
    console.error(`\n${problems.length} problem(s) in ${dist}`);
    process.exit(1);
  }
  console.log(`Checked ${pagesIn(dist).length} pages in ${relative(process.cwd(), dist) || '.'}: no broken links or missing metadata, and every address it served is kept.`);
}
