/**
 * Sync newsletter articles from Obsidian to the Astro writing collection.
 *
 * Run from the repo root:
 *   node scripts/sync-writing.mjs [--dry-run]
 *   node scripts/sync-writing.mjs --title "Article Title" --theme AI --with-art
 *   node scripts/sync-writing.mjs --archive [--dry-run]
 *
 * Picks up published source files with 'website: true' as featured articles
 * ('featured: true', the homepage's picks). With --archive it imports every
 * other issue as well, never touching the featured ones.
 * Strips Obsidian-only fields (created, website), slugifies the title,
 * and writes to src/content/writing/<slug>.md.
 *
 * Idempotent — skips files whose content hasn't changed, and keeps articles already on the site
 * (edited there after they land) unless --overwrite names one with --title or --slug.
 * Fails loudly if required fields (title, description, publishedDate) are missing.
 */

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'fs';
import { basename, dirname, join, resolve } from 'path';
import { spawnSync } from 'child_process';
import YAML from 'yaml';

const CLI = parseArgs(process.argv.slice(2));
const DRY_RUN = CLI.flags.has('dry-run');
const TARGET_TITLE = CLI.options.title;
const TARGET_SLUG = CLI.options.slug;
const TARGET = TARGET_TITLE || TARGET_SLUG;
const THEME = CLI.options.theme;
const WITH_ART = CLI.flags.has('with-art');
const OVERWRITE = CLI.flags.has('overwrite');
const ARCHIVE = CLI.flags.has('archive');

if (CLI.flags.has('help')) {
  printHelp();
  process.exit(0);
}

if (TARGET_TITLE && TARGET_SLUG) {
  console.error('Use either --title or --slug, not both.');
  process.exit(1);
}

if (ARCHIVE && (TARGET || THEME || WITH_ART)) {
  console.error('--archive imports every non-website issue; it does not take --title, --slug, --theme or --with-art.');
  process.exit(1);
}

if ((THEME || WITH_ART || OVERWRITE) && !TARGET && !ARCHIVE) {
  console.error('--theme, --with-art, and --overwrite are only supported with --title or --slug.');
  process.exit(1);
}

loadLocalEnv();

const VAULT = process.env.OBSIDIAN_VAULT;
const SOURCE_OVERRIDE = process.env.OBSIDIAN_NEWSLETTERS_DIR;
if (!VAULT && !SOURCE_OVERRIDE) {
  console.error('Set OBSIDIAN_VAULT or OBSIDIAN_NEWSLETTERS_DIR in your shell or .env.local. See .env.example.');
  process.exit(1);
}

const publishedDir = VAULT ? join(VAULT, '10 Writing', '03 Published') : null;
const NEWSLETTERS_DIR = SOURCE_OVERRIDE
  ? resolve(SOURCE_OVERRIDE)
  : existsSync(publishedDir) ? publishedDir : join(VAULT, 'Newsletters');
if (!existsSync(NEWSLETTERS_DIR)) {
  console.error(`Published source directory not found: ${NEWSLETTERS_DIR}`);
  console.error('Update OBSIDIAN_VAULT or set OBSIDIAN_NEWSLETTERS_DIR to your published articles folder.');
  process.exit(1);
}
const OUTPUT_DIR = resolve('src/content/writing');
const OBSIDIAN_ONLY = new Set(['created', 'website', 'author']);
const REQUIRED = ['title', 'description', 'publishedDate'];
const WEBSITE_OWNED = ['theme', 'visual', 'image'];

let synced = 0, skipped = 0, kept = 0, errors = 0;
let syncedSlug = null;

function parseArgs(argv) {
  const flags = new Set();
  const options = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') continue;
    if (!arg.startsWith('--')) continue;

    const [rawKey, inlineValue] = arg.slice(2).split(/=(.*)/s);
    if (inlineValue !== undefined) {
      options[rawKey] = inlineValue;
      continue;
    }

    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      options[rawKey] = next;
      i++;
    } else {
      flags.add(rawKey);
    }
  }

  return { flags, options };
}

function printHelp() {
  console.log(`Sync newsletter articles from Obsidian to the website.

Usage:
  node scripts/sync-writing.mjs [--dry-run]
  node scripts/sync-writing.mjs --title "Article Title" --theme AI --with-art
  node scripts/sync-writing.mjs --slug article-slug --theme "Systems Thinking" --with-art

Options:
  --title <title>     Sync one Obsidian newsletter by frontmatter title.
  --slug <slug>       Sync one Obsidian newsletter by slugified title.
  --theme <theme>     Assign the website writing theme during targeted sync.
  --with-art          Generate deterministic visual metadata and feature image for the target.
  --overwrite         Allow targeted sync to update an existing website article.
                      Without it, a sync only adds articles the site doesn't have.
  --archive           Import every other issue (not featured). Existing files
                      are kept unless --overwrite is also given.
  --dry-run           Show what would change without writing files.

Source configuration (shell or .env.local):
  OBSIDIAN_VAULT             Vault root; uses 10 Writing/03 Published, then legacy Newsletters.
  OBSIDIAN_NEWSLETTERS_DIR   Explicit source folder; takes precedence over the vault root.
`);
}

function loadLocalEnv() {
  const envPath = resolve('.env.local');
  if (!existsSync(envPath)) return;

  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator).trim();
    const rawValue = trimmed.slice(separator + 1).trim();
    if (!key || process.env[key] !== undefined) continue;

    process.env[key] = rawValue.replace(/^["']|["']$/g, '');
  }
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return null;
  return { raw: match[1], body: match[2] };
}

function parseYaml(raw) {
  return YAML.parse(raw) ?? {};
}

// Convert kebab-case tags to display format (e.g. "context-engineering" → "Context Engineering").
// Single-word tags pass through unchanged, preserving casing like "AI".
function displayTag(tag) {
  if (!tag.includes('-')) return tag;
  return tag.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function slugify(title) {
  return title
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function serializeFrontmatter(fields) {
  const ORDER = [
    'title', 'description', 'publishedDate', 'categories', 'theme', 'tags',
    'visual', 'image', 'canonicalUrl', 'draft', 'featured',
  ];
  const lines = [];
  // Known fields in order
  for (const key of ORDER) {
    if (!(key in fields)) continue;
    appendField(lines, key, fields[key]);
  }
  // Any remaining fields not in ORDER (future-proofing)
  for (const [key, val] of Object.entries(fields)) {
    if (ORDER.includes(key) || OBSIDIAN_ONLY.has(key)) continue;
    appendField(lines, key, val);
  }
  return lines.join('\n');
}

function appendField(lines, key, val) {
  if (val === '' || val === null || val === undefined) {
    // Skip empty optional fields — absent is cleaner than a blank value
    // and prevents Zod url()/date() validators from rejecting empty strings.
    return;
  }

  if (Array.isArray(val)) {
    if (val.length === 0) return;
    const items = key === 'tags' ? val.map(displayTag) : val;
    lines.push(`${key}:`);
    for (const item of items) lines.push(`  - ${item}`);
  } else if (typeof val === 'boolean') {
    lines.push(`${key}: ${val}`);
  } else if (typeof val === 'object') {
    lines.push(`${key}:`);
    const nested = YAML.stringify(val, { lineWidth: 0 }).trimEnd();
    for (const line of nested.split('\n')) lines.push(`  ${line}`);
  } else {
    const needsQuotes = /[:#\[\]{}&*!|>'"%@`]/.test(String(val)) || String(val).startsWith(' ');
    lines.push(`${key}: ${needsQuotes ? `"${String(val).replace(/"/g, '\\"')}"` : val}`);
  }
}

function readExistingFields(outPath) {
  if (!existsSync(outPath)) return {};
  const existing = parseFrontmatter(readFileSync(outPath, 'utf8'));
  if (!existing) return {};
  return parseYaml(existing.raw);
}

function cleanBody(body) {
  return body
    // Strip leading H1 — WritingLayout renders title as <h1>
    .replace(/^\s*#[^#][^\n]*\n?/, '')
    // Strip all Substack CDN images (decorative banners, section dividers)
    .replace(/^!\[.*?\]\(https:\/\/substackcdn\.com\/[^\)]*\)\n?/gm, '')
    // Strip "Welcome to Unknown Arts" newsletter boilerplate
    .replace(/^\*Welcome to Unknown Arts[^\n]*\n?/gm, '')
    // Strip "Similar Posts" section and everything after (Substack recommendation embeds)
    .replace(/\n#{2,3}\s*Similar Posts[\s\S]*/i, '')
    // Strip subscription CTAs
    .replace(/^\*{1,3}(Find this useful|Not subscribed yet)[^\n]*\*{1,3}\n?/gm, '')
    // Collapse 3+ consecutive blank lines down to 2
    .replace(/\n{3,}/g, '\n\n')
    .trim() + '\n';
}

// Old addresses of Unknown Arts issues, on every domain the newsletter has used.
const ISSUE_LINK = /\]\(https?:\/\/(?:www\.)?(?:unknownarts\.com|unknownarts\.co|betterbydesign\.cc|itspatmorgan\.substack\.com)\/p\/([a-z0-9-]+)[^)\s]*\)/g;

function issueSlug(url) {
  return String(url ?? '').match(/\/p\/([a-z0-9-]+)/)?.[1] ?? null;
}

// Maps each issue's Substack slug to its slug on the site. Superseded sends in
// the vault's Archive/Newsletters point at the version that replaced them.
function buildIssueLinks() {
  const links = new Map();
  const titles = new Map();
  for (const fileName of readdirSync(NEWSLETTERS_DIR).filter((f) => f.endsWith('.md'))) {
    const parsed = parseFrontmatter(readFileSync(join(NEWSLETTERS_DIR, fileName), 'utf8'));
    if (!parsed) continue;
    const fields = parseYaml(parsed.raw);
    if (!fields.title) continue;
    titles.set(fields.title.trim(), slugify(fields.title));
    const from = issueSlug(fields.canonicalUrl);
    if (from) links.set(from, slugify(fields.title));
  }
  const archived = join(dirname(NEWSLETTERS_DIR), 'Archive', 'Newsletters');
  if (existsSync(archived)) {
    for (const fileName of readdirSync(archived).filter((f) => f.endsWith('.md'))) {
      const parsed = parseFrontmatter(readFileSync(join(archived, fileName), 'utf8'));
      if (!parsed) continue;
      const fields = parseYaml(parsed.raw);
      const from = issueSlug(fields.canonicalUrl);
      const to = String(fields.supersededBy ?? '').replace(/^\[\[|\]\]$/g, '').trim();
      if (from && titles.has(to) && !links.has(from)) links.set(from, titles.get(to));
    }
  }
  return links;
}

// Archive copies drop Substack's header art, embeds, subscribe asks and audio; story images are placed first.
function cleanArchiveBody(body, issueLinks) {
  return body
    // Substack post embeds: a link whose text is a blank-line-wrapped excerpt
    .replace(/^\[\n\n[\s\S]*?\n\n\]\([^)]*\)(\[[^\]]*\]\([^)]*\))?\n?/gm, '')
    // Linked images, then plain images
    .replace(/^\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)\n?/gm, '')
    .replace(/^[ \t]*!\[[^\]]*\]\([^)]*\)\n?/gm, '')
    // Video embeds become a plain link, so no player loads; Substack's audio and blob videos go
    .replace(/<iframe[^>]*src="https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/([\w-]+)[^"]*"[^>]*>\s*(?:<\/iframe>)?/g,
      (_, id) => `[Watch on YouTube](https://www.youtube.com/watch?v=${id})`)
    .replace(/<iframe[^>]*src="https:\/\/player\.vimeo\.com\/video\/(\d+)[^"]*"[^>]*>\s*(?:<\/iframe>)?/g,
      (_, id) => `[Watch on Vimeo](https://vimeo.com/${id})`)
    .replace(/<(audio|video)\b[^>]*>[\s\S]*?<\/\1>\n?/g, '')
    // Captions of the dropped images, and leftovers of tweet embeds
    .replace(/^(Made (with|by me with|by the author with) Midjourney\.?|View on X\/Twitter)\s*\n?/gm, '')
    // Subscribe asks, and the headings Substack's related-post embeds leave behind
    .replace(/^\*{1,3}If you (got|found) (a little|some) value (from|in) this post, consider subscribing[^\n]*\n?/gm, '')
    .replace(/^\*{1,3}Follow me on \[X\][^\n]*\n?/gm, '')
    .replace(/^\s*Get essays every Sunday[^\n]*\n?/gm, '')
    .replace(/^\*{1,3}Enjoyed this? Share it with a friend\.\*{1,3}\s*\n?/gm, '')
    .replace(/^#{2,4} (Recent|Recently|Related|Similar)\b[^\n]*\]\([^)]*\)\s*$\n?/gim, '')
    // Old availability lines (the site never says "hire me")
    .replace(/^> \*Interested in working together\?[^\n]*\n?/gm, '')
    // Links to other issues point at their site copy
    .replace(ISSUE_LINK, (match, slug) => (issueLinks.has(slug) ? `](/writing/${issueLinks.get(slug)})` : match))
    .replace(/\n{3,}/g, '\n\n')
    // Dividers left with nothing between them, or nothing after them
    .replace(/^---\n\n(?=---$)/gm, '')
    .replace(/(\n+---\s*)+$/, '')
    .trim() + '\n';
}

let issueLinks = null;

// Archive images. The header art and banners are left out; images inside the story come over,
// as compressed WebP beside the article, sized to the reading column at 2x. One that can't be
// fetched is dropped and listed at the end. Images saved in the vault's Attachments folder
// were placed there on purpose, so they always come over.
const ARCHIVE_IMAGE = /(?:\[)?!\[([^\]]*)\]\((https?:\/\/[^)\s]+|\.\.\/Attachments\/[^)\s]+)\)(?:\]\([^)]*\))?/g;
const isVaultImage = (url) => url.startsWith('../Attachments/');
const IMAGE_WIDTH = 1440;
const archiveImages = new Map();
const missingImages = [];

function originalImageUrl(url) {
  const nested = url.match(/https%3A%2F%2F[^/\s)]+$/);
  return nested ? decodeURIComponent(nested[0]) : url;
}

function storyImages(body) {
  const found = [];
  for (const match of body.matchAll(ARCHIVE_IMAGE)) {
    const url = originalImageUrl(match[2]);
    const dims = url.match(/_(\d+)x(\d+)\.\w+$/);
    const header = found.length === 0 && match.index < 400 && !body.slice(0, match.index).includes('\n## ');
    const banner = dims && Number(dims[1]) / Number(dims[2]) > 4;
    found.push({ match: match[0], alt: match[1], url, story: isVaultImage(url) || (!header && !banner) });
  }
  return found;
}

async function fetchArchiveImage(url, slug) {
  const name = isVaultImage(url)
    ? `${basename(url).replace(/\.\w+$/, '')}.webp`
    : (url.match(/images\/([0-9a-f]{8})/)?.[1] ?? Buffer.from(url).toString('base64url').slice(-12)) + '.webp';
  const dir = resolve('public/images/writing', slug);
  const file = join(dir, name);
  const sharp = (await import('sharp')).default;
  if (!existsSync(file)) {
    if (DRY_RUN) throw new Error('not downloaded in a dry run');
    let input;
    if (isVaultImage(url)) {
      const source = resolve(NEWSLETTERS_DIR, decodeURIComponent(url));
      if (!existsSync(source)) throw new Error('not in the vault');
      input = readFileSync(source);
    } else {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      input = Buffer.from(await response.arrayBuffer());
    }
    mkdirSync(dir, { recursive: true });
    await sharp(input).rotate().resize({ width: IMAGE_WIDTH, withoutEnlargement: true }).webp({ quality: 75 }).toFile(file);
  }
  const { width, height } = await sharp(file).metadata();
  return { src: `/images/writing/${slug}/${name}`, width, height };
}

async function prepareArchiveImages(files) {
  for (const { filePath } of files) {
    const parsed = parseFrontmatter(readFileSync(filePath, 'utf8'));
    if (!parsed) continue;
    const fields = parseYaml(parsed.raw);
    if (!fields.title || fields.website === true || fields.website === 'true') continue;
    const slug = slugify(fields.title);
    for (const image of storyImages(parsed.body)) {
      if (!image.story || archiveImages.has(image.url)) continue;
      try {
        archiveImages.set(image.url, await fetchArchiveImage(image.url, slug));
      } catch (err) {
        archiveImages.set(image.url, null);
        missingImages.push(`${slug}: ${image.url} (${err.message})`);
      }
    }
  }
}

function escapeAttr(text) {
  return String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

// Story images become local <img> tags with their size, so the page doesn't shift as they load.
function placeArchiveImages(body) {
  let out = body;
  for (const image of storyImages(body)) {
    const local = image.story ? archiveImages.get(image.url) : null;
    const tag = local
      ? `<img src="${local.src}" alt="${escapeAttr(image.alt)}" width="${local.width}" height="${local.height}" loading="lazy" decoding="async" />`
      : '';
    out = out.replace(image.match, tag);
  }
  return out;
}

// The first sentence of the first plain paragraph, for issues that never had a description.
function openingSentence(body) {
  const paragraph = body.split(/\n{2,}/).find((block) => /^[A-Za-z0-9"“‘']/.test(block.trim())) ?? '';
  const plain = paragraph.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  const sentence = plain.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? plain;
  return sentence.length <= 160 ? sentence : `${sentence.slice(0, 157).replace(/\s+\S*$/, '')}…`;
}

function syncFile(filePath, fileName) {
  const content = readFileSync(filePath, 'utf8');
  const parsed = parseFrontmatter(content);
  if (!parsed) return null;

  const fields = parseYaml(parsed.raw);
  const websiteVal = fields.website;
  const isWebsite = websiteVal === 'true' || websiteVal === true;
  if (!ARCHIVE && !isWebsite) return null;
  if (ARCHIVE && (fields.draft === true || fields.draft === 'true')) return null;

  // Validate required fields
  // An archive copy without a description borrows its opening sentence (below).
  const missing = REQUIRED.filter(k => !(ARCHIVE && k === 'description') && (!fields[k] || fields[k] === ''));
  if (missing.length > 0) {
    console.error(`  ERROR: ${fileName} — missing required fields: ${missing.join(', ')}`);
    errors++;
    return null;
  }

  // Strip Obsidian-only fields
  for (const key of OBSIDIAN_ONLY) delete fields[key];

  // Normalise draft to boolean
  if (typeof fields.draft === 'string') {
    fields.draft = fields.draft === 'false' ? false : true;
  }

  const slug = slugify(fields.title);
  const outPath = join(OUTPUT_DIR, `${slug}.md`);
  const existingFields = readExistingFields(outPath);

  // The vault's own image field is Substack's header art, which the archive leaves out.
  if (ARCHIVE) delete fields.image;
  for (const key of WEBSITE_OWNED) {
    if (existingFields[key] !== undefined) fields[key] = existingFields[key];
  }
  if (THEME) fields.theme = THEME;
  if (!ARCHIVE) fields.featured = true;

  if (ARCHIVE) {
    // Featured articles are never replaced by an archive copy.
    if (existsSync(outPath) && existingFields.featured) {
      skipped++;
      return null;
    }
    if (fields.canonicalUrl) fields.canonicalUrl = String(fields.canonicalUrl).replace('://www.unknownarts.co/', '://www.unknownarts.com/');
  }

  let body = cleanBody(ARCHIVE ? placeArchiveImages(parsed.body) : parsed.body);
  if (ARCHIVE) body = cleanArchiveBody(body, issueLinks ??= buildIssueLinks());
  if (ARCHIVE && !fields.description) fields.description = openingSentence(body);
  // Substack subtitles often open the body as a heading that repeats the description.
  if (ARCHIVE && fields.description) {
    const lead = body.match(/^#{1,6}\s+(.+)\n+/);
    if (lead && lead[1].trim() === String(fields.description).trim()) body = body.slice(lead[0].length);
  }
  const newFrontmatter = serializeFrontmatter(fields);
  const newContent = `---\n${newFrontmatter}\n---\n${body}`;
  const outputExists = existsSync(outPath);

  if (outputExists && readFileSync(outPath, 'utf8') === newContent) {
    skipped++;
    return slug;
  }

  // An article on the site is edited there after it lands (tags, links, what the homepage features), so a sync adds new
  // articles and leaves existing ones as they are; --overwrite (with --title or --slug, or --archive) replaces one on purpose.
  if (outputExists && !OVERWRITE) {
    if (!TARGET) {
      kept++;
      return slug;
    }
    console.error(`  ERROR: ${fileName} — ${slug}.md already exists. Re-run with --overwrite to update it.`);
    errors++;
    return null;
  }

  if (DRY_RUN) {
    console.log(`  DRY RUN → ${slug}.md`);
  } else {
    writeFileSync(outPath, newContent, 'utf8');
    console.log(`  synced → ${slug}.md`);
  }
  synced++;
  syncedSlug = slug;
  return slug;
}

function readNewsletterMeta(fileName) {
  const filePath = join(NEWSLETTERS_DIR, fileName);
  const parsed = parseFrontmatter(readFileSync(filePath, 'utf8'));
  if (!parsed) return null;

  const fields = parseYaml(parsed.raw);
  if (fields.website !== 'true' && fields.website !== true) return null;

  return {
    fileName,
    filePath,
    title: fields.title,
    slug: fields.title ? slugify(fields.title) : null,
  };
}

function findTargetFiles(files) {
  if (!TARGET) return files.map((fileName) => ({ fileName, filePath: join(NEWSLETTERS_DIR, fileName) }));

  const expectedSlug = TARGET_SLUG ? slugify(TARGET_SLUG) : null;
  const expectedTitle = TARGET_TITLE ? TARGET_TITLE.trim().toLowerCase() : null;
  const matches = files
    .map(readNewsletterMeta)
    .filter(Boolean)
    .filter((meta) => {
      if (expectedSlug) return meta.slug === expectedSlug;
      return meta.title && meta.title.trim().toLowerCase() === expectedTitle;
    });

  if (matches.length === 0) {
    console.error(`No website-ready Obsidian newsletter found for ${TARGET_TITLE ? `title "${TARGET_TITLE}"` : `slug "${TARGET_SLUG}"`}.`);
    errors++;
    return [];
  }

  if (matches.length > 1) {
    console.error(`Multiple Obsidian newsletters matched ${TARGET_TITLE ? `title "${TARGET_TITLE}"` : `slug "${TARGET_SLUG}"`}:`);
    for (const match of matches) console.error(`  - ${match.fileName}`);
    errors++;
    return [];
  }

  return matches;
}

function generateArtForTarget(slug) {
  if (!WITH_ART || errors > 0) return;
  if (!slug) {
    console.error('  ERROR: Could not determine synced slug for art generation.');
    errors++;
    return;
  }

  if (DRY_RUN) {
    console.log(`  DRY RUN → writing art for ${slug}`);
    return;
  }

  const result = spawnSync(process.execPath, ['scripts/generate-writing-art.mjs', '--slug', slug], {
    cwd: resolve('.'),
    encoding: 'utf8',
    stdio: 'pipe',
  });

  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);

  if (result.status !== 0) {
    errors++;
    console.error(`  ERROR: writing art generation failed for ${slug}`);
  }
}

const files = readdirSync(NEWSLETTERS_DIR).filter(f => f.endsWith('.md'));
const targetFiles = findTargetFiles(files);
console.log(`Scanning ${targetFiles.length} newsletter${targetFiles.length === 1 ? '' : 's'}${TARGET ? ' (targeted)' : ''}${DRY_RUN ? ' (dry run)' : ''}...\n`);

if (ARCHIVE) await prepareArchiveImages(targetFiles);

for (const file of targetFiles) {
  try {
    const slug = syncFile(file.filePath, file.fileName);
    if (!syncedSlug && slug) syncedSlug = slug;
  } catch (err) {
    console.error(`  ERROR: ${file.fileName} — ${err.message}`);
    errors++;
  }
}

generateArtForTarget(syncedSlug);

if (missingImages.length > 0) {
  console.log(`\n${missingImages.length} story image${missingImages.length === 1 ? '' : 's'} couldn't be fetched and were left out:`);
  for (const line of missingImages) console.log(`  ${line}`);
}
console.log(`\nDone. ${synced} synced, ${skipped} unchanged, ${kept} kept as edited on the site, ${errors} errors.`);
if (errors > 0) process.exit(1);
