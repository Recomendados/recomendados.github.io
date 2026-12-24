// Recomendados · enlaces directos de JustWatch (Cloudflare Worker)
// GET /?q=<título>&y=<año>&imdb=<tt…>&tmdb=<id>&k=<movie|tv>
// Devuelve { offers: [{ n, t, m, u }] }: plataforma, código, tipo (FLATRATE, RENT, BUY, FREE, ADS) y enlace directo.
// Solo responde a la app (CORS) y guarda cada respuesta un día en la caché de Cloudflare.

const ORIGINS = ['https://mgalarraga77.github.io', 'http://localhost:8777'];
const GQL = 'https://apis.justwatch.com/graphql';
const QUERY = `query Buscar($filter: TitleFilter!, $country: Country!, $language: Language!, $first: Int!) {
  popularTitles(country: $country, filter: $filter, first: $first) {
    edges { node {
      objectType
      content(country: $country, language: $language) { title originalReleaseYear externalIds { imdbId tmdbId } }
      offers(country: $country, platform: WEB) { monetizationType standardWebURL package { clearName technicalName } }
    } }
  }
}`;

const cors = o => ({
  'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
  'Access-Control-Allow-Methods': 'GET',
  'Vary': 'Origin',
});
const json = (body, o, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(o), ...extra } });
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export default {
  async fetch(req, env, ctx) {
    const o = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(o) });
    if (req.method !== 'GET') return json({ error: 'método' }, o, 405);
    const url = new URL(req.url), p = url.searchParams;
    const q = (p.get('q') || '').slice(0, 120).trim(), y = +p.get('y') || 0;
    const imdb = /^tt\d{5,12}$/.test(p.get('imdb') || '') ? p.get('imdb') : '';
    const tmdb = /^\d{1,9}$/.test(p.get('tmdb') || '') ? p.get('tmdb') : '';
    const kind = p.get('k') === 'tv' ? 'SHOW' : p.get('k') === 'movie' ? 'MOVIE' : '';
    if (!q) return json({ error: 'falta el título' }, o, 400);

    // Caché de un día por consulta
    const key = new Request(`https://cache.local/jw?q=${encodeURIComponent(norm(q))}&y=${y}&imdb=${imdb}&tmdb=${tmdb}&k=${kind}`);
    const cache = caches.default, hit = await cache.match(key);
    if (hit) { const b = await hit.json(); return json(b, o, 200, { 'X-Cache': 'HIT' }) }

    let data;
    try {
      const r = await fetch(GQL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (Recomendados)' },
        body: JSON.stringify({ query: QUERY, variables: { filter: { searchQuery: q, ...(kind ? { objectTypes: [kind] } : {}) }, country: 'ES', language: 'es', first: 8 } }),
      });
      data = await r.json();
      if (!r.ok || data.errors) return json({ error: 'JustWatch', detail: (data.errors || [])[0]?.message || r.status }, o, 502);
    } catch (e) { return json({ error: 'JustWatch', detail: String(e).slice(0, 200) }, o, 502) }

    const nodes = (data.data?.popularTitles?.edges || []).map(e => e.node).filter(Boolean);
    const ok = n => {
      const c = n.content || {}, x = c.externalIds || {};
      if (imdb && x.imdbId) return x.imdbId === imdb;
      if (tmdb && x.tmdbId) return String(x.tmdbId) === tmdb;
      return norm(c.title) === norm(q) && (!y || !c.originalReleaseYear || Math.abs(c.originalReleaseYear - y) <= 1);
    };
    const best = nodes.find(ok) || null;
    const seen = new Set(), offers = [];
    for (const f of best?.offers || []) {
      const u = f.standardWebURL, n = f.package?.clearName;
      if (!u || !n || !/^https:\/\//.test(u)) continue;
      const k = n + '|' + f.monetizationType; if (seen.has(k)) continue; seen.add(k);
      offers.push({ n, t: f.package?.technicalName || '', m: f.monetizationType || '', u });
    }
    const body = { title: best?.content?.title || '', year: best?.content?.originalReleaseYear || 0, offers };
    ctx.waitUntil(cache.put(key, new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=86400' } })));
    return json(body, o);
  },
};
