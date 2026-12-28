// Before and after sheets for a change to what visitors see, and the checks a person would otherwise do by eye. The
// bring-design-over skill runs it.
//
//   node scripts/review.mjs --pages /work,/design-studio [--after http://localhost:4321]
//                           [--before https://itspatmorgan.com] [--out review] [--square]
//
// For each page it saves <out>/<page>/compare-<theme>-<width>.png: before and after side by side, in light and dark at 1300px and
// 390px, with motion reduced so the two sides differ only where the change does. It prints a report (also <out>/report.md):
// horizontal overflow, clipped text, all-caps text, orphaned last words, captions that wrap at desktop width, console errors, and
// with --square, phone stages that aren't square. A stage is a `.cs-stage` (the scene player's frame) or anything marked `data-stage`.
//
// Start `pnpm dev` or `pnpm preview` first, or pass a PR preview link as --after. Keep the output out of the repository.
// It uses Playwright's Chromium, or the one CHROMIUM_PATH points at.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, all) => {
  if (arg.startsWith('--')) pairs.push([arg.slice(2), all[i + 1]?.startsWith('--') ? 'true' : all[i + 1] ?? 'true']);
  return pairs;
}, []));
if (!args.pages) {
  console.error('Usage: node scripts/review.mjs --pages /path,/other [--after url] [--before url] [--out dir] [--square]');
  process.exit(1);
}
const pages = args.pages.split(',');
const after = (args.after ?? 'http://localhost:4321').replace(/\/$/, '');
const before = args.before === 'none' ? null : (args.before ?? 'https://itspatmorgan.com').replace(/\/$/, '');
const out = path.resolve(args.out ?? 'review');
const widths = [1300, 390];
const themes = ['light', 'dark'];
// Findings, merged when the same one shows up in several themes or widths: "text clipped in …" → ["1300px light", "390px dark"].
const findings = new Map();
const note = (page, line, where = '') => {
  const key = `${page}: ${line}`;
  if (!findings.has(key)) findings.set(key, []);
  if (where) findings.get(key).push(where);
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const route of pages) {
    const dir = path.join(out, route.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home');
    await mkdir(dir, { recursive: true });
    for (const width of widths) {
      for (const theme of themes) {
        const shots = [];
        for (const base of [before, after]) {
          if (!base) { shots.push(null); continue; }
          const page = await open(base + route, { width, theme, reduced: true });
          if (!page) { shots.push(null); continue; }
          if (base === after) await audit(page, route, width, theme);
          shots.push((await page.screenshot({ fullPage: true })).toString('base64'));
          await page.close();
        }
        await sideBySide(shots, path.join(dir, `compare-${theme}-${width}.png`), width);
      }
    }
  }
} finally {
  await browser.close();
}

const lines = [...findings].map(([key, where]) => `- ${key}${where.length ? ` (${where.join(', ')})` : ''}`);
const text = `# Review\n\nAfter: ${after}\nBefore: ${before ?? 'none'}\n\n${lines.length ? lines.join('\n') : 'No findings.'}\n`;
await mkdir(out, { recursive: true });
await writeFile(path.join(out, 'report.md'), text);
console.log(text);

/** Opens a page in a theme and width, with motion reduced when asked; null when it doesn't load (a new page has no "before"). */
async function open(url, { width, theme, reduced }) {
  const page = await browser.newPage({ viewport: { width, height: width <= 640 ? 844 : 900 }, deviceScaleFactor: 1, colorScheme: theme, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  page.errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  page.on('pageerror', e => page.errors.push(e.message));
  // The site picks its theme from storage first, then the system; set both so the theme is certain.
  await page.addInitScript(t => { try { localStorage.setItem('theme', t); } catch {} }, theme);
  const response = await page.goto(url, { waitUntil: 'networkidle' }).catch(() => null);
  if (!response || response.status() >= 400) {
    note(url.replace(/(https?:\/\/[^/]+).*/, '$1'), `couldn't load ${url} (${response ? response.status() : 'no response'}); that side of the sheet is empty`);
    await page.close();
    return null;
  }
  // Scroll through once so every island hydrates and lazy images load, then return to the top.
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 600) { await page.evaluate(v => window.scrollTo(0, v), y); await page.waitForTimeout(60); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  return page;
}

/** The checks a reviewer would otherwise do by eye, on the "after" page. */
async function audit(page, route, width, theme) {
  const where = `${width}px ${theme}`;
  const found = await page.evaluate(() => {
    // Screen-reader-only text (a 1px box) is meant to be clipped, so it doesn't count.
    const visible = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.opacity !== '0'; };
    const label = el => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} "${(el.textContent ?? '').trim().slice(0, 40)}"`;
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const clipped = [], caps = [], orphans = [], wrapped = [];
    // The last two words of an element's text, as ranges, so their lines can be compared.
    const lastWords = el => {
      const words = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        for (const m of n.textContent.matchAll(/\S+/g)) { words.push([n, m.index, m.index + m[0].length]); if (words.length > 2) words.shift(); }
      }
      return words.map(([n, a, b]) => { const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); return r.getBoundingClientRect(); });
    };
    for (const el of document.querySelectorAll('h1, h2, h3, h4, p, li, dd, figcaption, .cs-tour-caption > span')) {
      if (!visible(el) || el.closest('.cs-stage, [data-stage], [aria-hidden="true"], svg, .sr-only') || (el.textContent ?? '').trim().length < 20) continue;
      const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3;
      const words = lastWords(el);
      const lines = Math.round(el.getBoundingClientRect().height / lineHeight);
      // An orphan: the last word sits alone on a line below the rest. Only in short text (headings, lines, captions, briefs), where a
      // lone word reads as a mistake; in a long paragraph it's normal.
      if (words.length === 2 && lines >= 2 && lines <= 3 && words[1].top - words[0].top > lineHeight / 2) orphans.push(label(el));
      if (el.matches('.cs-tour-caption > span') && innerWidth > 640 && el.getBoundingClientRect().height > lineHeight * 1.5) wrapped.push(label(el));
    }
    for (const el of document.querySelectorAll('body *')) {
      if (!el.childNodes.length || !visible(el) || el.closest('[aria-hidden="true"], svg')) continue;
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
      if (!own) continue;
      const s = getComputedStyle(el);
      // Inside a demo, an ellipsis is the product's own truncation (a long title in a table row); on the page it hides copy.
      const truncates = s.textOverflow === 'ellipsis' && !el.closest('.cs-stage, [data-stage], .cs-native');
      if ((s.overflowX !== 'visible' && s.textOverflow !== 'ellipsis' || truncates) && el.scrollWidth > el.clientWidth + 1) clipped.push(label(el));
      if (s.textTransform === 'uppercase' && /[a-z]/i.test(el.textContent)) caps.push(label(el));
    }
    const stages = [...document.querySelectorAll('.cs-stage, [data-stage]')].filter(visible).map(el => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), at: label(el.closest('section') ?? el) }; });
    return { overflow, clipped: clipped.slice(0, 8), caps: caps.slice(0, 8), orphans: orphans.slice(0, 8), wrapped: wrapped.slice(0, 8), stages };
  });
  if (found.overflow) note(route, 'the page scrolls sideways', where);
  for (const c of found.clipped) note(route, `text clipped in ${c}`, where);
  for (const c of found.caps) note(route, `all-caps text in ${c}`, where);
  for (const c of found.orphans) note(route, `last word alone on its line in ${c}`, where);
  for (const c of found.wrapped) note(route, `caption wraps past one line in ${c}`, where);
  for (const e of page.errors.slice(0, 5)) note(route, `console error "${e.slice(0, 120)}"`, where);
  if (width <= 640 && theme === 'light') {
    for (const s of found.stages) {
      const ratio = s.w / s.h;
      if (args.square && Math.abs(ratio - 1) > .02) note(route, `stage in ${s.at} is ${s.w}×${s.h}, not square`, '390px');
    }
  }
}

async function sideBySide([left, right], file, width) {
  const cell = (src, label) => `<figure style="margin:0;flex:1"><figcaption style="padding:0 0 8px">${label}</figcaption>${src ? `<img style="width:100%;display:block" src="data:image/png;base64,${src}">` : '<p>Not available</p>'}</figure>`;
  await render(`<div style="display:flex;gap:24px">${cell(left, 'Before')}${cell(right, 'After')}</div>`, file, width <= 640 ? 900 : 2000);
}

async function render(body, file, width) {
  const page = await browser.newPage({ viewport: { width, height: 600 } });
  await page.setContent(`<body style="margin:0;padding:24px;background:#222;color:#ddd;font:14px ui-monospace,monospace">${body}</body>`);
  await page.waitForLoadState('load');
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
}
