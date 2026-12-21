// A rehype step for essays, used by astro.config.mjs.

/**
 * Sets an essay's pictures and quotes. A picture alone in a paragraph comes out of it; a long quote, or one with a list, is marked
 * data-passage for UADS to set as a passage. And it gives a picture its caption, as <figure><img><figcaption>…</figcaption></figure>, from any of the ways an essay writes one:
 * the picture's title (![alt](src "Caption")), a paragraph in italics alone right under it, or, under an <img> tag, an
 * italic line with no blank line between, which Markdown leaves as raw text with its asterisks.
 */
/** Past this many characters a quote is a passage, set as the words around it are, not lifted out large. */
export const PASSAGE = 320;

export function rehypeFigure() {
  const blank = (/** @type {any} */ n) => n.type === 'text' && n.value.trim() === '';
  /** The picture a node is, alone or as a paragraph's only content. */
  const pictureOf = (/** @type {any} */ n) => {
    if (n.tagName === 'img') return n;
    if (n.type === 'raw' && /^\s*<img\b[^>]*>\s*$/.test(n.value)) return { type: 'raw', value: n.value.trim() };
    if (n.tagName !== 'p') return undefined;
    const real = n.children.filter((/** @type {any} */ c) => !blank(c));
    return real.length === 1 && real[0].tagName === 'img' ? real[0] : undefined;
  };
  /** A caption's content, if a node is one: a paragraph that's all italics, or text wrapped in * or _. */
  const captionOf = (/** @type {any} */ n) => {
    if (n?.tagName === 'p') {
      const real = n.children.filter((/** @type {any} */ c) => !blank(c));
      if (real.length === 1 && real[0].tagName === 'em') return real[0].children;
    }
    const text = n?.type === 'text' ? n.value.trim().match(/^([*_])([^*_\n][^\n]*?)\1$/)?.[2] : undefined;
    return text ? [{ type: 'text', value: text }] : undefined;
  };
  /** The words in a node, without its tags. */
  const textOf = (/** @type {any} */ n) => (n.type === 'text' ? n.value : (n.children ?? []).map(textOf).join(''));
  /** A quote that's a passage, not a line to lift out: a long one, or one holding a list. */
  const isPassage = (/** @type {any} */ q) => textOf(q).trim().length > PASSAGE || (q.children ?? []).some((/** @type {any} */ c) => c.tagName === 'ul' || c.tagName === 'ol');
  const figure = (/** @type {any} */ img, /** @type {any[]} */ caption) => ({
    type: 'element',
    tagName: 'figure',
    properties: {},
    children: [img, { type: 'element', tagName: 'figcaption', properties: {}, children: caption }],
  });
  return (/** @type {any} */ tree) => {
    /** @param {any} node */
    function walk(node) {
      if (!node.children) return;
      for (let i = 0; i < node.children.length; i++) {
        // Raw HTML stays one piece of text: an <img> tag with an italic line straight under it.
        const raw = node.children[i];
        if (raw.type === 'raw') {
          raw.value = raw.value.replace(/^(\s*<img\b[^>]*>)[ \t]*\n[ \t]*([*_])([^*_\n][^\n]*?)\2[ \t]*$/m, '<figure>$1<figcaption>$3</figcaption></figure>');
        }
        const here = node.children[i];
        if (here.tagName === 'blockquote' && isPassage(here)) here.properties = { ...here.properties, dataPassage: '' };
        const img = pictureOf(here);
        if (img) {
          const title = img.properties?.title;
          let next = i + 1;
          while (next < node.children.length && blank(node.children[next]) && !captionOf(node.children[next])) next++;
          const caption = title ? [{ type: 'text', value: String(title) }] : captionOf(node.children[next]);
          if (caption) {
            if (img.properties) delete img.properties.title;
            node.children.splice(i, title ? 1 : next - i + 1, figure(img, caption));
            continue;
          }
          // A picture alone in a paragraph, with no caption, comes out of it, to be set as a picture rather than a line of words.
          if (here.tagName === 'p') node.children[i] = img;
        }
        walk(node.children[i]);
      }
    }
    walk(tree);
  };
}
