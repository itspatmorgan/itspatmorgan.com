import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { asSite } from './studio.mjs';

test('a prototype page becomes the site’s: UADS as installed, pictures as addresses, the site’s link', () => {
  const page = `/** @studio-id abc123 */\nimport { Link } from '@module/prototypes';\nimport { Button } from '@/systems/uads/components/button';\nimport rua from '../assets/rua.webp';\nimport styles from './site.module.css';\n`;
  assert.equal(asSite(page, 'case-studies/x.tsx'), `import { Link } from '../_components/link';\nimport { Button } from '@unknown-arts/uads/components/button';\nimport rua from '../assets/rua.webp?url';\nimport styles from './site.module.css';\n`);
  assert.match(asSite(page, 'home.tsx'), /from '\.\/_components\/link'/);
  assert.match(asSite(page, '_components/career.tsx'), /from '\.\/link'/);
});

test('only release.ts names a Design Studio release, so pages brought from the prototype can’t bring an old one', () => {
  const files = readdirSync('src', { recursive: true }).filter(f => /\.(tsx?|astro|txt)$/.test(f) && !f.startsWith('content/'));
  const named = files.filter(f => /design-studio\/blob\/v\d|REPOSITORY\}\/blob\/v\d|from release v\d/.test(readFileSync(`src/${f}`, 'utf8')));
  assert.deepEqual(named, [], 'use RELEASE from src/site/_data/release.ts, in the studio’s prototype too');
});
