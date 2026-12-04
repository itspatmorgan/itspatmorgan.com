// Brings the snapshots from Patrick's Design Studio (studio.itspatmorgan.com) into the site: the Featured list its front page
// board shows, minus the pieces the site already tells as Work case studies. Writes src/data/snapshots.json and copies each
// snapshot's clip (a looping video and its poster) into public/snapshots/, so the site never depends on Studio being up.
//
//   pnpm sync:snapshots [--from <studio url>]
//
// Studio publishes the list in its manifest (contributions.visuals.featured), in board order. A snapshot is drawn live when
// src/components/snapshots/SnapshotVisual.astro has a drawing for its visual ID, and from its clip otherwise; one with
// neither is left out, with a warning.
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
  const snapshots = snapshotsFrom(await response.json(), studio);

  const clipDir = path.join(root, 'public/snapshots');
  await rm(clipDir, { recursive: true, force: true });
  await mkdir(clipDir, { recursive: true });
  for (const snapshot of snapshots) {
    if (!snapshot.clip) continue;
    await download(studio + snapshot.clip.from.video, path.join(root, 'public', snapshot.clip.video));
    await download(studio + snapshot.clip.from.poster, path.join(root, 'public', snapshot.clip.poster));
    delete snapshot.clip.from;
  }

  const file = { source: studio, snapshots };
  await writeFile(path.join(root, 'src/data/snapshots.json'), JSON.stringify(file, null, 2) + '\n');
  console.log(`${snapshots.length} snapshots: ${snapshots.map((s) => s.title).join(', ')}`);
  console.log(`Clips: ${(await readdir(clipDir)).length / 2}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
