/**
 * Draw each writing article's art and share image with UADS's pattern engine.
 *
 * Run from the repo root:
 *   node scripts/generate-writing-art.mjs [--slug article-slug] [--dry-run] [--overwrite-visual] [--overwrite-image]
 *
 * An article without art (or with art from the retired Canvas engine) gets a pattern from its theme's family and a
 * seed, both from its slug (UADS's kit/src/pattern-engine/visual.ts). Its share image is that art's still in dark
 * mode, drawn by the same WebGL code the page runs, in headless Chromium. A targeted run (--slug) always redraws the
 * image, so tuning an article's art in Pattern Engine and pasting it into its frontmatter takes one command.
 *
 * Needs Playwright's Chromium once: pnpm exec playwright install chromium (or set CHROMIUM_PATH to a Chromium binary).
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import sharp from 'sharp';
import YAML from 'yaml';

const CLI = parseArgs(process.argv.slice(2));
const DRY_RUN = CLI.flags.has('dry-run');
const OVERWRITE_VISUAL = CLI.flags.has('overwrite-visual');
const OVERWRITE_IMAGE = CLI.flags.has('overwrite-image');
const TARGET_SLUG = CLI.options.slug;

const WRITING_DIR = resolve('src/content/writing');
const IMAGE_ROOT = resolve('public/images/writing');

const W = 1200;
const H = 630;
// UADS's pattern engine, as installed (its kit package sits inside it).
const KIT = join(realpathSync(resolve('node_modules/@unknown-arts/uads')), 'kit/src/pattern-engine');

// The kit is TypeScript; bundle the two pieces this script needs. The visual rules run here, the renderer in the page.
async function bundle(contents, platform) {
  const result = await build({ stdin: { contents, resolveDir: KIT, loader: 'ts' }, bundle: true, write: false, format: platform === 'node' ? 'esm' : 'iife', platform, logLevel: 'error' });
  return result.outputFiles[0].text;
}

const { articleVisual } = await import(`data:text/javascript;base64,${Buffer.from(await bundle("export { articleVisual } from './visual.ts';", 'node')).toString('base64')}`);

const RENDER_PAGE = `
import { createPatternRenderer, patternById } from './index.ts';
const canvas = document.createElement('canvas');
canvas.style.cssText = 'position:absolute;left:0;top:0;width:${W}px;height:${H}px';
document.body.appendChild(canvas);
let renderer = null;
// The still, dark, as the share image shows it. Read back in the same task the frame is drawn in.
window.drawStill = (visual) => {
  renderer?.dispose();
  renderer = createPatternRenderer(canvas, { pattern: patternById(visual.pattern), seed: visual.seed, settings: visual.settings ?? {}, theme: 'dark', motion: false, pointer: false, maxPixelRatio: 1 });
  renderer.renderAt();
  return canvas.toDataURL('image/png');
};`;

let page = null;
let browser = null;
async function drawStill(visual) {
  if (!page) {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
      // The machine's GPU where headless Chromium has one; a software one otherwise.
      args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
    });
    page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    page.on('pageerror', (error) => console.error(`  page error: ${error.message}`));
    await page.setContent('<body style="margin:0"></body>');
    await page.addScriptTag({ content: await bundle(RENDER_PAGE, 'browser') });
  }
  const url = await page.evaluate((v) => window.drawStill(v), visual);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}

let updated = 0;
let generated = 0;
let skipped = 0;
let errors = 0;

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

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return null;
  return { raw: match[1], body: match[2] };
}

function serializeFrontmatter(fields) {
  const order = [
    'title', 'description', 'publishedDate', 'categories', 'theme', 'tags',
    'visual', 'image', 'canonicalUrl', 'draft',
  ];
  const lines = [];

  for (const key of order) {
    if (fields[key] !== undefined) appendField(lines, key, fields[key]);
  }
  for (const [key, value] of Object.entries(fields)) {
    if (!order.includes(key)) appendField(lines, key, value);
  }

  return lines.join('\n');
}

function appendField(lines, key, value) {
  if (value === '' || value === null || value === undefined) return;

  if (Array.isArray(value)) {
    if (value.length === 0) {
      lines.push(`${key}: []`);
      return;
    }
    lines.push(`${key}:`);
    for (const item of value) lines.push(`  - ${item}`);
    return;
  }

  if (typeof value === 'object') {
    lines.push(`${key}:`);
    const nested = YAML.stringify(value, { lineWidth: 0 }).trimEnd();
    for (const line of nested.split('\n')) lines.push(`  ${line}`);
    return;
  }

  if (typeof value === 'boolean') {
    lines.push(`${key}: ${value}`);
    return;
  }

  const stringValue = String(value);
  const needsQuotes = /[:#\[\]{}&*!|>'"%@`]/.test(stringValue) || stringValue.startsWith(' ');
  lines.push(`${key}: ${needsQuotes ? `"${stringValue.replace(/"/g, '\\"')}"` : stringValue}`);
}

function generatedImagePath(slug) {
  return `/images/writing/${slug}/feature.jpg`;
}

async function writeImage(visual, outPath) {
  if (DRY_RUN) return;
  mkdirSync(dirname(outPath), { recursive: true });
  await sharp(await drawStill(visual)).jpeg({ quality: 82, progressive: true, mozjpeg: true }).toFile(outPath);
}

async function processFile(fileName) {
  const slug = fileName.replace(/\.md$/, '');
  const filePath = join(WRITING_DIR, fileName);
  const content = readFileSync(filePath, 'utf8');
  const parsed = parseFrontmatter(content);
  if (!parsed) {
    skipped++;
    return;
  }

  const fields = YAML.parse(parsed.raw) ?? {};
  let changed = false;

  // Art from the retired Canvas engine (version 1) is replaced, as is missing art.
  const replaceVisual = !fields.visual || fields.visual.version !== 2 || OVERWRITE_VISUAL;
  if (replaceVisual) {
    fields.visual = articleVisual(slug, fields.theme);
    changed = true;
  }

  const imagePath = generatedImagePath(slug);
  const imageOutPath = join(IMAGE_ROOT, slug, 'feature.jpg');
  const imageIsGenerated = fields.image === imagePath;
  const imageExists = existsSync(imageOutPath);

  if (replaceVisual || !imageIsGenerated || !imageExists || OVERWRITE_IMAGE || TARGET_SLUG) {
    await writeImage(fields.visual, imageOutPath);
    fields.image = imagePath;
    changed = true;
    generated++;
  }

  if (changed) {
    const next = `---\n${serializeFrontmatter(fields)}\n---\n${parsed.body}`;
    if (DRY_RUN) {
      console.log(`  DRY RUN -> ${slug}`);
    } else {
      writeFileSync(filePath, next, 'utf8');
      console.log(`  updated -> ${slug}`);
    }
    updated++;
  } else {
    skipped++;
  }
}

const files = readdirSync(WRITING_DIR)
  .filter((file) => file.endsWith('.md'))
  .filter((file) => !TARGET_SLUG || file === `${TARGET_SLUG}.md`)
  .sort();

if (TARGET_SLUG && files.length === 0) {
  console.error(`No writing article found for slug "${TARGET_SLUG}".`);
  process.exit(1);
}

console.log(`Generating writing art for ${files.length} article${files.length === 1 ? '' : 's'}${TARGET_SLUG ? ' (targeted)' : ''}${DRY_RUN ? ' (dry run)' : ''}...\n`);

for (const file of files) {
  try {
    await processFile(file);
  } catch (err) {
    errors++;
    console.error(`  ERROR: ${file} — ${err.message}`);
  }
}

await browser?.close();
console.log(`\nDone. ${updated} updated, ${generated} images generated, ${skipped} unchanged, ${errors} errors.`);
if (errors > 0) process.exit(1);
