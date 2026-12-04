// Brings Patrick's Design Studio (studio.itspatmorgan.com) onto the site, so the site never depends on Studio being up:
//
// - snapshots: the Featured list its front page board shows, minus the pieces Work already tells as case studies, for the
//   homepage's "Studio feed" row. Each one's clip (a looping video and its poster) is copied into public/snapshots/.
// - feed: every visual in Studio at its current pick, for /studio. Each is drawn on Studio's own view page at its format's
//   size, in light and dark, and saved as WebP in public/studio/.
//
//   pnpm sync:snapshots [--from <studio url>] [--no-stills]
//
// Studio publishes both in its manifest (contributions.visuals). Writes src/data/snapshots.json. A snapshot is drawn live
// when src/data/snapshots.ts names it in `drawings`, and from its clip otherwise.
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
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

// The manifest's Featured list as the site's snapshots, in board order.
export function snapshotsFrom(manifest, studio = STUDIO) {
  const featured = manifest?.contributions?.visuals?.featured;
  if (!Array.isArray(featured)) throw new Error('The Studio manifest has no Featured list (contributions.visuals.featured).');
  return featured
    .filter((entry) => !isCaseStudy(entry))
    .map((entry) => ({
      id: entry.visual,
      title: entry.title,
      line: entry.line,
      summary: entry.summary,
      links: entry.links.map((link) => ({ label: link.label, href: resolveLink(link.href, studio) })),
      clip: entry.clip
        ? { video: `/snapshots/${path.basename(entry.clip.video)}`, poster: `/snapshots/${path.basename(entry.clip.poster)}`, from: entry.clip }
        : null,
    }));
}

// A visual is named by its folder, as in Studio, in sentence case: "missed-threats" is "Missed threats".
export const visualName = (folder) => {
  const words = folder.split('/').pop().replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// Every visual at its current pick that a case study doesn't already show, featured first (in board order), then the rest
// taking turns across projects, so the feed
// moves between kinds of work rather than running through one case study at a time. Each project keeps Studio's order.
export function feedFrom(manifest, studio = STUDIO) {
  const { projects, visuals, featured = [] } = manifest.contributions.visuals;
  const sizes = manifest.artifactDescriptions ?? {};
  const byId = new Map(visuals.map((v) => [v.id, v]));
  const pickOf = (visual) => visual.versions.find((v) => v.status === 'selected') ?? visual.versions.at(-1);
  const projectOf = new Map(projects.map((p) => [p.id, p]));
  const featuredByVersion = new Map(featured.map((f) => [f.visual, f]));
  // A case study rolls up its own work, so the feed leaves out its projects (any project with a featured piece that links to a
  // Work page) and any case study scene.
  const caseStudyProjects = new Set(
    visuals.filter((v) => v.versions.some((version) => {
      const entry = featuredByVersion.get(version.studioId);
      return entry && isCaseStudy(entry);
    })).map((v) => v.project),
  );
  const items = projects
    .filter((p) => !caseStudyProjects.has(p.id))
    .flatMap((p) => p.visuals.map((id) => byId.get(id)).filter(Boolean))
    .filter((visual) => visual.type !== 'case-study-scene')
    .map((visual) => {
    const pick = pickOf(visual);
    const project = projectOf.get(visual.project);
    const entry = visual.versions.map((v) => featuredByVersion.get(v.studioId)).find(Boolean);
    const size = sizes[pick.studioId]?.size;
    return {
      id: pick.studioId,
      // A project's hero is the project itself, so it takes the project's name and line.
      title: entry?.title && !isCaseStudy(entry) ? entry.title : visual.folder === 'hero' ? project.title : visualName(visual.folder),
      project: visual.folder === 'hero' ? project.line : project.title,
      type: visual.type,
      href: entry && !isCaseStudy(entry) ? resolveLink(entry.links[0].href, studio) : `${studio}/visuals/${visual.projectStudioId}/artifacts/${pick.studioId}`,
      width: size?.width ?? 1200,
      height: size?.height ?? 630,
      page: { project: project.id, projectId: visual.projectStudioId, artifact: pick.path },
      summary: entry && !isCaseStudy(entry) ? entry.summary : null,
      caption: null,
      featured: featured.findIndex((f) => visual.versions.some((v) => v.studioId === f.visual)),
    };
  });
  const lead = items.filter((i) => i.featured >= 0).sort((a, b) => a.featured - b.featured);
  const rest = Map.groupBy(items.filter((i) => i.featured < 0), (i) => i.project);
  const turns = [];
  for (let round = 0; turns.length < items.length - lead.length; round++) {
    for (const group of rest.values()) if (group[round]) turns.push(group[round]);
  }
  return [...lead, ...turns].map(({ featured: _, ...item }) => item);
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

async function download(url, file) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  await writeFile(file, Buffer.from(await response.arrayBuffer()));
}

async function main() {
  const args = process.argv.slice(2);
  const fromIndex = args.indexOf('--from');
  const studio = (fromIndex >= 0 ? args[fromIndex + 1] : STUDIO).replace(/\/$/, '');
  const response = await fetch(`${studio}/prototypes/manifest.json`);
  if (!response.ok) throw new Error(`Studio's manifest: ${response.status}`);
  const manifest = await response.json();
  const snapshots = snapshotsFrom(manifest, studio);
  const feed = feedFrom(manifest, studio);

  const clipDir = path.join(root, 'public/snapshots');
  await rm(clipDir, { recursive: true, force: true });
  await mkdir(clipDir, { recursive: true });
  for (const snapshot of snapshots) {
    if (!snapshot.clip) continue;
    await download(studio + snapshot.clip.from.video, path.join(root, 'public', snapshot.clip.video));
    await download(studio + snapshot.clip.from.poster, path.join(root, 'public', snapshot.clip.poster));
    delete snapshot.clip.from;
  }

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
  const file = { source: studio, snapshots, feed: feed.map(({ page: _, ...item }) => item) };
  await writeFile(path.join(root, 'src/data/snapshots.json'), JSON.stringify(file, null, 2) + '\n');
  console.log(`${snapshots.length} snapshots: ${snapshots.map((s) => s.title).join(', ')}`);
  console.log(`Clips: ${(await readdir(clipDir)).length / 2}. Feed: ${feed.length} visuals.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
