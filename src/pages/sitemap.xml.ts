import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { site } from '@/data/site';

// Every page a search engine should know: the site's own and each essay. The Design Studio demo and redirects are left out.
const pages = ['/', '/work', '/work/sublime-agents', '/work/query-language', '/work/design-studio', '/work/expansion', '/design-studio', '/writing', '/principles', '/about', '/colophon', '/links'];

export const GET: APIRoute = async () => {
  const essays = await getCollection('writing', ({ data }) => !data.draft);
  const urls = [
    ...pages.map(path => `<url><loc>${site.url}${path}</loc></url>`),
    ...essays.map(e => `<url><loc>${site.url}/writing/${e.id}</loc><lastmod>${e.data.publishedDate.toISOString().slice(0, 10)}</lastmod></url>`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
