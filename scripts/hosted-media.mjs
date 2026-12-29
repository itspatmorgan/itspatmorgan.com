// A Vite plugin: UADS's pictures and films, and the films the pages use (src/site/hosted-media), are kept by Patrick's studio in
// hosted-media/ folders that hold only a manifest (media.json) here. Each file the site shows is released to the public shelf at
// media.itspatmorgan.com, and its manifest entry names its address there (`released`). This makes an import of such a file that
// address, and fails the build, naming the file, when it isn't released (run `pnpm shelf` in the studio, and merge it).
import fs from 'node:fs';
import path from 'node:path';

const FOLDER = 'hosted-media';
const PREFIX = '\0hosted-media:';

/** The released address of a hosted file, or an error saying why there is none. */
export function releasedAddress(file) {
  const parts = file.split(path.sep);
  const at = parts.lastIndexOf(FOLDER);
  if (at < 0) return undefined;
  const folder = parts.slice(0, at + 1).join(path.sep);
  const name = parts.slice(at + 1).join('/');
  const manifest = path.join(folder, 'media.json');
  if (!fs.existsSync(manifest)) return undefined;
  const entry = JSON.parse(fs.readFileSync(manifest, 'utf8')).files?.[name];
  if (!entry) throw new Error(`${file} isn't in its media.json.`);
  if (!entry.released) throw new Error(`${file} isn't released to the public shelf: run pnpm shelf in the studio, and merge it.`);
  return entry.released;
}

const PICTURE = /\.(avif|gif|jpe?g|png|svg|webp|mp4|webm)$/i;

/** Whether a module was written for Studio, where importing a picture gives its address: UADS. (The pages in src/site ask with ?url.) */
const fromStudio = importer =>
  /[\\/](src[\\/]site|@studio-system[\\/]h3km0jrgm7p9zny3|systems[\\/]uads)[\\/]/.test(importer) && !importer.endsWith('.astro');

export default function hostedMedia() {
  return {
    name: 'uads-hosted-media',
    enforce: 'pre',
    async resolveId(source, importer) {
      const [bare, query] = source.split('?');
      if (!importer || !source.startsWith('.') || (query && query !== 'url') || !PICTURE.test(bare)) return null;
      const file = path.resolve(path.dirname(importer.split('?')[0]), bare);
      if (source.includes(`${FOLDER}/`)) {
        const url = releasedAddress(file);
        if (url) return PREFIX + Buffer.from(url).toString('base64url');
      }
      // Astro makes an imported picture an object for its image service; Studio, and so these modules, expect its address.
      if (!query && fromStudio(importer)) return `${file}?url`;
      return null;
    },
    load(id) {
      if (id.startsWith(PREFIX)) return `export default ${JSON.stringify(Buffer.from(id.slice(PREFIX.length), 'base64url').toString())};`;
      return null;
    },
  };
}
