// Brings a finished design from Patrick's studio, and gives the studio the site's essays.
//
//   pnpm studio:pull [commit]     bring UADS and the prototype's pages over from one pm-studio commit: main's newest, or the one named
//   pnpm studio:essays [folder]   write the site's essays into UADS's personal package in a studio checkout (../pm-studio unless named):
//                                 the copy the studio draws with until it reads the published list
//
// studio-lock.json records the commit and a fingerprint of each file it brought. The tests compare them with src/site and with
// the UADS that package.json installs, so a page edited here, or a system and pages from different commits, can't merge.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readEssays } from './essays.mjs';

const STUDIO = 'https://github.com/itspatmorgan/pm-studio.git';
const PROTOTYPE = 'src/prototypes/patrick/itspatmorgan-com';
const SITE = path.resolve('src/site');
const LOCK = path.resolve('studio-lock.json');
/** The commit package.json installs UADS from. */
const PIN = /(github:itspatmorgan\/pm-studio#)([0-9a-f]{40})(?=&path:\/src\/systems\/uads")/;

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

const fingerprint = content => createHash('sha256').update(content).digest('hex').slice(0, 16);

/** What's wrong between the pages here, what the last pull brought, and the UADS installed. Empty when they agree. */
export function drift({ lock, pin, files }) {
  const problems = [];
  if (lock.commit !== pin) problems.push(`package.json installs UADS from ${pin}, but the pages came from ${lock.commit}`);
  for (const [file, print] of Object.entries(files)) {
    if (!lock.files[file]) problems.push(`src/site/${file} didn't come from the prototype`);
    else if (lock.files[file] !== print) problems.push(`src/site/${file} was edited here`);
  }
  for (const file of Object.keys(lock.files)) if (!files[file]) problems.push(`src/site/${file} is missing`);
  return problems;
}

/** The site as it stands, for drift(). */
export function standing() {
  const brought = filesIn(SITE).filter(f => !SITE_OWN.includes(f)).sort();
  return {
    lock: JSON.parse(readFileSync(LOCK, 'utf8')),
    pin: readFileSync('package.json', 'utf8').match(PIN)?.[2],
    files: Object.fromEntries(brought.map(f => [f, fingerprint(readFileSync(path.join(SITE, f)))])),
  };
}

/** The prototype at a commit, in a temporary folder, without the studio's other files. */
function checkout(commit) {
  const folder = mkdtempSync(path.join(tmpdir(), 'pm-studio-'));
  const git = (...args) => execFileSync('git', ['-C', folder, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
  git('init', '--quiet');
  git('remote', 'add', 'origin', STUDIO);
  git('sparse-checkout', 'set', PROTOTYPE);
  git('fetch', '--quiet', '--depth=1', '--filter=blob:none', 'origin', commit);
  git('checkout', '--quiet', 'FETCH_HEAD');
  return { folder, commit: git('rev-parse', 'HEAD') };
}

function copyPages(from) {
  const wanted = filesIn(from).filter(f => !STUDIO_ONLY.some(r => r.test(f)) && !SITE_OWN.includes(f)).sort();
  if (!wanted.includes('home.tsx')) throw new Error(`No itspatmorgan.com prototype at that commit`);
  const files = {};
  let changed = 0;
  for (const file of wanted) {
    const to = path.join(SITE, file);
    const source = readFileSync(path.join(from, file));
    const next = /\.(tsx?|css)$/.test(file) ? Buffer.from(asSite(source.toString('utf8'), file)) : source;
    files[file] = fingerprint(next);
    if (existsSync(to) && next.equals(readFileSync(to))) continue;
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
  console.log(`${changed} page file(s) brought from the prototype, ${gone.length} removed.`);
  return files;
}

export function pull(wanted = 'main') {
  if (wanted !== 'main' && !/^[0-9a-f]{40}$/.test(wanted)) throw new Error('Name a pm-studio commit by its full 40 characters, or none for the newest on main');
  const { folder, commit } = checkout(wanted);
  try {
    const manifest = readFileSync('package.json', 'utf8');
    if (!PIN.test(manifest)) throw new Error('package.json no longer installs UADS from a pm-studio commit');
    const files = copyPages(path.join(folder, PROTOTYPE));
    writeFileSync(LOCK, JSON.stringify({ commit, files }, null, 2) + '\n');
    if (manifest.match(PIN)[2] !== commit) {
      writeFileSync('package.json', manifest.replace(PIN, `$1${commit}`));
      execFileSync('pnpm', ['install', '--no-frozen-lockfile'], { stdio: 'inherit' });
    }
    console.log(`UADS and the pages are at pm-studio ${commit}. Check the site's own files still fit them: ${SITE_OWN.join(', ')}.`);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

export function giveEssays(studio) {
  if (!existsSync(path.join(studio, PROTOTYPE))) throw new Error(`No itspatmorgan.com prototype in ${studio}: pass the studio's folder`);
  const to = path.join(studio, 'src/systems/uads/personal/src/essays/published.json');
  const essays = readEssays();
  writeFileSync(to, JSON.stringify(essays, null, 1) + '\n');
  console.log(`Wrote ${essays.length} essays to ${to}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [command, arg] = process.argv.slice(2);
  if (command === 'pull') pull(arg);
  else if (command === 'essays') giveEssays(path.resolve(arg ?? '../pm-studio'));
  else throw new Error('Usage: node scripts/studio.mjs pull [commit] | essays [studio folder]');
}
