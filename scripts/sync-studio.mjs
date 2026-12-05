// Syncs the Studio feed: brings Patrick's Design Studio (studio.itspatmorgan.com) onto the site, so the site never depends on
// Studio being up. The feed is a selection: the visuals featured in Studio (its front page board), in board order, less the
// ones a case study already shows (Work rolls those up). To add to the feed, feature a visual in Studio and sync. The
// homepage shows the first three; /studio shows them all.
//
//   pnpm sync:studio [--from <studio url>] [--no-stills]
//
// Studio publishes its visuals and Featured list in its manifest (contributions.visuals). Writes src/data/studio-feed.json,
// and draws each visual's current pick on Studio's own view page at its format's size, in light and dark, as WebP in
// public/studio/. The site draws a visual live instead when src/data/studio-feed.ts names it in `drawings`.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const STUDIO = 'https://studio.itspatmorgan.com';
const SITE = 'https://itspatmorgan.com';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// A Studio link (a permanent address) becomes absolute; a link to the site itself becomes a site path.
export function resolveLink(href, studio = STUDIO) {
  if (href.startsWith(`${SITE}/`) || href === SITE) return href.slice(SITE.length) || '/';
  if (href.startsWith('/')) return studio + href;
  return href;
}

// The pieces the site already shows as case studies: any whose links reach a Work page.
const isCaseStudy = (entry) => entry.links.some((link) => resolveLink(link.href).startsWith('/work/'));

// A visual is named by its folder, as in Studio, in sentence case: "missed-threats" is "Missed threats".
export const visualName = (folder) => {
  const words = folder.split('/').pop().replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// The feed: Studio's featured visuals in board order, at each one's current pick, less any a case study already shows.
export function feedFrom(manifest, studio = STUDIO) {
  const contribution = manifest?.contributions?.visuals;
  if (!contribution?.visuals || !Array.isArray(contribution.featured)) {
    throw new Error('The Studio manifest has no visuals or Featured list (contributions.visuals).');
  }
  const { projects, visuals, featured } = contribution;
  const sizes = manifest.artifactDescriptions ?? {};
  const projectOf = new Map(projects.map((p) => [p.id, p]));
  const visualOf = (versionId) => visuals.find((v) => v.versions.some((version) => version.studioId === versionId));
  const pickOf = (visual) => visual.versions.find((v) => v.status === 'selected') ?? visual.versions.at(-1);
  return featured
    .filter((entry) => !isCaseStudy(entry))
    .map((entry) => {
      const visual = visualOf(entry.visual);
      if (!visual) throw new Error(`Featured visual ${entry.visual} isn't in Studio's visuals.`);
      const pick = pickOf(visual);
      const project = projectOf.get(visual.project);
      const size = sizes[pick.studioId]?.size;
      return {
        id: pick.studioId,
        title: entry.title || visualName(visual.folder),
        line: entry.line || project.title,
        summary: entry.summary || null,
        caption: null,
        type: visual.type,
        href: entry.links.length ? resolveLink(entry.links[0].href, studio) : `${studio}/visuals/${visual.projectStudioId}/artifacts/${pick.studioId}`,
        width: size?.width ?? 1200,
        height: size?.height ?? 630,
        page: { project: project.id, projectId: visual.projectStudioId, artifact: pick.path },
      };
    });
}

// Studio's own page for a view, as its board embeds one: the app draws just the view, at the window's size.
export function viewPage(item, dark, studio = STUDIO) {
  const config = {
    target: { contributor: 'visuals', prototype: item.page.project, prototypeId: item.page.projectId, artifact: item.page.artifact, artifactId: item.id },
    href: `/prototypes/${item.page.projectId}/artifacts/${item.id}`,
    dark, surface: 'page', still: false, inert: false,
  };
  return `${studio}/?${new URLSearchParams({ 'studio-preview': '1', session: 'site-sync', config: JSON.stringify(config) })}`;
}

// Draws each feed item in light and dark with reduced motion (so scenes rest on their end state), at most 960px wide.
async function drawStills(feed, studio, dir) {
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  const sharp = (await import('sharp')).default;
  const browser = await chromium.launch();
  const queue = feed.flatMap((item) => [[item, false], [item, true]]);
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const [item, dark] = job;
      const context = await browser.newContext({ viewport: { width: item.width, height: item.height }, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.goto(viewPage(item, dark, studio), { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(2500);
      // A case study scene sits on a page with its caption and step tracker under it; the feed shows the stage alone.
      const stage = page.locator('.cs-stage').first();
      const png = (await stage.count()) ? await stage.screenshot() : await page.screenshot();
      // The scene's caption becomes the feed item's line: what the picture shows, in the case study's own words.
      const caption = page.locator('.cs-tour-caption').first();
      if (!dark && (await caption.count())) item.caption = (await caption.innerText()).trim() || null;
      const { width: drawn } = await sharp(png).metadata();
      const width = Math.min(drawn, 960);
      await sharp(png).resize({ width }).webp({ quality: 82 }).toFile(path.join(dir, `${item.id}-${dark ? 'dark' : 'light'}.webp`));
      await context.close();
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  await browser.close();
}

async function main() {
  const args = process.argv.slice(2);
  const fromIndex = args.indexOf('--from');
  const studio = (fromIndex >= 0 ? args[fromIndex + 1] : STUDIO).replace(/\/$/, '');
  const response = await fetch(`${studio}/prototypes/manifest.json`);
  if (!response.ok) throw new Error(`Studio's manifest: ${response.status}`);
  const manifest = await response.json();
  const feed = feedFrom(manifest, studio);

  if (!args.includes('--no-stills')) {
    const stillDir = path.join(root, 'public/studio');
    await rm(stillDir, { recursive: true, force: true });
    await mkdir(stillDir, { recursive: true });
    await drawStills(feed, studio, stillDir);
  }
  // A still's shape is what was drawn (a scene's stage is smaller than its page), so the feed lays it out from the file.
  const sharp = (await import('sharp')).default;
  for (const item of feed) {
    const still = path.join(root, 'public/studio', `${item.id}-light.webp`);
    const { width, height } = await sharp(still).metadata().catch(() => ({}));
    if (width && height) Object.assign(item, { width, height });
  }
  const file = { source: studio, feed: feed.map(({ page: _, ...item }) => item) };
  await writeFile(path.join(root, 'src/data/studio-feed.json'), JSON.stringify(file, null, 2) + '\n');
  console.log(`Studio feed: ${feed.length} visuals (${feed.map((i) => i.title).join(', ')}).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
