/** Test-only HTTP fixture. Never imported by the application or migration importer. */
import http from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = await readFile(resolve(root, 'design/index.html'), 'utf8');
const clean = (text) => text.replace(/\s+/g, ' ').trim().replace(/&amp;/g, '&');
const manifest = JSON.parse(
  await readFile(resolve(root, 'content-migration/manifest.json'), 'utf8'),
);
const cards = [
  ...html.matchAll(
    /<a\s+href="preview\.html\?story=([^"]+)"[^>]*class="work-card[^>]*>([\s\S]*?)<\/a>/g,
  ),
];
if (cards.length !== 6) throw new Error(`Expected six authoritative cards, got ${cards.length}`);
const media = [];
const posts = cards.map(([, slug, card], index) => {
  const [, source, alt] = card.match(/<img src="([^"]+)" alt="([^"]*)"/);
  const title = clean(card.match(/class="work-title[^"]*">([\s\S]*?)<\/div>/)[1]);
  const excerpt = clean(card.match(/class="work-desc[^"]*">([\s\S]*?)<\/div>/)[1]);
  const path = source.replace(/^\.\.\//, '');
  const original = manifest.entries.find((entry) =>
    entry.assets.some((asset) => asset.path === path),
  );
  if (!original) throw new Error(`Image not in source audit: ${path}`);
  const hash = createHash('sha256').update(`visual-fixture:${slug}`).digest('hex');
  const id = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
  media.push({
    id,
    storage_path: `${id}.png`,
    filename: path.split('/').at(-1),
    mime_type: 'image/png',
    size: 1,
    alt,
    caption: '',
    _source: path,
  });
  return {
    id,
    slug,
    title,
    excerpt,
    dek: '',
    subtype: '',
    category: index < 3 ? 'work' : 'blog',
    status: 'published',
    featured: true,
    sort_order: index,
    body: null,
    cover_media_id: id,
    cover_media: { alt },
    cover_caption: '',
    published_at: '2026-11-01T00:00:00Z',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    seo_title: '',
    seo_description: '',
    post_tags: [],
  };
});
// Card metadata is exact HTML fixture data only. Article bodies use actual audited extraction.
for (let i = 0; i < posts.length; i++) {
  const src = cards[i][2].match(/<img src="([^"]+)"/)[1].replace(/^\.\.\//, '');
  const entry = manifest.entries.find((e) => e.assets.some((a) => a.path === src));
  posts[i].body = JSON.parse(await readFile(resolve(root, entry.extraction, 'body.json'), 'utf8'));
}
const json = (res, value) => {
  res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(value));
};
const filter = (rows, params) =>
  rows.filter((row) =>
    [...params].every(([key, value]) => {
      if (['select', 'order', 'offset', 'limit'].includes(key)) return true;
      if (value.startsWith('eq.')) return String(row[key]) === value.slice(3);
      return false;
    }),
  );
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/health') return json(res, { testOnly: true, cards: posts.length });
    if (url.pathname === '/rest/v1/posts') return json(res, filter(posts, url.searchParams));
    if (url.pathname === '/rest/v1/media')
      return json(
        res,
        filter(media, url.searchParams).map((row) =>
          Object.fromEntries(Object.entries(row).filter(([key]) => key !== '_source')),
        ),
      );
    if (url.pathname === '/rest/v1/settings' || url.pathname === '/rest/v1/tags')
      return json(res, []);
    if (url.pathname === '/rest/v1/rpc/media_is_public') return json(res, true);
    if (url.pathname === '/rest/v1/rpc/is_admin') return json(res, false);
    let relative;
    if (/^\/storage\/v1\/object\/(?:authenticated\/)?writing-media\//.test(url.pathname)) {
      const row = media.find(
        (m) => m.storage_path === decodeURIComponent(url.pathname.split('/').at(-1)),
      );
      if (row) relative = row._source;
    } else if (url.pathname === '/design/index.html') relative = 'design/index.html';
    else if (url.pathname.startsWith('/work/'))
      relative = decodeURIComponent(url.pathname.slice(1));
    if (!relative) {
      res.writeHead(404);
      res.end();
      return;
    }
    const file = await realpath(resolve(root, relative));
    if (
      !file.startsWith(root + sep) ||
      !(file.endsWith('.png') || relative === 'design/index.html')
    ) {
      res.writeHead(403);
      res.end();
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, {
      'content-type': file.endsWith('.png') ? 'image/png' : 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    });
    res.end(data);
  } catch (error) {
    res.writeHead(500);
    res.end('Visual fixture request failed');
    console.error(error.message);
  }
});
server.listen(Number(process.env.VISUAL_FIXTURE_PORT || 4174), '127.0.0.1', () =>
  console.log(
    'TEST ONLY: six source cards and images at http://127.0.0.1:4174; reference /design/index.html',
  ),
);
