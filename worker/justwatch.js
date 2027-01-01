// Recomendados · enlaces directos de JustWatch (Cloudflare Worker)
// GET /?q=<título>&y=<año>&imdb=<tt…>&tmdb=<id>&k=<movie|tv>
// Devuelve { offers: [{ n, t, m, u }] }: plataforma, código, tipo (FLATRATE, RENT, BUY, FREE, ADS) y enlace directo.
// Solo responde a la app (CORS) y guarda cada respuesta un día en la caché de Cloudflare.

const ORIGINS = ['https://recomendados.github.io', 'http://localhost:8777'];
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

// Inicio de sesión en la tele («TV y dispositivos de entrada limitada» de Google).
// El ID es público; el secreto se guarda como secreto del Worker (TV_SECRET), nunca en el código.
const TV_ID = '410335489398-0v3q70ug4ubtff910n7kgausbd0kptbv.apps.googleusercontent.com';
const TV_SECRET = '';

const cors = o => ({
  'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
  'Access-Control-Allow-Methods': 'GET, POST',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Vary': 'Origin',
});
const json = (body, o, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(o), ...extra } });
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export default {
  async fetch(req, env, ctx) {
    const o = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(o) });
    const url = new URL(req.url), p = url.searchParams;
    if (url.pathname === '/tv/code' || url.pathname === '/tv/token') return tvAuth(req, url.pathname, o, env);
    if (url.pathname.startsWith('/t/')) return sharePage(url, ctx);
    if (req.method !== 'GET') return json({ error: 'método' }, o, 405);
    const q = (p.get('q') || '').slice(0, 120).trim(), y = +p.get('y') || 0;
    const imdb = /^tt\d{5,12}$/.test(p.get('imdb') || '') ? p.get('imdb') : '';
    const tmdb = /^\d{1,9}$/.test(p.get('tmdb') || '') ? p.get('tmdb') : '';
    const kind = p.get('k') === 'tv' ? 'SHOW' : p.get('k') === 'movie' ? 'MOVIE' : '';
    // País: España por defecto; Bulgaria para quien tiene HBO Max de allí (se busca por el título original)
    const country = p.get('c') === 'BG' ? 'BG' : 'ES', lang = country === 'BG' ? 'en' : 'es';
    if (!q) return json({ error: 'falta el título' }, o, 400);

    // Caché de un día por consulta
    const key = new Request(`https://cache.local/jw?q=${encodeURIComponent(norm(q))}&y=${y}&imdb=${imdb}&tmdb=${tmdb}&k=${kind}${country === 'ES' ? '' : '&c=' + country}`);
    const cache = caches.default, hit = await cache.match(key);
    if (hit) { const b = await hit.json(); return json(b, o, 200, { 'X-Cache': 'HIT' }) }

    // Si JustWatch nos ha cortado hace poco, no insistir durante 10 minutos (así se recupera antes)
    const blockKey = new Request('https://cache.local/jw-bloqueado');
    if (await cache.match(blockKey)) return json({ error: 'JustWatch', detail: 'en pausa' }, o, 503);
    const pause = () => ctx.waitUntil(cache.put(blockKey, new Response('1', { headers: { 'Cache-Control': 'public, max-age=600' } })));
    let data;
    try {
      const r = await fetch(GQL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (Recomendados)' },
        body: JSON.stringify({ query: QUERY, variables: { filter: { searchQuery: q, ...(kind ? { objectTypes: [kind] } : {}) }, country, language: lang, first: 8 } }),
      });
      const txt = await r.text();
      try { data = JSON.parse(txt) } catch (e) { pause(); return json({ error: 'JustWatch', detail: 'respuesta no válida (' + r.status + ')' }, o, 502) }
      if (r.status === 429 || r.status === 403) { pause(); return json({ error: 'JustWatch', detail: r.status }, o, 502) }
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

// Flujo de Google para teles: la tele pide un código, la persona lo escribe en google.com/device
// desde el móvil y la tele recibe un token de identidad con el que entra en Firebase.
async function tvAuth(req, path, o, env) {
  if (req.method !== 'POST') return json({ error: 'método' }, o, 405);
  if (!ORIGINS.includes(o)) return json({ error: 'origen' }, o, 403);
  const id = env.TV_ID || TV_ID, secret = env.TV_SECRET || TV_SECRET;
  if (!id || !secret) return json({ error: 'sin configurar' }, o, 503);
  let body = {}; try { body = await req.json() } catch (e) { }
  const form = path === '/tv/code'
    ? { client_id: id, scope: 'openid email profile' }
    : { client_id: id, client_secret: secret, device_code: String(body.device_code || '').slice(0, 400), grant_type: 'urn:ietf:params:oauth:grant-type:device_code' };
  const r = await fetch(path === '/tv/code' ? 'https://oauth2.googleapis.com/device/code' : 'https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form),
  });
  const j = await r.json().catch(() => ({}));
  if (path === '/tv/code') return json(r.ok ? { device_code: j.device_code, user_code: j.user_code, url: j.verification_url, expires_in: j.expires_in, interval: j.interval } : { error: j.error || r.status }, o, r.ok ? 200 : 502);
  return json(j.id_token ? { id_token: j.id_token } : { error: j.error || 'error' }, o, 200);
}

// Enlace para compartir un título fuera de la app (#86): /t/m603?de=Miguel
// Da a WhatsApp, Telegram, etc. la portada y el título (Open Graph) y lleva a la persona a la app, a la ficha de ese título.
// La clave de TMDB es la misma clave pública (de solo lectura) que usa la app en el navegador.
const APP = 'https://recomendados.github.io/';
const TMDB_KEY = '95fe8c79675782797092b13316eab5da';
const BOOKS_KEY = 'AIzaSyC3d6pKw8SylsyQcSpiQJ6g-v1CY8mJIRU';
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function titleInfo(t) {
  const c = t[0], id = t.slice(1);
  if (c === 'm' || c === 's') {
    const r = await fetch(`https://api.themoviedb.org/3/${c === 's' ? 'tv' : 'movie'}/${id}?api_key=${TMDB_KEY}&language=es-ES`, { cf: { cacheTtl: 86400 } });
    if (!r.ok) return null; const j = await r.json();
    return { title: j.title || j.name, year: (j.release_date || j.first_air_date || '').slice(0, 4), kind: c === 's' ? 'Serie' : 'Película', desc: j.overview, img: j.poster_path ? 'https://image.tmdb.org/t/p/w500' + j.poster_path : '' };
  }
  if (c === 'g') {
    const r = await fetch(`https://www.googleapis.com/books/v1/volumes/${encodeURIComponent(id)}?key=${BOOKS_KEY}`, { cf: { cacheTtl: 86400 } });
    if (!r.ok) return null; const i = (await r.json()).volumeInfo || {}, l = i.imageLinks || {};
    return { title: i.title, year: (i.publishedDate || '').slice(0, 4), kind: 'Libro' + ((i.authors || []).length ? ' de ' + i.authors.slice(0, 2).join(', ') : ''), desc: String(i.description || '').replace(/<[^>]+>/g, ' '), img: (l.thumbnail || l.smallThumbnail || '').replace(/^http:/, 'https:').replace('&edge=curl', '') };
  }
  if (c === 'o') {
    const r = await fetch(`https://openlibrary.org/works/${encodeURIComponent(id)}.json`, { cf: { cacheTtl: 86400 } });
    if (!r.ok) return null; const j = await r.json();
    return { title: j.title, year: '', kind: 'Libro', desc: typeof j.description === 'string' ? j.description : j.description?.value, img: j.covers?.[0] ? `https://covers.openlibrary.org/b/id/${j.covers[0]}-L.jpg` : '' };
  }
  return null;
}
async function sharePage(url, ctx) {
  const t = url.pathname.slice(3), de = (url.searchParams.get('de') || '').slice(0, 40);
  if (!/^([ms]\d{1,9}|[go][A-Za-z0-9_-]{1,40})$/.test(t)) return Response.redirect(APP, 302);
  const cache = caches.default, key = new Request(url.toString());
  const hit = await cache.match(key); if (hit) return hit;
  const info = await titleInfo(t).catch(() => null);
  const go = APP + '?t=' + encodeURIComponent(t) + (de ? '&de=' + encodeURIComponent(de) : '');
  const name = info?.title || 'un título';
  const head = `${de ? de + ' te recomienda' : 'Te recomiendan'} «${name}»${info?.year ? ' (' + info.year + ')' : ''}`;
  const desc = [info?.kind, (info?.desc || '').replace(/\s+/g, ' ').trim().slice(0, 200)].filter(Boolean).join(' · ') || 'Libros, series y películas que no queremos olvidar.';
  const imgU = info?.img || APP + 'og.jpg';
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(head)} · Recomendados</title>
<meta property="og:type" content="website"><meta property="og:site_name" content="Recomendados">
<meta property="og:title" content="${esc(head)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(imgU)}"><meta property="og:url" content="${esc(url.toString())}">
<meta name="twitter:card" content="summary"><meta name="description" content="${esc(desc)}">
<meta http-equiv="refresh" content="0;url=${esc(go)}"><link rel="canonical" href="${esc(go)}">
<style>body{font-family:system-ui,sans-serif;background:#d7263d;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center}a{color:#fff}</style></head>
<body><p>Abriendo <a href="${esc(go)}">${esc(name)} en Recomendados</a>…</p><script>location.replace(${JSON.stringify(go)})</script></body></html>`;
  const res = new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=86400', 'X-Robots-Tag': 'noindex' } });
  if (info) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
