// Brings the site's pages from the itspatmorgan.com prototype in Patrick's studio, and gives the prototype the site's essays.
//
//   pnpm studio:pull     copy the prototype's pages into src/site, as the site runs them
//   pnpm studio:essays   write the site's essays into UADS's personal package: the copy the studio draws with until it reads the published list
//
// Both take the studio checkout's folder as an argument, or PM_STUDIO, or ../pm-studio beside this repository.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { readEssays } from './essays.mjs';

const PROTOTYPE = 'src/prototypes/patrick/itspatmorgan-com';
const SITE = path.resolve('src/site');

/** What stays in the studio: its canvases, documents, visuals and system sheets, the prototype's records, and the one essay it draws its words into. */
const STUDIO_ONLY = [/\.excalidraw$/, /\.md$/, /^system-sheets\//, /^visuals\//, /^(meta|exports)\.json$/, /^_components\/sheet\.tsx$/, /^_data\/essays\//, /^assets\/how-i-rebuilt\//, /^assets\/photos\/(airport|hollywood)\.jpg$/, /^hosted-media\/(?!media\.json$)/];
/** The site's own: how it links and where its essays come from, its addresses, the Design Studio release it names, and an essay's page, which takes its words from Astro. */
const SITE_OWN = ['_components/link.tsx', '_components/site.tsx', '_components/essay-link.tsx', '_data/release.ts', '_data/site.ts', '_data/writing.ts', 'more-pages/essay.tsx'];

const PICTURE = /\.(avif|gif|jpe?g|png|svg|webp|mp4|webm)$/;

/** A prototype file as the site runs it: UADS as installed, pictures as addresses, and the site's own link. */
export function asSite(source, file) {
  const depth = file.split('/').length - 1;
  const link = file.startsWith('_components/') ? './link' : depth ? `${'../'.repeat(depth)}_components/link` : './_components/link';
  return source
    .replace(/^\/\*\* @studio-id \w+ \*\/\n/, '')
    .replaceAll('@/systems/uads/', '@unknown-arts/uads/')
    .replace(/(import \w+ from '\.[^'?]*)'/g, (m, spec) => (PICTURE.test(spec) ? `${spec}?url'` : m))
    .replace("import { Link } from '@module/prototypes';", `import { Link } from '${link}';`);
}

function filesIn(dir, base = dir) {
  return readdirSync(dir).flatMap(name => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? filesIn(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  });
}

function studioFolder(arg) {
  const folder = path.resolve(arg ?? process.env.PM_STUDIO ?? '../pm-studio');
  if (!existsSync(path.join(folder, PROTOTYPE))) throw new Error(`No itspatmorgan.com prototype in ${folder}: pass the studio's folder`);
  return folder;
}

export function pull(studio) {
  const from = path.join(studio, PROTOTYPE);
  const wanted = filesIn(from).filter(f => !STUDIO_ONLY.some(r => r.test(f)) && !SITE_OWN.includes(f));
  let changed = 0;
  for (const file of wanted) {
    const to = path.join(SITE, file);
    const text = /\.(tsx?|css)$/.test(file);
    const next = text ? asSite(readFileSync(path.join(from, file), 'utf8'), file) : readFileSync(path.join(from, file));
    if (existsSync(to) && Buffer.compare(Buffer.from(next), readFileSync(to)) === 0) continue;
    mkdirSync(path.dirname(to), { recursive: true });
    writeFileSync(to, next);
    changed++;
    console.log(`  ${file}`);
  }
  const gone = filesIn(SITE).filter(f => !wanted.includes(f) && !SITE_OWN.includes(f));
  for (const file of gone) {
    rmSync(path.join(SITE, file));
    console.log(`  removed ${file}`);
  }
  console.log(`${changed} page file(s) brought from the prototype, ${gone.length} removed. Check the site's own files: ${SITE_OWN.join(', ')}.`);
}

export function giveEssays(studio) {
  const to = path.join(studio, 'src/systems/uads/personal/src/essays/published.json');
  const essays = readEssays();
  writeFileSync(to, JSON.stringify(essays, null, 1) + '\n');
  console.log(`Wrote ${essays.length} essays to ${to}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [command, folder] = process.argv.slice(2);
  const studio = studioFolder(folder);
  if (command === 'pull') pull(studio);
  else if (command === 'essays') giveEssays(studio);
  else throw new Error('Usage: node scripts/studio.mjs pull|essays [studio folder]');
}
