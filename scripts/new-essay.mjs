// Adds a finished essay to the site, from its text in a Markdown file (as Notion gives it):
//
//   pnpm essay <text.md> --title "Title" --description "One line" --date 2026-01-31 --theme AI --url https://www.unknownarts.com/p/title
//
// Options: --tags "one, two", --slug (made from the title otherwise), --featured (Patrick's picks on Writing). It writes src/content/writing/<slug>.md, saves the
// essay's pictures beside its art in public/images/writing/<slug>/, points links to other Unknown Arts issues at their copy here, and
// draws the art. It never replaces an essay that's here: once published, the file here is the one to edit.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import YAML from 'yaml';

const WRITING = path.resolve(import.meta.dirname, '../src/content/writing');
const IMAGES = path.resolve(import.meta.dirname, '../public/images/writing');
/** An essay's `theme`, which picks the family of patterns its art comes from. */
export const THEMES = ['AI', 'Design', 'Systems Thinking', 'Creative Practice', 'Career'];
/** Twice the reading column. */
const PICTURE_WIDTH = 1440;

export function slugify(title) {
  return title.toLowerCase().replace(/['’‘]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** An Unknown Arts issue's address, on any domain the newsletter has used. */
const ISSUE = /https?:\/\/(?:www\.)?(?:unknownarts\.com|unknownarts\.co|betterbydesign\.cc|itspatmorgan\.substack\.com)\/p\/([a-z0-9-]+)[^)\s]*/g;

/** Each issue's name in its newsletter address, to its slug here. */
export function issues(dir = WRITING) {
  const found = new Map();
  for (const file of readdirSync(dir).filter(f => /\.mdx?$/.test(f))) {
    const data = YAML.parse(readFileSync(path.join(dir, file), 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') ?? {};
    for (const url of [data.canonicalUrl, data.crossPost?.unknownArtsUrl]) {
      const [match] = String(url ?? '').matchAll(ISSUE);
      if (match) found.set(match[1], file.replace(/\.mdx?$/, ''));
    }
  }
  return found;
}

/** An essay's words as the site sets them: Notion's own markup turned into Markdown, no title (the page draws it), no subscribe asks. */
export function clean(text, issueSlugs = new Map()) {
  const body = text
    .replace(/\r\n/g, '\n')
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    // A page inside the page is notes, not the essay.
    .replace(/<page\b[^>]*>[\s\S]*?<\/page>/g, '')
    .replace(/<p\s*\/>|<\/?p>/g, '')
    .replace(/<\/?b>/g, '**')
    .replace(/<\/?i>/g, '*')
    .replace(/^\s*# [^\n]*\n/, '')
    .replace(/^\*{1,3}(Welcome to Unknown Arts|Find this useful|Not subscribed yet)[^\n]*\n?/gm, '')
    .replace(ISSUE, (url, issue) => (issueSlugs.has(issue) ? `/writing/${issueSlugs.get(issue)}` : url))
    .replace(/\n{3,}/g, '\n\n')
    .replace(/(\n+---\s*)+$/, '')
    .trim();
  const left = [...new Set([...body.replace(/```[\s\S]*?```|`[^`\n]*`/g, '').matchAll(/<\/?(\w[\w-]*)/g)].map(m => m[1]))].filter(tag => tag !== 'img');
  if (left.length) throw new Error(`The text has markup the site doesn't set (${left.join(', ')}). Write it as Markdown and run this again.`);
  if (/^# /m.test(body)) throw new Error('The text has a second title (a "# " heading). Use "## " inside an essay.');
  return `${body}\n`;
}

const PICTURE = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g;

/** Saves the essay's pictures and puts each in as an <img> with its size, so the page doesn't shift as it loads. A title is its caption. */
export async function placePictures(body, slug, { from = '.', to = IMAGES } = {}) {
  let out = body;
  let n = 0;
  for (const [match, alt, source, caption] of body.matchAll(PICTURE)) {
    let input;
    if (/^https?:/.test(source)) {
      const response = await fetch(source);
      if (!response.ok) throw new Error(`Couldn't fetch the picture ${source} (HTTP ${response.status})`);
      input = Buffer.from(await response.arrayBuffer());
    } else {
      const file = path.resolve(from, decodeURIComponent(source));
      if (!existsSync(file)) throw new Error(`No picture at ${source}: download it beside the text and point to it there`);
      input = readFileSync(file);
    }
    const name = `${slug.slice(0, 40).replace(/-+$/, '')}-${String(++n).padStart(2, '0')}.webp`;
    mkdirSync(path.join(to, slug), { recursive: true });
    const { width, height } = await sharp(input).rotate().resize({ width: PICTURE_WIDTH, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(to, slug, name));
    const text = alt.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const img = `<img src="/images/writing/${slug}/${name}" alt="${text}" width="${width}" height="${height}" loading="lazy" decoding="async" />`;
    out = out.replace(match, () => (caption ? `${img}\n*${caption}*` : img));
  }
  return out;
}

/** The essay's details, checked, in the order the collection keeps them. */
export function details({ title, description, date, theme, url, tags, featured = false }) {
  const missing = Object.entries({ title, description, date, theme, url }).filter(([, value]) => !value?.trim()).map(([name]) => `--${name}`);
  if (missing.length) throw new Error(`Missing ${missing.join(', ')}`);
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || Number.isNaN(Date.parse(date))) throw new Error(`"${date}" is not a date like 2026-01-31`);
  if (!THEMES.includes(theme)) throw new Error(`"${theme}" is not a theme: ${THEMES.join(', ')}`);
  const list = (tags ?? '').split(',').map(tag => tag.trim()).filter(Boolean);
  return {
    title, description, publishedDate: date, categories: ['Newsletter'], theme,
    ...(list.length && { tags: list }),
    canonicalUrl: new URL(url).href, draft: false,
    ...(featured && { featured: true }),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = { type: 'string' };
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2).filter(arg => arg !== '--'),
    allowPositionals: true,
    options: { title: text, description: text, date: text, theme: text, url: text, tags: text, slug: text, featured: { type: 'boolean' } },
  });
  try {
    const [file] = positionals;
    if (!file) throw new Error('Usage: pnpm essay <text.md> --title --description --date --theme --url [--tags] [--slug] [--featured]');
    const fields = details(values);
    const slug = slugify(values.slug ?? values.title);
    const to = path.join(WRITING, `${slug}.md`);
    if (existsSync(to)) throw new Error(`${slug}.md is already on the site, so edit it there`);
    const body = await placePictures(clean(readFileSync(file, 'utf8'), issues()), slug, { from: path.dirname(file) });
    writeFileSync(to, `---\n${YAML.stringify(fields, { lineWidth: 0 })}---\n${body}`);
    console.log(`Wrote ${path.relative('.', to)}`);
    const art = spawnSync(process.execPath, [path.join(import.meta.dirname, 'generate-writing-art.mjs'), '--slug', slug], { cwd: path.resolve(import.meta.dirname, '..'), stdio: 'inherit' });
    if (art.status !== 0) throw new Error(`The essay is in place, but its art wasn't drawn. Run: pnpm generate:writing-art --slug ${slug}`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
