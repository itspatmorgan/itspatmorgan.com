import assert from 'node:assert/strict';
import test from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { rehypeFigure } from './figure.mjs';

const render = async (/** @type {string} */ md) => (await (await createMarkdownProcessor({ rehypePlugins: [rehypeFigure] })).render(md)).code;

test('captions a picture from its title', async () => {
  assert.equal(await render('![t](t.webp "Titled")'), '<figure><img src="t.webp" alt="t"><figcaption>Titled</figcaption></figure>');
});

test('captions a picture from an italic paragraph under it, links kept', async () => {
  assert.equal(await render('![b](b.webp)\n\n*Under b, [a link](x).*'), '<figure><img src="b.webp" alt="b"><figcaption>Under b, <a href="x">a link</a>.</figcaption></figure>');
  assert.equal(await render('<img src="a.webp" alt="x">\n\n*In the [post](x).*'), '<figure><img src="a.webp" alt="x"><figcaption>In the <a href="x">post</a>.</figcaption></figure>');
});

test('captions an <img> tag from the italic line straight under it', async () => {
  assert.equal(await render('<img src="a.webp" alt="x">\n*A caption here.*'), '<figure><img src="a.webp" alt="x"><figcaption>A caption here.</figcaption></figure>');
});

test('leaves italics that are not under a picture, and a picture with none', async () => {
  assert.equal(await render('A para.\n\n*Just italics.*'), '<p>A para.</p>\n<p><em>Just italics.</em></p>');
  assert.equal(await render('<img src="a.webp" alt="">\n\nPlain.'), '<img src="a.webp" alt="">\n<p>Plain.</p>');
});
