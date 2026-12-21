import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { site } from '@/data/site';

// The essays as a feed, newest first. Each links to its page here; Unknown Arts on Substack stays where they're first published.
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async () => {
  const essays = (await getCollection('writing', ({ data }) => !data.draft)).sort((a, b) => +b.data.publishedDate - +a.data.publishedDate);
  const items = essays.map(e => {
    const url = `${site.url}/writing/${e.id}`;
    return `<item><title>${escape(e.data.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${e.data.publishedDate.toUTCString()}</pubDate><description>${escape(e.data.description)}</description></item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Patrick Morgan — Writing</title>
<link>${site.url}/writing</link>
<atom:link href="${site.url}/writing/rss.xml" rel="self" type="application/rss+xml" />
<description>Essays on AI, design, and systems thinking from Unknown Arts.</description>
<language>en</language>
${items.join('\n')}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
