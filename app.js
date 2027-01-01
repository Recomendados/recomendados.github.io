import { CONFIG } from './config.js';
import { UNIVERSOS } from './sagas.js?v=20261221a';
import { NOVEDADES } from './novedades.js?v=20270101g';
import { IS_TV } from './tv.js?v=20270101g';
import * as SN from './sintonia.js?v=20270101g';

const FB = 'https://www.gstatic.com/firebasejs/13.4.0/';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = encodeURIComponent;
const K = { libro: { n: 'Libro', c: 'Autor/a', s: ['Por leer', 'Leyendo', 'Leído'] }, serie: { n: 'Serie', c: 'Creador / cadena', s: ['Por ver', 'Viendo', 'Vista'] }, peli: { n: 'Película', c: 'Director/a', s: ['Por ver', 'Viendo', 'Vista'] } };
const ST = ['pendiente', 'empezado', 'terminado'];
const PAL = [['#2b2d6e', '#ffc145'], ['#d7263d', '#fff1d6'], ['#0f5257', '#f6d8ae'], ['#3d1f4f', '#ff9fb6'], ['#1d3557', '#a8dadc'], ['#e85d04', '#1b1a2e'], ['#5e2bff', '#f1f0ff'], ['#1b1a2e', '#ff6b6b']];
const ICON = { libro: '<path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3z"/><path d="M21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/>', serie: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 3l4 4 4-3"/>', peli: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>' };
const TABS = ['mi-lista', 'grupo', 'recomendaciones', 'descubrir'];
const WEEK = 7 * 864e5;

const S = { famView: 'comun', otherId: null, other: [], otherUnsub: null, statsSent: '', tab: 'mi-lista', kind: 'todo', status: 'todos', q: '', box: 'in', mine: [], fam: [], inbox: [], sent: [], mem: {}, fichas: {}, sugg: [], hidden: {}, uid: null, perfil: null, g: null, groups: {}, gv: {}, busyK: new Set(), lerr: {}, sheet: '', cur: null, form: null, loaded: false };
S.agrupar = true; S.orden = 'recientes'; S.soloMias = false;
// ?bienvenida en el enlace abre la bienvenida una sola vez: se quita del enlace nada más leerlo
// (si se quedaba, volvía a salir al recargar la app o al guardar algo en la lista)
S.wantOnb = new URLSearchParams(location.search).has('bienvenida');
// Enlace a un título compartido fuera de la app (#86): ?t=m603 (película), s1399 (serie), g<id> (Google Books) u o<id> (Open Library); &de=quién lo manda
{ const u = new URL(location.href), t = u.searchParams.get('t') || '';
  if (/^([ms]\d{1,9}|[go][A-Za-z0-9_-]{1,40})$/.test(t)) { try { sessionStorage.setItem('rec.wantT', JSON.stringify({ t, de: (u.searchParams.get('de') || '').slice(0, 40) })) } catch (e) { } }
  if (u.searchParams.has('t') || u.searchParams.has('de')) { u.searchParams.delete('t'); u.searchParams.delete('de'); history.replaceState(history.state, '', u.pathname + u.search + u.hash) } }
const wantT = () => { try { return JSON.parse(sessionStorage.getItem('rec.wantT') || 'null') } catch (e) { return null } };
if (S.wantOnb) try { const u = new URL(location.href); u.searchParams.delete('bienvenida'); history.replaceState(history.state, '', u.pathname + u.search + u.hash) } catch (e) { }
try { const p = JSON.parse(localStorage.getItem('rec.prefs2') || '{}'); if (p.kind) S.kind = p.kind; if (p.status) S.status = p.status; if (p.agrupar === false) S.agrupar = false; if (p.orden) S.orden = p.orden; if (p.soloMias) S.soloMias = true } catch (e) { }
if (IS_TV) S.kind = 'todo';
const savePrefs = () => { try { localStorage.setItem('rec.prefs2', JSON.stringify({ kind: S.kind, status: S.status, agrupar: S.agrupar, orden: S.orden, soloMias: S.soloMias })) } catch (e) { } };

/* ---------- utilidades ---------- */
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ICON.peli}</svg>`;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100) || 'x';
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || '')) ? String(u) : '';
const cleanId = v => String(v ?? '').replace(/[^\w-]/g, '').slice(0, 60);
const fkey = it => it.ref?.src === 'tmdb' ? `tmdb-${it.ref.type === 'tv' ? 'tv' : 'movie'}-${cleanId(it.ref.id)}` : it.ref?.src === 'gb' ? `gb-${String(it.ref.id).replace(/[^\w-]/g, '')}` : it.ref?.src === 'ol' ? `ol-${String(it.ref.id).replace(/[^\w-]/g, '')}` : `t-${it.kind || 'peli'}-${slug(it.title)}`;
const fichaOf = it => S.fichas[fkey(it)] || null;
const IMG_HOSTS = /^https:\/\/(image\.tmdb\.org|books\.google\.com|books\.googleusercontent\.com|covers\.openlibrary\.org)\//;
const safeImg = u => IMG_HOSTS.test(String(u || '')) && safeUrl(u) ? String(u) : '';
const posterOf = it => safeImg(it.poster) || safeImg(fichaOf(it)?.poster) || '';
// Notas sobre 10 (medias estrellas). Las antiguas (1–5) se leen multiplicadas por 2.
const r10 = (n10, n5) => n10 != null && Math.round(n10 / 2) === (n5 || 0) ? n10 : (n5 || 0) * 2;
const myNota = it => r10(it.nota, it.rating);
const voteOf = (f, uid) => r10(f?.notas?.[uid], f?.votos?.[uid]);
const avgAll = f => { const ids = new Set([...Object.keys(f?.votos || {}), ...Object.keys(f?.notas || {})]); const v = [...ids].map(u => voteOf(f, u)).filter(n => n > 0); return v.length ? { a: (v.reduce((s, n) => s + n, 0) / v.length).toFixed(1), n: v.length } : null };
const isLegacy = g => String(g || '').startsWith('legado-');
const myVote = key => S.perfil?.notas?.[key] ?? 0;
// Media de la nota en el grupo actual: votos de cada miembro en el grupo (o, en «Familia», los antiguos de quien aún no se ha pasado a la versión nueva).
function avgK(key) {
  const f = S.fichas[key], leg = isLegacy(S.g), ids = leg ? new Set([...Object.keys(S.mem), ...Object.keys(S.legacyMem || {})]) : Object.keys(S.mem);
  const v = [...ids].map(uid => S.gv[uid] ? (S.gv[uid].notas?.[key] || 0) : (leg ? voteOf(f, uid) : 0)).filter(n => n > 0);
  return v.length ? { a: (v.reduce((s, n) => s + n, 0) / v.length).toFixed(1), n: v.length } : null;
}
const starsTxt = n => '★'.repeat(Math.floor(n / 2)) + (n % 2 ? '½' : '');
const halfStars = (act, cur) => `<div class="rate" role="group" aria-label="Tu nota" data-cur="${cur || 0}"${act === 'rate' || act === 'vote' || act === 'fnota' || act === 'ovote' ? ' data-toggle="1"' : ''}>${[1, 2, 3, 4, 5].map(k => `<span class="st ${cur >= 2 * k ? 'f' : cur === 2 * k - 1 ? 'h' : ''}"><button type="button" data-act="${act}" data-v="${2 * k - 1}" aria-label="${k - 1} estrella${k - 1 === 1 ? '' : 's'} y media (${2 * k - 1} de 10)"></button><button type="button" data-act="${act}" data-v="${2 * k}" aria-label="${k} estrella${k > 1 ? 's' : ''} (${2 * k} de 10)"></button></span>`).join('')}<span class="rn">${cur ? cur + '/10' : ''}</span></div>`;
// Estrellas: al pasar el ratón (o al moverte con el teclado o el mando) se ve la nota que vas a poner
// (mitad izquierda de una estrella = media estrella), y al tocar cambian al momento, sin esperar a que se guarde.
function paintRate(r, v) {
  r.querySelectorAll('.st').forEach((st, i) => { st.classList.toggle('f', v >= 2 * (i + 1)); st.classList.toggle('h', v === 2 * i + 1) });
  const rn = r.querySelector('.rn'); if (rn) rn.textContent = v ? v + '/10' : '';
}
const rateBtn = e => e.target?.closest?.('.rate .st button');
const ratePreview = b => { const r = b.closest('.rate'); r.classList.add('preview'); paintRate(r, +b.dataset.v) };
const rateRestore = (e, r) => { if (r && !r.contains(e.relatedTarget)) { r.classList.remove('preview'); paintRate(r, +r.dataset.cur || 0) } };
document.addEventListener('pointerover', e => { const b = rateBtn(e); if (b && e.pointerType === 'mouse') ratePreview(b) });
document.addEventListener('pointerout', e => rateRestore(e, e.target?.closest?.('.rate')));
document.addEventListener('focusin', e => { const b = rateBtn(e); if (b && b.matches(':focus-visible')) ratePreview(b) });
document.addEventListener('focusout', e => rateRestore(e, e.target?.closest?.('.rate')));
document.addEventListener('click', e => {
  const b = rateBtn(e); if (!b) return; const r = b.closest('.rate'), v = +b.dataset.v, nv = r.dataset.toggle && +r.dataset.cur === v ? 0 : v;
  r.dataset.cur = nv; r.classList.remove('preview'); paintRate(r, nv);
}, true);
const meta = it => [K[it.kind]?.n, it.creator || fichaOf(it)?.creator, it.year || fichaOf(it)?.year].filter(Boolean).join(' · ');
const who = id => id === S.uid ? 'ti' : (S.mem[id]?.alias || Object.values(S.groups).map(x => x.mem?.[id]?.alias).find(Boolean) || S.legacyMem?.[id]?.alias || (gone(id) ? 'un antiguo miembro' : 'alguien'));
// Quien ya no está en el grupo (se fue o eliminó su cuenta): lo que aportó se queda, como «antiguo miembro»
const gone = id => !!(id && S.g && Object.keys(S.mem || {}).length && !S.mem[id] && !S.legacyMem?.[id]);
const comName = c => c.uid === S.uid ? 'Tú' : gone(c.uid) ? 'Antiguo miembro' : (c.alias || who(c.uid));
const whoEnv = (x, id) => { const w = who(id); return w !== 'alguien' ? w : (id === x.from ? x.fromAlias : x.toAlias) || 'alguien' };
// Nombre del grupo. Mientras llega de la base de datos se usa el último que se vio en este dispositivo
// (así, al cargar, la cabecera no enseña unos segundos un nombre que no es, como «Familia»).
const gCache = (g, n) => { try { if (n) localStorage.setItem('rec.gn.' + g, n); else return localStorage.getItem('rec.gn.' + g) || '' } catch (e) { return '' } };
const gName = (g, fb = 'Grupo') => { const n = S.groups[g]?.doc?.nombre; if (n) return n; return gCache(g) || fb };
const match = it => !S.q || norm([it.title, it.creator, it.by, it.note].join(' ')).includes(norm(S.q));
const clean = o => JSON.parse(JSON.stringify(o, (k, v) => v === undefined ? null : v));
// Fecha relativa y siempre con la hora: «hoy, 14:05», «ayer, 21:30», «lunes, 18:02», «12 dic, 14:05» («12 dic 2025, 14:05» si es de otro año)
function ago(ms) {
  if (!ms) return ''; const d = new Date(ms), t = new Date();
  const days = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  const h = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const day = days <= 0 ? 'hoy' : days === 1 ? 'ayer' : days < 7 ? d.toLocaleDateString('es-ES', { weekday: 'long' })
    : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(d.getFullYear() !== t.getFullYear() ? { year: 'numeric' } : {}) });
  return day + ', ' + h;
}
document.addEventListener('error', e => { if (e.target?.tagName === 'IMG') e.target.remove() }, true);
function toast(m) { const t = $('#toast'); t.textContent = m; clearTimeout(S.tt); S.tt = setTimeout(() => t.textContent = '', 2600) }
function note(m) { $('#note').textContent = m }
function coverHTML(it, det) {
  const p = posterOf(it), [b, f] = PAL[hash(it.title || '') % PAL.length];
  // En la ficha sale al momento la pequeña (ya está en caché de la lista) y se cambia por una más nítida cuando llega (#85)
  const m = det && p ? safeImg(midImg(p)) : '';
  return `<span class="cv gen" style="--b:${b};--f:${f}">${svg(it.kind)}<span style="display:grid;gap:6px"><b>${esc(it.title)}</b>${it.creator ? `<i>${esc(it.creator)}</i>` : ''}</span>${p ? `<img class="poster" src="${esc(p)}"${m && m !== p ? ` data-hi="${esc(m)}"` : ''} alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</span>`;
}
const midImg = u => {
  if (u.includes('image.tmdb.org')) return u.replace(/\/t\/p\/w(92|154|185|342)\//, '/t/p/w500/');
  if (u.includes('covers.openlibrary.org')) return u.replace(/-[SM]\.jpg$/, '-L.jpg');
  if (u.includes('books.google')) return u.replace(/&zoom=\d/, '&zoom=1').replace(/&fife=[^&]*/, '') + '&fife=w500-h750';
  return u;
};
function upgradeImgs(root) { root?.querySelectorAll('img[data-hi]').forEach(im => { const hi = im.dataset.hi; delete im.dataset.hi; const pre = new Image(); pre.referrerPolicy = 'no-referrer'; pre.onload = () => { if (im.isConnected && pre.naturalWidth > im.naturalWidth) im.src = hi }; pre.src = hi }) }

/* ---------- fuentes externas ---------- */
const img = (p, s = 'w342') => p ? `https://image.tmdb.org/t/p/${s}${p}` : '';
async function tmdb(path, params = {}) {
  const key = CONFIG.tmdbKey; if (!key) throw new Error('Falta la clave de TMDB');
  const u = new URL('https://api.themoviedb.org/3' + path), h = {};
  if (key.length > 60) h.Authorization = 'Bearer ' + key; else u.searchParams.set('api_key', key);
  u.searchParams.set('language', 'es-ES');
  for (const [k, v] of Object.entries(params)) if (v !== '' && v != null) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: h }); if (!r.ok) throw new Error('TMDB ' + r.status); return r.json();
}
const gbImg = l => { const u = l?.thumbnail || l?.smallThumbnail; return u ? u.replace(/^http:/, 'https:').replace('&edge=curl', '') : '' };
async function gbooks(path, params = {}) {
  const u = new URL('https://www.googleapis.com/books/v1' + path);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (CONFIG.booksKey) u.searchParams.set('key', CONFIG.booksKey);
  const r = await fetch(u); if (!r.ok) { if (r.status === 429 || r.status === 403) S.gbDown = true; throw new Error('Google Books ' + r.status) } return r.json();
}
const olCover = id => id ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : '';
async function olSearch(q, creator, n = 8) {
  const u = new URL('https://openlibrary.org/search.json');
  if (creator) { if (q) u.searchParams.set('title', q); u.searchParams.set('author', creator.split(',')[0]) } else u.searchParams.set('q', q);
  u.searchParams.set('limit', String(n)); u.searchParams.set('fields', 'key,title,author_name,first_publish_year,cover_i,ratings_count,edition_count');
  const r = await fetch(u); if (!r.ok) throw new Error('Open Library ' + r.status);
  return ((await r.json()).docs || []).filter(d => d.title && d.key).map(d => ({ kind: 'libro', ref: { src: 'ol', id: d.key.split('/').pop() }, title: d.title, creator: (d.author_name || []).slice(0, 2).join(', '), year: d.first_publish_year ? String(d.first_publish_year) : '', poster: olCover(d.cover_i), rc: (d.ratings_count || 0) + (d.edition_count || 0) }));
}
async function bookSearch(q, creator, n = 8) {
  if (!S.gbDown) {
    try {
      const j = await gbooks('/volumes', { q: creator ? `intitle:${q} inauthor:${creator.split(',')[0]}` : q, maxResults: String(n), printType: 'books' });
      const res = (j.items || []).map(v => { const i = v.volumeInfo || {}; return { kind: 'libro', ref: { src: 'gb', id: v.id }, title: i.title || '', creator: (i.authors || []).slice(0, 2).join(', '), year: (i.publishedDate || '').slice(0, 4), poster: gbImg(i.imageLinks), rc: i.ratingsCount || 0 } }).filter(x => x.title);
      if (res.length) return res;
    } catch (e) { }
  }
  return olSearch(q, creator, n);
}
async function searchTitles(kind, q, year) {
  if (kind === 'libro') return bookSearch(q, '', 8);
  const type = kind === 'serie' ? 'tv' : 'movie';
  const j = await tmdb(`/search/${type}`, { query: q, include_adult: 'false', [type === 'tv' ? 'first_air_date_year' : 'primary_release_year']: year || '' });
  return (j.results || []).slice(0, 8).map(r => ({ kind, ref: { src: 'tmdb', type, id: r.id }, title: r.title || r.name, creator: '', year: (r.release_date || r.first_air_date || '').slice(0, 4), poster: img(r.poster_path), orig: r.original_title || r.original_name || '' }));
}
async function tmdbData(ref) {
  const j = await tmdb(`/${ref.type}/${ref.id}`, { append_to_response: 'external_ids,watch/providers,recommendations' + (ref.type === 'movie' ? ',credits,release_dates' : ',content_ratings') });
  if (ref.type === 'movie') setCol(ref.id, j.belongs_to_collection);
  const es = j['watch/providers']?.results?.ES || {}, seen = new Set(), plataformas = [];
  for (const [arr, t] of [[es.flatrate, 'suscripción'], [es.free, 'gratis'], [es.ads, 'gratis'], [es.rent, 'alquiler'], [es.buy, 'compra']])
    for (const p of arr || []) { const k = p.provider_name + '|' + t; if (!seen.has(k)) { seen.add(k); plataformas.push({ n: p.provider_name, t, logo: p.logo_path || '' }) } }
  const creator = ref.type === 'movie' ? (j.credits?.crew || []).filter(c => c.job === 'Director').map(c => c.name).slice(0, 2).join(', ') : ((j.created_by || []).map(c => c.name).slice(0, 2).join(', ') || j.networks?.[0]?.name || '');
  const imdbId = j.external_ids?.imdb_id || j.imdb_id || '';
  let imdb = null, imdbVotes = null;
  if (imdbId && CONFIG.omdbKey) { try { const o = await (await fetch(`https://www.omdbapi.com/?i=${enc(imdbId)}&apikey=${enc(CONFIG.omdbKey)}`)).json(); if (o.imdbRating && o.imdbRating !== 'N/A') { imdb = o.imdbRating; imdbVotes = o.imdbVotes || null } } catch (e) { } }
  return {
    ref, poster: img(j.poster_path) || null, year: (j.release_date || j.first_air_date || '').slice(0, 4), creator, imdbId, imdb, imdbVotes,
    edad: edadES(j, ref.type), tmdb: j.vote_average ? j.vote_average.toFixed(1) : null, jw: safeUrl(es.link) || null, plataformas, sinopsis: (j.overview || '').slice(0, 700), origTitle: j.original_title || j.original_name || '',
    recs: (j.recommendations?.results || []).slice(0, 12).map(r => ({ ref: { src: 'tmdb', type: ref.type, id: r.id }, kind: ref.type === 'tv' ? 'serie' : 'peli', title: r.title || r.name || '', year: (r.release_date || r.first_air_date || '').slice(0, 4), poster: img(r.poster_path) }))
  };
}
// Calificación por edades en España (TP, 7, 12, 16, 18)
const normEdad = c => { c = String(c || '').trim().toUpperCase(); if (!c) return ''; if (/^(TP|A|AI|APTA|ALL|0)$/.test(c)) return 'TP'; const n = parseInt(c, 10); if (n >= 18) return '18'; if (n >= 16) return '16'; if (n >= 12) return '12'; if (n >= 7) return '7'; if (n >= 0) return 'TP'; if (/^X/.test(c)) return '18'; return '' };
function edadES(j, type) {
  if (type === 'tv') return normEdad((j.content_ratings?.results || []).find(x => x.iso_3166_1 === 'ES')?.rating);
  const ds = ((j.release_dates?.results || []).find(x => x.iso_3166_1 === 'ES')?.release_dates || []).filter(x => x.certification);
  return normEdad((ds.find(x => x.type === 3) || ds.find(x => x.type === 4) || ds[0])?.certification);
}
const edadOf = it => { const f = fichaOf(it); return f && 'edad' in f ? f.edad : (it.edad ?? null) };
const EDAD_T = { TP: 'Todos los públicos', 7: 'No recomendada para menores de 7 años', 12: 'No recomendada para menores de 12 años', 16: 'No recomendada para menores de 16 años', 18: 'No recomendada para menores de 18 años' };
const edadHTML = it => { const e = it.kind === 'libro' ? '' : edadOf(it); return e ? `<i class="edad e${e}" title="${EDAD_T[e] || ''}" aria-label="${EDAD_T[e] || 'Edad ' + e}">${e}</i>` : '' };
// Completa la edad de las fichas que se crearon antes de guardarla
let edadBusy = false;
async function backfillEdad() {
  if (edadBusy) return; edadBusy = true;
  try {
    const seen = new Set(), todo = [...S.mine, ...S.fam, ...S.other].filter(it => { const f = fichaOf(it), k = fkey(it); if (!f || 'edad' in f || seen.has(k)) return false; const r = f.ref || it.ref; if (r?.src !== 'tmdb' || !/^\d+$/.test(String(r.id))) return false; seen.add(k); return true }).slice(0, 150);
    let i = 0;
    const worker = async () => { while (i < todo.length) { const it = todo[i++], f = fichaOf(it), r = f.ref || it.ref, type = r.type === 'tv' ? 'tv' : 'movie';
      try { const j = await tmdb(`/${type}/${r.id}/${type === 'tv' ? 'content_ratings' : 'release_dates'}`); const e = edadES(type === 'tv' ? { content_ratings: j } : { release_dates: j }, type); await mergeFicha(fkey(it), { edad: e }) } catch (e) { } } };
    await Promise.all([1, 2, 3, 4].map(worker));
  } finally { edadBusy = false }
}
async function olRating(title, author) {
  try {
    const u = `https://openlibrary.org/search.json?title=${enc(title)}${author ? '&author=' + enc(author.split(',')[0]) : ''}&fields=key,ratings_average,ratings_count,cover_i,first_publish_year,author_name&limit=1`;
    const d = (await (await fetch(u)).json()).docs?.[0]; if (!d) return {};
    return { ol: d.ratings_average ? d.ratings_average.toFixed(2) : null, olCount: d.ratings_count || null, olUrl: d.key ? 'https://openlibrary.org' + d.key : null, olCover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null, olYear: d.first_publish_year || null, olAuthor: (d.author_name || []).slice(0, 2).join(', ') };
  } catch (e) { return {} }
}
async function olWork(id) {
  const [w, rt] = await Promise.all([fetch(`https://openlibrary.org/works/${enc(id)}.json`).then(r => r.ok ? r.json() : {}).catch(() => ({})), fetch(`https://openlibrary.org/works/${enc(id)}/ratings.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}))]);
  const desc = typeof w.description === 'string' ? w.description : w.description?.value || '';
  return { sinopsis: desc.replace(/\s*\(\[source\][^)]*\)/g, '').slice(0, 700), cover: olCover(w.covers?.find(c => c > 0)), ol: rt.summary?.average ? Number(rt.summary.average).toFixed(2) : null, olCount: rt.summary?.count || null };
}
async function bookData(ref, it) {
  let out = {};
  if (ref?.src === 'gb') {
    try {
      const v = await gbooks('/volumes/' + enc(ref.id)), i = v.volumeInfo || {};
      const txt = new DOMParser().parseFromString(i.description || '', 'text/html').body.textContent || '';
      out = { ref, poster: gbImg(i.imageLinks) || null, year: (i.publishedDate || '').slice(0, 4), creator: (i.authors || []).slice(0, 2).join(', '), gb: i.averageRating ? Number(i.averageRating).toFixed(1) : null, gbCount: i.ratingsCount || null, gbUrl: safeUrl((i.infoLink || '').replace(/^http:/, 'https:')) || null, sinopsis: txt.slice(0, 700) };
    } catch (e) { out = { ref } }
  }
  if (ref?.src === 'ol') {
    const w = await olWork(ref.id);
    return { ref, poster: it.poster || w.cover || null, sinopsis: w.sinopsis, ol: w.ol, olCount: w.olCount, olUrl: `https://openlibrary.org/works/${ref.id}`, year: it.year || '', creator: it.creator || '' };
  }
  const ol = await olRating(it.title, out.creator || it.creator);
  return { ...out, ol: ol.ol || null, olCount: ol.olCount || null, olUrl: ol.olUrl || null, poster: out.poster || ol.olCover || null, year: out.year || (ol.olYear ? String(ol.olYear) : ''), creator: out.creator || ol.olAuthor || '' };
}

/* ---------- Firebase ---------- */
let F = {}, db, auth;
async function loadFirebase() {
  const [a, au, fs] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')]);
  F = { ...a, ...au, ...fs };
  const app = F.initializeApp(CONFIG.firebase);
  auth = F.getAuth(app); auth.languageCode = 'es';
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }) } catch (e) { db = F.getFirestore(app) }
}
const D = (...p) => F.doc(db, ...p);
const P = { mine: () => ['usuarios', S.uid, 'items'] };
// La lista común del grupo «Familia» (el antiguo) sigue en /familia; la de los demás, dentro del grupo.
const FAM = () => isLegacy(S.g) ? ['familia'] : ['grupos', S.g, 'lista'];
async function put(path, id, data) { await F.setDoc(D(...[].concat(path), id), clean(data)) }
async function patch(path, id, p) { await F.updateDoc(D(...[].concat(path), id), clean(p)) }
async function del(path, id) { await F.deleteDoc(D(...[].concat(path), id)) }
async function mergeFicha(key, data) { await F.setDoc(D('fichas', key), clean(data), { merge: true }) }
async function run(fn, ok) {
  try { await fn(); if (ok) toast(ok); return true } catch (e) {
    console.warn(e); toast(e?.code === 'permission-denied' ? 'No tienes permiso para hacer eso.' : 'No se pudo guardar. Inténtalo de nuevo.'); return false
  }
}

/* ---------- títulos compartidos por enlace ---------- */
const ICO_WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.5 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>';
const ICO_TG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2l-4.7-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3Z"/></svg>';
// Menú de compartir del sistema: solo en pantallas táctiles (en el ordenador suele fallar sin avisar).
// Si falla, se copia el enlace para que el botón nunca se quede sin hacer nada.
const CAN_SYS_SHARE = !!navigator.share && matchMedia('(pointer: coarse)').matches;
async function sysShare(data) {
  try { if (navigator.canShare && !navigator.canShare(data)) throw new Error('canShare'); await navigator.share(data) }
  catch (e) {
    if (e?.name === 'AbortError') return;
    try { await navigator.clipboard.writeText(data.url); toast('No se pudo abrir el menú de compartir: enlace copiado') } catch (e2) { toast('No se pudo compartir: ' + data.url) }
  }
}
const ICO_MORE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>';
const shareTok = it => { const r = tmdbRefOf(it); if (r) return (r.type === 'tv' ? 's' : 'm') + r.id; const b = it.ref?.src ? it.ref : fichaOf(it)?.ref; return b?.src === 'gb' ? 'g' + b.id : b?.src === 'ol' ? 'o' + b.id : '' };
async function sharedItem(t) {
  const c = t[0], id = t.slice(1);
  if (c === 'm' || c === 's') { const type = c === 's' ? 'tv' : 'movie', j = await tmdb(`/${type}/${id}`); return { kind: c === 's' ? 'serie' : 'peli', ref: { src: 'tmdb', type, id: +id }, title: j.title || j.name || '', year: (j.release_date || j.first_air_date || '').slice(0, 4), creator: '', poster: img(j.poster_path), syn: j.overview || '' } }
  if (c === 'g') { const u = new URL('https://www.googleapis.com/books/v1/volumes/' + encodeURIComponent(id)); if (CONFIG.booksKey) u.searchParams.set('key', CONFIG.booksKey); const r = await fetch(u); if (!r.ok) throw new Error('GB ' + r.status); const i = (await r.json()).volumeInfo || {}; return { kind: 'libro', ref: { src: 'gb', id }, title: i.title || '', creator: (i.authors || []).slice(0, 2).join(', '), year: (i.publishedDate || '').slice(0, 4), poster: gbImg(i.imageLinks), syn: String(i.description || '').replace(/<[^>]+>/g, ' ') } }
  if (c === 'o') { const r = await fetch(`https://openlibrary.org/works/${encodeURIComponent(id)}.json`); if (!r.ok) throw new Error('OL ' + r.status); const j = await r.json(); return { kind: 'libro', ref: { src: 'ol', id }, title: j.title || '', creator: '', year: '', poster: olCover(j.covers?.[0]), syn: typeof j.description === 'string' ? j.description : j.description?.value || '' } }
  throw new Error('enlace');
}
// Quien abre el enlace sin haber entrado ve el título encima de la pantalla de acceso
async function fillSharedPreview() {
  const w = wantT(), box = $('#shprev'); if (!w || !box) return;
  try {
    const it = await sharedItem(w.t); if (!$('#shprev')) return;
    box.innerHTML = `${it.poster ? `<img src="${esc(it.poster)}" alt="" referrerpolicy="no-referrer">` : ''}<div><p class="shk">${w.de ? esc(w.de) + ' te recomienda' : 'Te recomiendan'}</p><h3>${esc(it.title)}</h3><p class="mut small">${esc([(K[it.kind] || K.peli).n, it.year, it.creator].filter(Boolean).join(' · '))}</p>${it.syn ? `<p class="shs">${esc(it.syn.slice(0, 320))}${it.syn.length > 320 ? '…' : ''}</p>` : ''}<p class="small"><b>Entra o crea tu cuenta gratis</b> para guardarla en tu lista, ver dónde verla y compartir recomendaciones.</p></div>`;
  } catch (e) { box.remove() }
}
// Ya dentro de la app: se abre su ficha para guardarla o puntuarla
async function openShared() {
  const w = wantT(); if (!w) return;
  try { sessionStorage.removeItem('rec.wantT') } catch (e) { }
  let it; try { it = await sharedItem(w.t) } catch (e) { return toast('No se ha podido abrir el título del enlace.') }
  S.prev = S.prev || []; const x = { ...it, note: '', by: '', why: w.de ? `${w.de} te lo ha mandado por un enlace` : 'Te lo han mandado por un enlace', id: 'sh' + S.prev.length }; S.prev.push(x);
  openItem('prev', x.id);
}
// Compartir fuera: en el móvil, el menú de compartir del sistema; en el ordenador, WhatsApp, Telegram o copiar
function shareLinkOf(it) { const t = shareTok(it); if (!t) return null; const de = S.perfil?.alias || ''; const url = JW_URL.replace(/\/$/, '') + '/t/' + t + (de ? '?de=' + encodeURIComponent(de) : ''); const txt = `${de ? de + ' te recomienda' : 'Te recomiendo'} «${it.title}»${it.year ? ' (' + it.year + ')' : ''}`; return { url, txt } }
/* ---------- pantallas de acceso ---------- */
const gate = html => { $('#gate').innerHTML = `<div class="box">${html}</div>`; $('#gate').hidden = false; $('#app').hidden = true };
const GLOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
function showLogin(msg, mode = 'in', email = '', ok = false) {
  const sh = wantT() && !IS_TV;
  gate(`${sh ? '<div id="shprev" class="shprev"><p class="mut small">Cargando el título que te han mandado…</p></div>' : ''}<h2>Entra para empezar</h2><p class="mut">Con tu cuenta de Google o con cualquier email. Solo sirve para saber quién eres: tus listas se guardan a tu nombre.</p>
  ${IS_TV ? '<button class="gbtn" data-act="tvlogin">📱 Entrar con el móvil (cuenta de Google)</button>' : `<button class="gbtn" data-act="login">${GLOGO} Entrar con Google</button>`}
  <p class="mut small">o con email y contraseña</p>
  <form data-form="email" data-mode="${mode}"><label>Email<input name="email" type="email" autocomplete="email" required value="${esc(email)}"></label>
  <label>Contraseña${mode === 'up' ? ' (mínimo 8 caracteres)' : ''}<input name="pass" type="password" minlength="${mode === 'up' ? 8 : 6}" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" required></label>
  <button class="pri wide" type="submit">${mode === 'up' ? 'Crear cuenta' : 'Entrar'}</button></form>
  <div class="acts" style="justify-content:center"><button class="ghost sm" data-act="mode" data-v="${mode === 'up' ? 'in' : 'up'}">${mode === 'up' ? 'Ya tengo cuenta' : 'Crear cuenta nueva'}</button>${mode === 'up' ? '' : '<button class="ghost sm" data-act="reset">He olvidado la contraseña</button>'}</div>
  ${msg ? `<p class="${ok ? 'linked' : 'err'}">${esc(msg)}</p>` : ''}`);
  if (sh) fillSharedPreview();
}
const AUTH_ERR = { 'auth/invalid-credential': 'Email o contraseña incorrectos.', 'auth/wrong-password': 'Email o contraseña incorrectos.', 'auth/user-not-found': 'Email o contraseña incorrectos.', 'auth/invalid-login-credentials': 'Email o contraseña incorrectos.', 'auth/email-already-in-use': 'Ya hay una cuenta con ese email. Pulsa «Ya tengo cuenta».', 'auth/weak-password': 'La contraseña debe tener al menos 8 caracteres.', 'auth/password-does-not-meet-requirements': 'La contraseña debe tener al menos 8 caracteres.', 'auth/invalid-email': 'Ese email no es válido.', 'auth/too-many-requests': 'Demasiados intentos. Espera un poco y vuelve a probar.', 'auth/network-request-failed': 'Sin conexión. Revisa internet.' };
async function emailAuth(f) {
  const d = new FormData(f), email = String(d.get('email') || '').trim(), pass = String(d.get('pass') || ''), mode = f.dataset.mode;
  const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = mode === 'up' ? 'Creando cuenta…' : 'Entrando…';
  try { mode === 'up' ? await F.createUserWithEmailAndPassword(auth, email, pass) : await F.signInWithEmailAndPassword(auth, email, pass) }
  catch (e) { showLogin(AUTH_ERR[e?.code] || 'No se pudo entrar (' + (e?.code || 'error') + ').', mode, email) }
}
// En la tele: la persona escribe un código en google.com/device desde el móvil
let tvPoll = 0;
async function tvLogin() {
  clearTimeout(tvPoll);
  const api = JW_URL.replace(/\/$/, '');
  gate('<h2>Entrar con el móvil</h2><p class="mut">Pidiendo un código…</p>');
  let c;
  try { c = await (await fetch(api + '/tv/code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json() } catch (e) { c = {} }
  if (!c.user_code) { showLogin('No se pudo pedir el código (' + (c.error || 'sin conexión') + ').'); return }
  const until = Date.now() + (c.expires_in || 900) * 1000;
  gate(`<h2>Entrar con el móvil</h2>
   <ol class="tvsteps"><li>En el móvil, abre <b>${esc(String(c.url || 'google.com/device').replace(/^https?:\/\/(www\.)?/, ''))}</b></li><li>Escribe este código:</li></ol>
   <p class="tvcode">${esc(c.user_code)}</p>
   <p class="mut">Elige tu cuenta de Google y acepta. La tele entrará sola.</p>
   <div class="acts" style="justify-content:center"><button class="ghost" data-act="tvlogin">Pedir otro código</button><button class="ghost" data-act="tvcancel">Volver</button></div>`);
  const step = async (wait) => {
    if (Date.now() > until) { showLogin('El código ha caducado. Pide otro.'); return }
    let t = {};
    try { t = await (await fetch(api + '/tv/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device_code: c.device_code }) })).json() } catch (e) { }
    if (t.id_token) {
      try { await F.signInWithCredential(auth, F.GoogleAuthProvider.credential(t.id_token)) } catch (e) { showLogin('No se pudo entrar: ' + (e?.code || 'error')) }
      return;
    }
    if (t.error === 'access_denied') { showLogin('Has cancelado el acceso en el móvil.'); return }
    if (t.error === 'expired_token') { showLogin('El código ha caducado. Pide otro.'); return }
    tvPoll = setTimeout(() => step(t.error === 'slow_down' ? wait + 5 : wait), wait * 1000);
  };
  tvPoll = setTimeout(() => step(c.interval || 5), (c.interval || 5) * 1000);
}
function showSetup() {
  gate(`<h2>Falta configurar la app</h2><p class="mut">Rellena <code>config.js</code> con los datos de Firebase siguiendo el README del repositorio.</p>`);
}
/* ---------- vistas ---------- */
// Notas para ordenar: TMDB (libros: Google Books u Open Library, pasadas a 10), media de la app y la mía
const webNota = it => { const f = fichaOf(it); if (!f) return 0; if (f.tmdb) return +f.tmdb || 0; if (f.gb) return 2 * (+f.gb || 0); if (f.ol) return 2 * (+f.ol || 0); return 0 };
const appNota = it => +(avgK(fkey(it))?.a || 0);
const miNota = (it, ctx) => ctx === 'mine' || ctx === 'other' ? myNota(it) : myVote(fkey(it));
const yearOf = it => +(String(it.year || fichaOf(it)?.year || '').slice(0, 4)) || 0;
const ORDENES = { recientes: 'Más recientes', az: 'Alfabético', tmdb: 'Nota TMDB', app: 'Nota de la app', mia: 'Mi nota', anio: 'Año (más nuevo)', anioasc: 'Año (más antiguo)' };
function sorter(ctx) {
  const by = (f, desc = true) => (a, b) => { const x = f(a), y = f(b); if (!x && !y) return 0; if (!x) return 1; if (!y) return -1; return desc ? y - x : x - y };
  const name = (a, b) => norm(a.title).localeCompare(norm(b.title), 'es');
  switch (S.orden) {
    case 'az': return name;
    case 'tmdb': return (a, b) => by(webNota)(a, b) || name(a, b);
    case 'app': return (a, b) => by(appNota)(a, b) || by(webNota)(a, b) || name(a, b);
    case 'mia': return (a, b) => by(x => miNota(x, ctx))(a, b) || name(a, b);
    case 'anio': return (a, b) => by(yearOf)(a, b) || name(a, b);
    case 'anioasc': return (a, b) => by(yearOf, false)(a, b) || name(a, b);
    default: return (a, b) => isDone(a, ctx) - isDone(b, ctx) || (b.created || 0) - (a.created || 0);
  }
}
function filt(arr, ctx) { return arr.filter(it => (S.kind === 'todo' || it.kind === S.kind || (S.kind === 'saga' && sagaKeyOf(it))) && match(it) && (S.status === 'todos' || ((S.status === 'visto') === (ctx === 'fam' ? (it.seenBy || []).includes(S.uid) : it.status === 'terminado')))).sort(sorter(ctx)) }
const isDone = (it, ctx) => ctx === 'fam' ? (it.seenBy || []).includes(S.uid) : it.status === 'terminado';
function rtLine(it) {
  const f = fichaOf(it), a = avgK(fkey(it)), p = [];
  if (f?.imdb) p.push('IMDb ' + f.imdb); if (f?.gb) p.push('Google ' + f.gb); else if (f?.ol) p.push('OL ' + Number(f.ol).toFixed(1));
  const pv = provsOf(it), cw = myPlats().size ? canWatch(pv) : [];
  // Solo la cuenta con HBO Max Bulgaria: cuenta como una de sus plataformas (si no está ya en HBO Max España)
  if (bgOn() && tmdbType(it) && bgIn(it) && !cw.some(n => /max/i.test(n))) cw.push('HBO Max 🇧🇬');
  const subs = cw.length ? cw.slice(0, 2) : [...new Set((pv || []).filter(x => x.t === 'suscripción' || x.t === 'gratis').map(x => platOf(x.n) || x.n))].slice(0, 2);
  return (p.length || a ? `<span class="rt">${esc(p.join(' · '))}${a ? `${p.length ? ' · ' : ''}<b>App ${a.a}</b>` : ''}</span>` : '') + (subs.length ? `<span class="pl${cw.length ? ' mia' : ''}">${cw.length ? '▶ ' : ''}${esc(subs.join(', '))}</span>` : '');
}
function card(it, ctx) {
  const k = K[it.kind] || K.peli, done = ctx === 'fam' ? (it.seenBy || []).includes(S.uid) : it.status === 'terminado';
  const tag = ctx === 'mine' && it.status === 'empezado' ? `<em class="tag">${k.s[1]}</em>` : done && ctx !== 'sugg' ? `<em class="tag ok">${ctx === 'fam' ? (it.kind === 'libro' ? 'Leído por ti' : 'Visto por ti') : k.s[2]}</em>` : '';
  // En el grupo importa quién lo añadió; en las demás listas, quién lo recomendó
  const by = ctx === 'sugg' ? (it.showWhy ? it.why : '') : ctx === 'fam' && it.addedBy ? `Añadido por ${who(it.addedBy)}` : it.by ? `Recomendado por ${it.by}` : '';
  const nc = ctx === 'fam' ? comsOf(it.id).length : 0, nn = nc ? comsNew(it.id) : 0;
  return `<button class="card" data-act="open" data-ctx="${ctx}" data-id="${esc(it.id)}">${coverHTML(it)}${tag}<span class="t">${esc(it.title)}</span><span class="m">${edadHTML(it)}${esc(meta(it))}</span>${by ? `<span class="by">${esc(by)}</span>` : ''}${rtLine(it)}${nc ? `<span class="cm${nn ? ' cnew' : ''}">💬 ${nc}${nn ? ` · ${nn} ${nn === 1 ? 'nuevo' : 'nuevos'}` : ''}</span>` : ''}</button>`;
}
const stack = `<div class="stack" aria-hidden="true">${coverHTML({ title: 'Un libro', kind: 'libro' })}${coverHTML({ title: 'Esa serie', kind: 'serie' })}${coverHTML({ title: 'La peli', kind: 'peli' })}</div>`;
function empty(ctx, total) {
  if (total) return `<div class="empty"><h3>Nada por aquí</h3><p>No hay nada con estos filtros. Prueba con «Todos» o cambia el tipo.</p></div>`;
  const t = { mine: ['Tu lista está vacía', 'Apunta aquí lo que te recomienden: solo lo ves tú.'], fam: ['La lista del grupo está vacía', 'Lo que añadáis aquí lo ve todo el grupo.'] }[ctx];
  if (ctx === 'mine') return `<div class="empty">${stack}<h3>${t[0]}</h3><p>Marca unas cuantas que hayas visto y te gustaron, y empezaré a sugerirte cosas a tu gusto.</p><div class="acts" style="justify-content:center"><button class="pri" data-act="onbopen">Elegir en 30 segundos</button></div><div class="acts" style="justify-content:center"><button class="sm ghost" data-act="add">Añadir una a mano</button><button class="sm ghost" data-act="import">Importar una lista</button></div></div>`;
  return `<div class="empty">${stack}<h3>${t[0]}</h3><p>${t[1]}</p><div class="acts" style="justify-content:center"><button class="pri" data-act="add">Añadir la primera</button><button data-act="import">Importar una lista</button></div></div>`;
}
/* ---------- sagas ---------- */
// Universos preparados a mano (sagas.js) y colecciones de TMDB (Regreso al futuro, Harry Potter…)
const CU = new Map();
for (const u of UNIVERSOS) u.items.forEach((x, i) => { x.chrono = i; x.k = `tmdb-${x.type}-${x.id}`; x.kind = x.type === 'tv' ? 'serie' : 'peli'; x.ref = { src: 'tmdb', type: x.type, id: x.id }; CU.set(x.type + ':' + x.id, u) });
// Sagas creadas por cada persona (usuarios/{uid}/sagas): mandan sobre las de TMDB y las preparadas
let MYS = new Map(), MYBASE = new Map(), GS = new Map();
function indexMySagas() {
  MYS = new Map(); MYBASE = new Map(); GS = new Map();
  for (const sg of S.mySagas || []) { (sg.items || []).forEach(e => MYS.set(e.k, 's-' + sg.id)); if (sg.base) MYBASE.set(sg.base, 's-' + sg.id) }
  // Sagas que otras personas han compartido en el grupo actual (las mías ya están arriba)
  const mineIds = new Set((S.mySagas || []).map(x => x.id));
  for (const sg of S.gSagas || []) if (!mineIds.has(sg.id)) (sg.items || []).forEach(e => { if (!GS.has(e.k)) GS.set(e.k, 'gs-' + sg.id) });
}
const COLS = (() => { try { return JSON.parse(localStorage.getItem('rec.cols') || '{}') } catch (e) { return {} } })();
let colsT = null;
function setCol(id, c) { const v = c?.id ? { id: c.id, name: c.name || '' } : 0; if (JSON.stringify(COLS[id]) === JSON.stringify(v)) return; COLS[id] = v; clearTimeout(colsT); colsT = setTimeout(() => { try { localStorage.setItem('rec.cols', JSON.stringify(COLS)) } catch (e) { } render() }, 300) }
const tmdbType = it => it.ref?.src === 'tmdb' && /^\d+$/.test(String(it.ref.id)) ? (it.ref.type === 'tv' ? 'tv' : 'movie') : null;
function sagaKeyOf(it) {
  const own = MYS.get(fkey(it)); if (own) return own;
  const gk = GS.get(fkey(it)); if (gk) return MYBASE.get(gk) || gk;
  if (it.kind === 'libro') { const b = BS[fkey(it)]; return b?.s ? (MYBASE.get('b-' + b.s) || 'b-' + b.s) : null }
  const t = tmdbType(it); if (!t) return null;
  const u = CU.get(t + ':' + (+it.ref.id)); if (u) return MYBASE.get(u.key) || u.key;
  if (t === 'movie') { const c = COLS[it.ref.id]; if (c) return MYBASE.get('c-' + c.id) || 'c-' + c.id }
  return null;
}
/* ---------- sagas de libros (Wikidata: «parte de la serie» y su número) ---------- */
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || '') || d } catch (e) { return d } };
const BS = lsGet('rec.bs2', {}), BSM = lsGet('rec.bsm2', {});
let bsT = null; const saveBS = () => { clearTimeout(bsT); bsT = setTimeout(() => { try { localStorage.setItem('rec.bs2', JSON.stringify(BS)); localStorage.setItem('rec.bsm2', JSON.stringify(BSM)); localStorage.removeItem('rec.bs'); localStorage.removeItem('rec.bsm') } catch (e) { } }, 800) };
const sparql = q => fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { headers: { Accept: 'application/sparql-results+json' } }).then(r => { if (!r.ok) throw new Error('wd ' + r.status); return r.json() }).then(j => j.results?.bindings || []);
const qid = u => String(u || '').split('/').pop();
const sq = t => String(t).replace(/["\\]/g, ' ').slice(0, 150);
async function bookSeriesOf(it) {
  const f = fichaOf(it), title = String(it.title || '').split(/[:(]/)[0].trim(), last = norm(it.creator || f?.creator || '').split(' ').filter(Boolean).pop() || '';
  for (const lang of ['es', 'en']) {
    const rows = await sparql(`SELECT ?work ?workLabel ?series ?seriesLabel ?ord ?al WHERE { SERVICE wikibase:mwapi { bd:serviceParam wikibase:endpoint "www.wikidata.org"; wikibase:api "EntitySearch"; mwapi:search "${sq(title)}"; mwapi:language "${lang}". ?work wikibase:apiOutputItem mwapi:item. } ?work p:P179 ?st. ?st ps:P179 ?series. OPTIONAL { ?st pq:P1545 ?ord } OPTIONAL { ?work wdt:P50 ?a. ?a rdfs:label ?al. FILTER(LANG(?al) IN ("en", "mul", "es")) } SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } } LIMIT 40`);
    const good = rows.filter(r => r.al && (!last || norm(r.al.value).includes(last)));
    // Mejor la obra cuyo título coincide; si no, la primera del mismo autor
    const ok = good.find(r => core(r.workLabel?.value || '') === core(title)) || good[0] || (!last && rows.find(r => r.al));
    if (ok) return { s: qid(ok.series.value), n: /^Q\d+$/.test(ok.seriesLabel?.value || '') ? '' : ok.seriesLabel?.value || '', w: qid(ok.work.value), o: ok.ord ? parseFloat(ok.ord.value) : null, at: Date.now() };
  }
  return { s: null, at: Date.now() };
}
async function bookSeriesMembers(q) {
  const rows = await sparql(`SELECT ?m ?mLabel ?ord ?date ?auLabel ?sLabel WHERE { BIND(wd:${q} AS ?s) ?m p:P179 ?st. ?st ps:P179 wd:${q}. OPTIONAL { ?st pq:P1545 ?ord } ?m wdt:P50 ?au. OPTIONAL { ?m wdt:P577 ?date } SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } } LIMIT 400`);
  const m = new Map(); let name = '';
  for (const r of rows) {
    if (!name && r.sLabel?.value && !/^Q\d+$/.test(r.sLabel.value)) name = r.sLabel.value;
    const id = qid(r.m.value), t = r.mLabel?.value || '', au = r.auLabel?.value || ''; if (!t || /^Q\d+$/.test(t) || /^https?:/.test(au)) continue;
    const e = m.get(id) || { wd: id, k: 'wd-' + id, kind: 'libro', title: t, creator: au, ord: r.ord ? parseFloat(r.ord.value) : null, date: '' };
    const d = (r.date?.value || '').slice(0, 10); if (d && (!e.date || d < e.date)) e.date = d;
    m.set(id, e);
  }
  let list = [...m.values()];
  // Si la serie está numerada, solo los títulos numerados (fuera relatos sueltos, obras de teatro, etc.)
  if (list.filter(e => e.ord != null).length >= 2) list = list.filter(e => e.ord != null && Number.isInteger(e.ord));
  list.sort((a, b) => (a.ord ?? 999) - (b.ord ?? 999) || (a.date || '9').localeCompare(b.date || '9'));
  // Sin duplicados del mismo título (ediciones repetidas en Wikidata)
  const seenT = new Set(); list = list.filter(e => { const c = core(e.title); if (seenT.has(c)) return false; seenT.add(c); return true });
  return { name, list: list.map((e, i) => ({ ...e, chrono: i, poster: '', ref: null })) };
}
let bsBusy = false;
async function loadBookSeries() {
  if (bsBusy || !S.agrupar && S.kind !== 'saga') return; bsBusy = true;
  try {
    const now = Date.now(), fresh = b => b && now - b.at < (b.s ? 30 : 7) * 864e5;
    const todo = [...S.mine, ...S.fam, ...S.other].filter(it => it.kind === 'libro' && it.title && !fresh(BS[fkey(it)])).filter((it, i, a) => a.findIndex(x => fkey(x) === fkey(it)) === i).slice(0, 30);
    let changed = false;
    for (const it of todo) { try { BS[fkey(it)] = await bookSeriesOf(it); changed = true } catch (e) { break } }
    const qs = [...new Set(Object.values(BS).filter(b => b?.s).map(b => b.s))].filter(q => !BSM[q] || now - BSM[q].at > 30 * 864e5);
    for (const q of qs) { try { const name = Object.values(BS).find(b => b?.s === q)?.n || ''; const r = await bookSeriesMembers(q); BSM[q] = { name: r.name || name, list: r.list, at: Date.now() }; changed = true } catch (e) { break } }
    if (changed) { saveBS(); render(); if (S.sheet === 'saga') renderSaga() }
  } finally { bsBusy = false }
}
// Nombre de respaldo: lo que comparten los títulos («Harry Potter y la…» → «Harry Potter»)
function commonTitle(ts) {
  if (ts.length < 2) return ''; const w = ts.map(t => t.split(/\s+/)); let i = 0;
  while (w.every(x => x[i] && norm(x[i]) === norm(w[0][i]))) i++;
  const p = w[0].slice(0, i); while (p.length && /^(y|e|el|la|los|las|de|del|and|the|of|:|-)$/i.test(p[p.length - 1])) p.pop();
  return p.join(' ').replace(/[:,-]$/, '').trim();
}
// Une una entrega de una saga con un título de la lista (por clave, por obra de Wikidata o, en libros, por título)
function entryMatch(list, e) {
  return list.find(x => fkey(x) === e.k) || (e.wd && list.find(x => BS[fkey(x)]?.w === e.wd)) || (e.kind === 'libro' && list.find(x => x.kind === 'libro' && core(x.title) === core(e.title))) || null;
}

// Averigua en segundo plano a qué colección pertenece cada película de las listas
let colBusy = false, colAgain = false; const colFail = new Set();
async function loadCols() {
  if (!S.agrupar && S.kind !== 'saga') return; if (colBusy) { colAgain = true; return } colBusy = true;
  try {
    for (let round = 0; round < 10; round++) {
      colAgain = false;
      const ids = [...new Set([...S.mine, ...S.fam, ...S.other].filter(it => tmdbType(it) === 'movie' && !CU.has('movie:' + (+it.ref.id)) && COLS[it.ref.id] === undefined && !colFail.has(+it.ref.id)).map(it => +it.ref.id))].slice(0, 40);
      if (!ids.length) break;
      for (const id of ids) { try { const j = await tmdb(`/movie/${id}`); setCol(id, j.belongs_to_collection) } catch (e) { if (String(e).includes('404')) setCol(id, null); else colFail.add(id) } }
    }
  } finally { colBusy = false; if (colAgain) setTimeout(loadCols, 0) }
}
const colName = n => String(n || '').replace(/\s*[-–:]\s*Colecci[oó]n\s*$/i, '').replace(/^Colecci[oó]n\s+(de\s+)?/i, '').replace(/\s+Collection$/i, '').trim();
const COLP = {};
async function colParts(cid) {
  if (COLP[cid]) return COLP[cid];
  try { const c = JSON.parse(localStorage.getItem('rec.col.' + cid) || 'null'); if (c && Date.now() - c.at < 7 * 864e5) { c.parts.forEach((x, i) => { x.k = `tmdb-movie-${x.id}`; x.kind = 'peli'; x.ref = { src: 'tmdb', type: 'movie', id: x.id }; x.chrono = i }); return (COLP[cid] = c) } } catch (e) { }
  const j = await tmdb(`/collection/${cid}`);
  const c = { at: Date.now(), name: colName(j.name), parts: (j.parts || []).map(p => ({ type: 'movie', id: p.id, title: p.title || p.original_title || '', date: p.release_date || '', poster: p.poster_path || '' })) };
  c.parts.forEach((x, i) => { x.k = `tmdb-movie-${x.id}`; x.kind = 'peli'; x.ref = { src: 'tmdb', type: 'movie', id: x.id }; x.chrono = i });
  try { localStorage.setItem('rec.col.' + cid, JSON.stringify(c)) } catch (e) { }
  return (COLP[cid] = c);
}
const posterPath = u => { const m = String(u || '').match(/image\.tmdb\.org\/t\/p\/\w+(\/[^?#]+)/); return m ? m[1] : '' };
function sagaInfo(key) {
  if (key.startsWith('b-')) {
    const q = key.slice(2), m = BSM[q], name = m?.name || Object.values(BS).find(b => b?.s === q)?.n || commonTitle((m?.list || []).map(e => e.title)) || 'Saga';
    return { name, note: 'Saga de libros según Wikidata. «Orden de la saga» sigue la numeración de la serie.', entries: (m?.list || []).map(e => ({ ...e })), orders: [['crono', 'Orden de la saga'], ['estreno', 'Publicación']] };
  }
  if (key.startsWith('s-')) {
    const sg = (S.mySagas || []).find(x => 's-' + x.id === key);
    if (!sg) return { name: 'Saga', note: '', entries: [], orders: [['estreno', 'Estreno']] };
    const enG = (sg.comp || []).includes(S.g);
    return { name: sg.nombre, own: sg, note: enG ? `Saga creada por ti y compartida en «${gName(S.g)}»: el grupo la ve con tu orden y le llegan tus cambios.` : 'Saga creada por ti. Solo la ves tú; se aplica a tu lista y a las de tus grupos.', entries: (sg.items || []).map((e, i) => ({ ...e, chrono: i })), orders: [['crono', 'Mi orden'], ['estreno', 'Estreno']] };
  }
  if (key.startsWith('gs-')) {
    const sg = (S.gSagas || []).find(x => 'gs-' + x.id === key), a = sg?.autorAlias || who(sg?.autor) || 'su autor';
    if (!sg) return { name: 'Saga', note: 'Esta saga ya no está compartida en el grupo.', entries: [], orders: [['estreno', 'Estreno']] };
    return { name: sg.nombre, shared: sg, note: `Saga de ${a}, compartida en «${gName(S.g)}». Si la cambia, la verás actualizada.`, entries: (sg.items || []).map((e, i) => ({ ...e, chrono: i })), orders: [['crono', 'Orden de ' + a], ['estreno', 'Estreno']] };
  }
  if (key.startsWith('e-')) {
    const x = [...S.inbox, ...S.sent].find(y => 'e-' + y.id === key), inc = x && x.to === S.uid, a = x ? whoEnv(x, x.from) : '';
    if (!x) return { name: 'Saga', note: '', entries: [], orders: [['estreno', 'Estreno']] };
    return { name: x.title, env: x, inc, note: (inc ? `Te la envió ${a}` : `Se la enviaste a ${whoEnv(x, x.to)}`) + (x.note ? `: «${x.note}»` : '.'), entries: (x.items || []).map((e, i) => ({ ...e, chrono: i })), orders: [['crono', inc ? 'Orden de ' + a : 'Tu orden'], ['estreno', 'Estreno']] };
  }
  const u = UNIVERSOS.find(x => x.key === key);
  if (u) return { name: u.name, note: u.note, entries: u.items, orders: [['estreno', 'Estreno'], ['crono', 'Cronológico'], ...(u.machete ? [['machete', 'Orden Machete']] : [])], machete: u.machete };
  const cid = +key.slice(2), c = COLP[cid], nm = c?.name || colName(Object.values(COLS).find(x => x && x.id === cid)?.name) || 'Saga';
  return { name: nm, note: 'Entregas de la colección de TMDB.', entries: c?.parts || null, orders: [['estreno', 'Estreno']] };
}
const isSeen = (it, ctx) => !!it && (ctx === 'fam' ? (it.seenBy || []).includes(S.uid) : it.status === 'terminado');
// Portada elegida de una saga: en las mías va con la saga (y la ve el grupo si la comparto);
// en las demás (TMDB, preparadas, libros, compartidas por otros) se guarda en mi perfil y solo la veo yo.
// La portada la decide quien creó la saga. En las automáticas (TMDB, preparadas, libros), cada uno
// puede elegir la suya solo para «Mi lista»; en la del grupo se ve la automática.
function sagaCoverK(key, info, ctx) {
  if (info?.own) return info.own.portada || '';
  if (info?.shared) return info.shared.portada || '';
  if (key.startsWith('e-')) return '';
  return ctx === 'mine' ? S.perfil?.portadas?.[key] || '' : '';
}
const canCover = (key, info, ctx) => !!info?.own || (!info?.shared && !key.startsWith('e-') && !key.startsWith('gs-') && ctx === 'mine');
// Quién la recomienda: quien la compartió o, si no, quién añadió (o recomendó) sus entregas
function sagaBy(key, info, items, ctx) {
  if (info?.shared) return 'Compartida por ' + (info.shared.autorAlias || who(info.shared.autor));
  if (info?.own && (info.own.comp || []).includes(S.g) && ctx === 'fam') return 'Compartida por ti';
  const names = [...new Set(items.map(it => ctx === 'fam' ? (it.addedBy ? who(it.addedBy) : '') : (it.by || '')).filter(Boolean))];
  if (!names.length) return '';
  const list = names.length <= 2 ? names.join(' y ') : names.slice(0, 2).join(', ') + ' y ' + (names.length - 2) + ' más';
  return (ctx === 'fam' ? 'Añadida por ' : 'Recomendada por ') + list;
}
async function setSagaCover(k) {
  const key = S.saga.key, info = sagaInfo(key); if (!canCover(key, info, S.saga.ctx)) return;
  const cur = sagaCoverK(key, info, S.saga.ctx), v = cur === k ? '' : k;
  const ok = info.own
    ? await run(() => saveSaga(info.own, info.own.items || [], { portada: v }), v ? 'Portada de la saga cambiada' : 'Portada automática')
    : await run(() => F.setDoc(D('perfiles', S.uid), { portadas: { [key]: v } }, { merge: true }), v ? 'Portada de la saga cambiada' : 'Portada automática');
  if (ok) { if (!info.own) { S.perfil.portadas = { ...(S.perfil.portadas || {}), [key]: v } } renderSaga(); render() }
}
// `items`: las entregas que se ven con los filtros puestos; `full`: todas las que hay en la lista
// (el contador «X de N en la lista · Y vistas» no depende de filtros como «Vistas» o la búsqueda)
function sagaCard(key, items, ctx, full) {
  if (full?.length) items = full;
  const info = sagaInfo(key), total = info.entries?.length || 0, seen = items.filter(x => isSeen(x, ctx)).length;
  const e0 = sagaOrdered(info.entries?.length ? info : { ...info, entries: [] })[0];
  const ck = sagaCoverK(key, info, ctx), ce = ck && (info.entries || []).find(e => e.k === ck), sby = sagaBy(key, info, items, ctx);
  const asCover = e => ({ title: e.title || info.name, kind: e.kind || (e.type === 'tv' ? 'serie' : 'peli'), poster: e.poster ? (String(e.poster).startsWith('http') ? e.poster : img(e.poster)) : '' });
  const first = (ce && (entryMatch(items, ce) || asCover(ce))) || [...items].sort((a, b) => String(a.year || '').localeCompare(String(b.year || '')))[0] || (e0 ? asCover(e0) : { title: info.name, kind: 'peli', poster: '' });
  const pct = Math.round(100 * seen / (total || items.length || 1));
  return `<button class="card sagac" data-act="saga" data-ctx="${ctx}" data-v="${esc(key)}"><span class="sstack">${coverHTML(first)}<b class="sn">${items.length || total}</b></span><span class="t">${esc(info.name)}</span>${sby ? `<span class="by">${esc(sby)}</span>` : ''}<span class="m">${items.length}${total ? ' de ' + total : ''} en la lista · ${seen} ${key.startsWith('b-') ? (seen === 1 ? 'leído' : 'leídos') : seen === 1 ? 'vista' : 'vistas'}</span><span class="pbar" aria-hidden="true"><i style="width:${pct}%"></i></span></button>`;
}
// Iconos de los accesos de la ficha (mismo trazo para todos)
const dico = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const DI = { add: dico('<path d="M12 5v14M5 12h14"/>'), saga: dico('<path d="M12 3 3 8l9 5 9-5-9-5ZM3 12.5l9 5 9-5M3 17l9 5 9-5"/>'), play: dico('<path d="M8 5.5v13l10.5-6.5L8 5.5Z"/>'), sim: dico('<path d="M11 4l1.9 5.1L18 11l-5.1 1.9L11 18l-1.9-5.1L4 11l5.1-1.9L11 4ZM19 16v5M16.5 18.5h5"/>') };
function sagaLink(it, ctx) {
  const key = sagaKeyOf(it); if (!key) return '';
  const info = sagaInfo(key), n = info.entries?.length;
  return `<button class="dlink sg" data-act="saga" data-ctx="${ctx === 'fam' || ctx === 'other' ? ctx : 'mine'}" data-v="${esc(key)}" aria-label="Saga: ${esc(info.name)}${n ? `, ${n} entregas` : ''}">${DI.saga}<span>${esc(info.name)}</span>${n ? `<em>${n}</em>` : ''}</button>`;
}
function sagaLinkOrAdd(it, ctx) {
  const l = sagaLink(it, ctx); if (l) return l;
  return ctx === 'mine' || ctx === 'fam' ? `<button class="dlink" data-act="tosaga">${DI.add}<span>Añadir a saga</span></button>` : '';
}
async function openSaga(key, ctx) {
  if (ctx !== 'fam' && ctx !== 'other') ctx = 'mine';
  const u = UNIVERSOS.find(x => x.key === key) || /^(s|gs|e|b)-/.test(key);
  S.saga = { edit: false, q: '', key, ctx, order: S.saga?.key === key ? S.saga.order : (u ? 'crono' : 'estreno'), falta: S.saga?.key === key && ctx !== 'other' ? S.saga.falta : false };
  if (!u && key.startsWith('c-')) {
    const cid = +key.slice(2);
    if (!COLP[cid]) { openSheet('<h2 style="padding-right:40px">Cargando la saga…</h2>', 'saga'); try { await colParts(cid) } catch (e) { toast('No se pudo cargar la saga'); return } }
  }
  renderSaga(true);
}
function sagaActs(info) {
  const send = info.entries?.length ? '<button class="sm" data-act="sgsend">📤 Compartir…</button>' : '';
  if (info.own) { const enG = (info.own.comp || []).includes(S.g); return `<div class="acts"><button class="sm" data-act="sgedit">✏️ Editar</button>${S.g ? `<button class="sm" data-act="sgshare" data-v="${enG ? 'off' : 'on'}">${enG ? '🚫 Dejar de compartir en «' + esc(gName(S.g)) + '»' : '👥 Compartir con «' + esc(gName(S.g)) + '»'}</button>` : ''}${send}</div>` }
  if (info.env) return `<div class="acts">${info.inc && info.env.state !== 'guardada' ? `<button class="pri sm" data-act="keepsaga" data-id="${esc(info.env.id)}">Guardar en mis sagas</button>` : info.inc ? '<em class="mut small">Ya la guardaste en tus sagas.</em>' : ''}</div>`;
  return `<div class="acts">${send}<button class="sm ghost" data-act="sgcustom">✏️ ${info.shared ? 'Copiar a mis sagas' : 'Personalizar'}</button></div>`;
}
// Entregas en el orden propio de la saga (historia o, si no tiene, estreno)
const sagaOrdered = info => info.orders.some(o => o[0] === 'crono') ? [...info.entries].sort((a, b) => a.chrono - b.chrono) : [...info.entries].sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
function sendSaga() {
  const info = sagaInfo(S.saga.key); if (!info.entries?.length) return;
  const items = sagaOrdered(info).map(cleanEntry);
  openSend({ kind: 'saga', title: info.name, items, poster: items.find(e => e.poster)?.poster || '', creator: '', year: '' });
}
async function shareSaga(on) {
  const sg = sagaInfo(S.saga.key).own, g = S.g; if (!sg || !g) return;
  const comp = new Set(sg.comp || []); if (on) comp.add(g); else comp.delete(g);
  if (on && comp.size > 5) { toast('Puedes compartir una saga en 5 grupos como máximo.'); return }
  const ok = await run(async () => {
    if (!on) await del(['grupos', g, 'sagas'], sg.id);
    await saveSaga(sg, sg.items || [], { comp: [...comp] });
  }, on ? `Saga compartida con «${gName(g)}»` : 'Ya no se comparte en este grupo');
  if (ok) renderSaga();
}
async function keepSaga(id) {
  const x = S.inbox.find(y => y.id === id); if (!x) return;
  const sg = { id: nid(), nombre: String(x.title || 'Saga').slice(0, 80), base: '', creado: Date.now() };
  const ok = await run(async () => { await saveSaga(sg, x.items || []); await patch('envios', id, { state: 'guardada' }) }, 'Guardada en tus sagas');
  if (ok) { S.mySagas = [...(S.mySagas || []), sg]; indexMySagas(); S.saga = null; await openSaga('s-' + sg.id, 'mine'); render() }
}
// Todas las sagas: las compartidas en el grupo (de cualquiera) y las mías
function openSagaList() {
  const g = gName(S.g), mineIds = new Set((S.mySagas || []).map(x => x.id));
  const shared = (S.gSagas || []).slice().sort((a, b) => (b.act || 0) - (a.act || 0));
  const priv = (S.mySagas || []).filter(x => !(x.comp || []).includes(S.g)).sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
  const row = (key, nombre, n, sub) => `<button class="gitem" data-act="sagaopenl" data-v="${esc(key)}"><b>📚 ${esc(nombre)}</b><span>${n} ${n === 1 ? 'título' : 'títulos'}${sub ? ' · ' + esc(sub) : ''}</span></button>`;
  openSheet(`<h2 style="padding-right:40px">Sagas</h2>
  <h3 class="sth">Compartidas en «${esc(g)}»</h3>
  ${shared.length ? `<div class="glist">${shared.map(x => row(mineIds.has(x.id) ? 's-' + x.id : 'gs-' + x.id, x.nombre, (x.items || []).length, mineIds.has(x.id) ? 'tuya' : 'de ' + (x.autorAlias || who(x.autor)))).join('')}</div>` : `<p class="mut">Nadie ha compartido todavía una saga en «${esc(g)}». Abre una saga tuya y pulsa «Compartir con «${esc(g)}»».</p>`}
  <h3 class="sth">Tus sagas${priv.length ? ' (solo las ves tú)' : ''}</h3>
  ${priv.length ? `<div class="glist">${priv.map(x => row('s-' + x.id, x.nombre, (x.items || []).length, (x.comp || []).length ? 'compartida en otro grupo' : '')).join('')}</div>` : '<p class="mut">Aún no tienes sagas propias. Créalas desde la ficha de una película con «Añadir a saga», o personaliza una de las automáticas.</p>'}`, 'sagalist');
}
function sagaRows() {
  const { key, ctx, order, falta } = S.saga, info = sagaInfo(key), list = ctx === 'fam' ? S.fam : ctx === 'other' ? S.other : S.mine, today = new Date().toISOString().slice(0, 10);
  const find = e => entryMatch(list, e);
  let es = (info.entries || []).map(e => ({ ...e, it: find(e) }));
  if (order === 'estreno') es.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  else if (order === 'crono') es.sort((a, b) => a.chrono - b.chrono);
  else if (order === 'machete') es = info.machete.map(id => es.find(e => e.id === id && e.type === 'movie')).filter(Boolean);
  if (S.saga.edit) es = (info.entries || []).map(e => ({ ...e, it: find(e) }));
  const all = es; if (falta) es = es.filter(e => !isSeen(e.it, ctx));
  return { info, all, es, today };
}
function renderSaga(fresh) {
  const { key, ctx, order, falta } = S.saga, { info, all, es, today } = sagaRows();
  const seen = all.filter(e => isSeen(e.it, ctx)).length, inList = all.filter(e => e.it).length;
  const next = all.find(e => !isSeen(e.it, ctx) && released(e));
  const missing = all.filter(e => !e.it && released(e));
  const ro = ctx === 'other', where = ctx === 'fam' ? 'la lista del grupo' : ro ? 'la lista de ' + who(S.otherId) : 'tu lista';
  const row = e => {
    const st = e.it ? (isSeen(e.it, ctx) ? `<em class="ok">✓ ${e.it.kind === 'libro' ? 'Leído' : 'Vista'}</em>` : ctx === 'mine' && e.it.status === 'empezado' ? `<em>${e.it.kind === 'libro' ? 'Leyendo' : 'Viendo'}</em>` : '<em>Pendiente</em>') : '';
    const n = ctx === 'mine' && e.it ? myNota(e.it) : 0;
    const i = (info.entries || []).findIndex(x => x.k === e.k), last = (info.entries || []).length - 1;
    const act = S.saga.edit ? `<span class="eda"><button class="sm ghost" data-act="sgmove" data-v="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir ${esc(e.title)}">↑</button><button class="sm ghost" data-act="sgmove" data-v="${i}" data-d="1" ${i === last ? 'disabled' : ''} aria-label="Bajar ${esc(e.title)}">↓</button><button class="sm ghost" data-act="sgdrop" data-v="${i}" aria-label="Quitar ${esc(e.title)} de la saga">✕</button></span>`
      : e.it ? `<button class="sm" data-act="sagaopen" data-v="${esc(e.it.id)}">Abrir</button>` : ro ? '' : (released(e) ? `<button class="sm ghost" data-act="sagaadd" data-v="${esc(e.k)}" aria-label="Añadir ${esc(e.title)}">Añadir</button>` : '<span class="mut small">Próximamente</span>');
    if (IS_TV) {
      // En la tele: cada entrega se elige entera (OK abre su ficha); las que no están en la lista solo se ven
      const inner = `${e.poster ? `<img src="${esc(e.poster.startsWith('http') ? e.poster : img(e.poster, 'w92'))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="ph"></span>'}<span class="st"><b>${esc(e.title)}</b><span>${esc((e.date || '').slice(0, 4))}${e.kind === 'serie' || e.type === 'tv' ? ' · Serie' : ''}${n ? ' · ' + starsTxt(n) : ''}</span>${st}</span>`;
      return e.it ? `<li class="tvs${next && e === next ? ' nx' : ''}"><button class="sgo" data-act="sagaopen" data-v="${esc(e.it.id)}">${inner}<span class="go" aria-hidden="true">›</span></button></li>`
        : `<li class="off${next && e === next ? ' nx' : ''}">${inner}<span class="mut small">${released(e) ? 'No está en ' + where : 'Próximamente'}</span></li>`;
    }
    const ck = sagaCoverK(key, info, ctx), isC = ck === e.k;
    const cvb = !ro && !S.saga.edit && canCover(key, info, ctx) && (e.poster || e.it) ? `<button class="cvb" data-act="sgcover" data-v="${esc(e.k)}" aria-pressed="${isC}" title="${isC ? 'Volver a la portada automática' : 'Usar su portada para la saga'}">${isC ? '★ Portada de la saga' : 'Usar como portada'}</button>` : '';
    return `<li class="${e.it ? '' : 'off'}${next && e === next ? ' nx' : ''}">${e.poster ? `<img src="${esc(e.poster.startsWith('http') ? e.poster : img(e.poster, 'w92'))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="ph"></span>'}<span class="st"><b>${esc(e.title)}</b><span>${esc((e.date || '').slice(0, 4))}${e.kind === 'serie' || e.type === 'tv' ? ' · Serie' : e.kind === 'libro' ? ' · Libro' : ''}${n ? ' · ' + starsTxt(n) : ''}</span>${st}${cvb}</span>${act}</li>`;
  };
  if (IS_TV) {
    // Tele: solo lo que se usa con el mando; primero las entregas y, al final, el orden
    openSheet(`<h2 style="padding-right:40px">${esc(info.name)}</h2>
    <p class="mut">${seen} de ${all.length} ${key.startsWith('b-') ? 'leídos' : 'vistas'} · ${inList} en ${where}</p>
    ${next ? `<p class="snext">Siguiente: <b>${esc(next.title)}</b></p>` : seen && seen === all.filter(released).length ? '<p class="snext">¡Saga al día! 🎉</p>' : ''}
    <ol class="slist">${es.map(row).join('') || '<li class="mut">Nada por ver. 👏</li>'}</ol>
    ${info.orders.length < 2 ? '' : `<div class="seg" role="group" aria-label="Orden">${info.orders.map(([v, t]) => `<button data-act="sagaorder" data-v="${v}" aria-pressed="${order === v}">${t}</button>`).join('')}</div>`}`, 'saga', !fresh);
    if (fresh) setTimeout(() => { const b = $('#shb .slist li.nx .sgo') || $('#shb .slist .sgo'); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'center' }) } }, 30);
    return;
  }
  openSheet(`<h2 style="padding-right:40px">${esc(info.name)}</h2>
  ${ro || S.saga.edit ? '' : `<div class="sctx"><span class="mut small" id="sctxl">Ver lo que hay en:</span><div class="seg" role="group" aria-labelledby="sctxl"><button data-act="sagactx" data-v="mine" aria-pressed="${ctx === 'mine'}">Mi lista</button><button data-act="sagactx" data-v="fam" aria-pressed="${ctx === 'fam'}">La del grupo</button></div></div>`}
  <p class="mut">${ro ? esc(who(S.otherId)) + (key.startsWith('b-') ? ' ha leído ' : ' ha visto ') + seen + ' de ' + all.length : seen + ' de ' + all.length + (key.startsWith('b-') ? ' leídos' : ' vistas')} · ${inList} en ${where}</p>
  ${ro ? '' : next ? `<p class="snext">Siguiente: <b>${esc(next.title)}</b></p>` : seen && seen === all.filter(released).length ? '<p class="snext">¡Saga al día! 🎉</p>' : ''}
  ${info.orders.length < 2 ? '' : `<div class="seg" role="group" aria-label="Orden">${info.orders.map(([v, t]) => `<button data-act="sagaorder" data-v="${v}" aria-pressed="${order === v}">${t}</button>`).join('')}</div>`}
  ${ro ? '' : S.saga.edit ? sagaEditTop(info) : `<label class="toggle sml"><input type="checkbox" data-act="sagafalta" ${falta ? 'checked' : ''}> Solo lo que me falta por ver</label>`}
  ${order === 'machete' ? '<p class="mut small">Solo los episodios: IV, V, II, III, VI, VII, VIII y IX.</p>' : ''}
  <ol class="slist">${es.map(row).join('') || '<li class="mut">Nada por ver. 👏</li>'}</ol>
  ${S.saga.edit || ro ? '' : sagaActs(info)}
  ${!S.saga.edit && !ro && missing.length ? `<button class="pri wide" data-act="sagaaddall">${missing.length === 1 ? 'Añadir la que falta' : `Añadir las ${missing.length} que faltan`} a ${where}</button>` : ''}
  <p class="mut small">${esc(info.note)}</p>`, 'saga', !fresh);
  if (S.saga.edit && S.saga.q) runSagaSearch();
}
const released = e => { const d = e.date || ''; if (!d) return true; return d.slice(0, 10) <= new Date().toISOString().slice(0, 10) };
const SGP = () => ['usuarios', S.uid, 'sagas'];
const entryOf = it => ({ k: fkey(it), kind: it.kind, title: it.title, date: String(it.year || fichaOf(it)?.year || ''), poster: posterOf(it) || it.poster || '', ref: it.ref || null, creator: it.creator || '' });
const cleanEntry = e => ({ k: e.k, kind: e.kind || (e.type === 'tv' ? 'serie' : 'peli'), title: String(e.title || '').slice(0, 200), date: String(e.date || '').slice(0, 10), poster: e.poster ? (e.poster.startsWith('http') ? e.poster : img(e.poster)) : '', ref: e.ref || null, creator: String(e.creator || '').slice(0, 200) });
async function saveSaga(sg, items, extra = {}) {
  const data = { nombre: sg.nombre, base: sg.base || '', items: items.map(cleanEntry), creado: sg.creado || Date.now(), ...(sg.comp?.length ? { comp: sg.comp } : {}), ...(sg.portada ? { portada: sg.portada } : {}), ...extra };
  if (!data.comp?.length) delete data.comp;
  // La portada solo vale si sigue en la saga
  if (!data.portada || !data.items.some(e => e.k === data.portada)) delete data.portada;
  await F.setDoc(D(...SGP(), sg.id), data);
  sg.items = data.items; Object.assign(sg, extra); indexMySagas();
  await Promise.all((data.comp || []).map(g => F.setDoc(D('grupos', g, 'sagas', sg.id), { nombre: data.nombre, items: data.items, autor: S.uid, autorAlias: S.perfil?.alias || '', act: Date.now(), ...(data.portada ? { portada: data.portada } : {}) }).catch(e => console.warn(e))));
}
function sagaEditTop(info) {
  return `<form data-form="sgname" class="sgname"><label>Nombre<input name="nombre" maxlength="80" required value="${esc(info.name)}"></label><button class="sm" type="submit">Guardar nombre</button></form>
  <p class="mut small">Ordena con ↑ ↓ en el orden de la historia (el orden de estreno sale solo de las fechas). Con ✕ quitas un título de la saga.</p>
  <label>Añadir títulos<input id="sgq" type="search" placeholder="Busca una película, serie o libro" value="${esc(S.saga.q || '')}" autocomplete="off"></label>
  <div id="sgres" class="sgres"></div>
  <div class="acts"><button class="pri sm" data-act="sgdone">Hecho</button><button class="sm danger" data-act="sgdel">Borrar la saga</button></div>`;
}
let sgT = null;
function onSagaQuery(v) { S.saga.q = v; clearTimeout(sgT); sgT = setTimeout(runSagaSearch, 350) }
async function runSagaSearch() {
  const q = (S.saga?.q || '').trim(), box = $('#sgres'); if (!box) return;
  if (q.length < 2) { box.innerHTML = ''; S.sgRes = []; return }
  const info = sagaInfo(S.saga.key), have = new Set((info.entries || []).map(e => e.k));
  const local = [...S.mine, ...S.fam].filter(it => norm(it.title).includes(norm(q))).map(entryOf);
  let web = [];
  try { const j = await tmdb('/search/multi', { query: q }); web = (j.results || []).filter(r => (r.media_type === 'movie' || r.media_type === 'tv') && (r.title || r.name)).slice(0, 8).map(r => ({ k: `tmdb-${r.media_type}-${r.id}`, kind: r.media_type === 'tv' ? 'serie' : 'peli', title: r.title || r.name, date: r.release_date || r.first_air_date || '', poster: r.poster_path ? img(r.poster_path) : '', ref: { src: 'tmdb', type: r.media_type, id: r.id }, creator: '' })) } catch (e) { }
  const seen = new Set(), res = [...local, ...web].filter(e => e.k && !have.has(e.k) && !seen.has(e.k) && seen.add(e.k)).slice(0, 10);
  if ((S.saga?.q || '').trim() !== q || !$('#sgres')) return;
  S.sgRes = res;
  $('#sgres').innerHTML = res.length ? res.map((e, i) => `<button class="sgr" data-act="sgpick" data-v="${i}">${e.poster ? `<img src="${esc(e.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="ph"></span>'}<span><b>${esc(e.title)}</b><span class="mut small">${esc(String(e.date).slice(0, 4))} · ${esc((K[e.kind] || K.peli).n)}</span></span><i>＋</i></button>`).join('') : '<p class="mut small">Sin resultados.</p>';
}
async function addEntry(e) {
  if (!e) return; const sg = sagaInfo(S.saga.key).own; if (!sg) return;
  const items = [...(sg.items || [])]; if (items.some(x => x.k === e.k)) return;
  // Se coloca por fecha entre los que ya hay; luego se puede mover
  let at = items.findIndex(x => x.date && e.date && x.date > e.date); if (at < 0) at = items.length;
  items.splice(at, 0, e);
  if (await run(() => saveSaga(sg, items), 'Añadido a la saga')) { S.saga.q = ''; renderSaga() }
}
async function moveEntry(i, d) {
  const sg = sagaInfo(S.saga.key).own; if (!sg) return; const items = [...sg.items], j = i + d;
  if (j < 0 || j >= items.length) return; [items[i], items[j]] = [items[j], items[i]];
  if (await run(() => saveSaga(sg, items))) renderSaga();
}
async function dropEntry(i) {
  const sg = sagaInfo(S.saga.key).own; if (!sg) return; const items = sg.items.filter((_, x) => x !== i);
  if (await run(() => saveSaga(sg, items), 'Quitado de la saga')) renderSaga();
}
async function deleteSaga() {
  const sg = sagaInfo(S.saga.key).own; if (!sg) return;
  if (!await ask(`¿Borrar la saga «${sg.nombre}»? Los títulos siguen en tus listas.`, 'Borrar', true)) return;
  if (await run(async () => { await Promise.all((sg.comp || []).map(g => del(['grupos', g, 'sagas'], sg.id).catch(e => console.warn(e)))); await del(SGP(), sg.id) }, 'Saga borrada')) { S.mySagas = S.mySagas.filter(x => x.id !== sg.id); indexMySagas(); closeSheet(); render() }
}
async function customizeSaga() {
  const key = S.saga.key, info = sagaInfo(key); if (!info.entries) return;
  const order = sagaOrdered(info);
  const sg = { id: nid(), nombre: info.name, base: key.startsWith('e-') ? '' : key, creado: Date.now() };
  if (await run(() => saveSaga(sg, order), 'Ahora puedes cambiar esta saga a tu gusto')) {
    S.mySagas = [...(S.mySagas || []), sg]; indexMySagas();
    S.saga = { ...S.saga, key: 's-' + sg.id, order: 'crono', edit: true, q: '' }; renderSaga(); render();
  }
}
async function renameSaga(f) {
  const nombre = String(new FormData(f).get('nombre') || '').trim(), sg = sagaInfo(S.saga.key).own; if (!nombre || !sg) return;
  if (await run(() => saveSaga(sg, sg.items, { nombre }), 'Nombre guardado')) { sg.nombre = nombre; renderSaga(); render() }
}
// Desde la ficha de un título: meterlo en una saga propia
function openToSaga() {
  const it = S.cur?.it; if (!it) return; S.toSagaIt = it;
  const mine = (S.mySagas || []).filter(sg => !(sg.items || []).some(e => e.k === fkey(it)));
  openSheet(`<h2 style="padding-right:40px">Añadir «${esc(it.title)}» a una saga</h2>
  ${mine.length ? `<div class="glist">${mine.map(sg => `<button class="gitem" data-act="tosagapick" data-v="${esc(sg.id)}"><b>${esc(sg.nombre)}</b><span>${(sg.items || []).length} títulos</span></button>`).join('')}</div>` : '<p class="mut">Aún no tienes sagas propias.</p>'}
  <h3 class="sth">Nueva saga</h3>
  <form data-form="newsaga"><label>Nombre<input name="nombre" maxlength="80" required placeholder="Pelis de Nolan, Navidad, Indiana Jones…" value="${esc(sagaKeyOf(it) && !sagaKeyOf(it).startsWith('s-') ? sagaInfo(sagaKeyOf(it)).name : '')}"></label><button class="pri" type="submit">Crear saga con este título</button></form>`, 'tosaga', true);
}
async function putInSaga(id) {
  const sg = (S.mySagas || []).find(x => x.id === id), it = S.toSagaIt; if (!sg || !it) return;
  const e = entryOf(it), items = [...(sg.items || [])]; let at = items.findIndex(x => x.date && e.date && x.date > e.date); if (at < 0) at = items.length; items.splice(at, 0, e);
  if (await run(() => saveSaga(sg, items), 'Añadido a «' + sg.nombre + '»')) openSaga('s-' + sg.id, S.cur?.ctx);
}
async function newSaga(f) {
  const nombre = String(new FormData(f).get('nombre') || '').trim(), it = S.toSagaIt; if (!nombre || !it) return;
  const sg = { id: nid(), nombre, base: '', creado: Date.now() };
  if (await run(() => saveSaga(sg, [entryOf(it)]), 'Saga creada')) { S.mySagas = [...(S.mySagas || []), sg]; indexMySagas(); S.saga = null; await openSaga('s-' + sg.id, S.cur?.ctx); S.saga.edit = true; renderSaga(); render() }
}
async function sagaAdd(ids) {
  const { ctx } = S.saga, { all, today } = sagaRows(), path = ctx === 'fam' ? FAM() : P.mine();
  const pick = all.filter(e => !e.it && released(e) && (!ids || ids.includes(e.k)));
  let n = 0;
  for (const e of pick) {
    const base = { kind: e.kind || (e.type === 'tv' ? 'serie' : 'peli'), title: e.title, creator: e.creator || '', year: (e.date || '').slice(0, 4), note: '', ref: e.ref || null, poster: e.poster ? (e.poster.startsWith('http') ? e.poster : img(e.poster)) : '', by: '' };
    const data = ctx === 'fam' ? { ...base, addedBy: S.uid, seenBy: [], created: Date.now() } : { ...base, status: 'pendiente', rating: 0, created: Date.now() };
    if (await addNew(path, data, ids ? (ctx === 'fam' ? 'Añadido al grupo' : 'Añadido a tu lista') : undefined) === true) { n++; enrich(base, false) }
  }
  if (!ids) toast(`Añadidas ${n}`);
  setTimeout(() => S.sheet === 'saga' && renderSaga(), 600);
}
/* ---------- repetidos ---------- */
// Mismo título: mismo tipo y misma ficha (TMDB, Google Books, Open Library); sin ficha, mismo título y mismo año.
function sameTitle(a, b) {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.ref?.id != null && b.ref?.id != null) return fkey(a) === fkey(b);
  if (core(a.title || '') !== core(b.title || '')) return false;
  return !(a.year && b.year && String(a.year) !== String(b.year));
}
const isMinePath = path => path[0] === 'usuarios';
S.pend = [];
function dupOf(path, it) {
  const now = Date.now(), list = isMinePath(path) ? S.mine : S.fam, key = path.join('/');
  S.pend = S.pend.filter(x => now - x.t < 15000);
  return list.find(x => sameTitle(x, it)) || S.pend.find(x => x.path === key && sameTitle(x.it, it))?.it;
}
// Añade a una lista si no está ya. Devuelve true si lo añade, 'dup' si ya estaba, false si falla.
async function addNew(path, data, msg) {
  const d = dupOf(path, data);
  if (d) {
    // Si el título ya estaba, al menos no se pierden sus clips: se juntan con los que ya tenía
    const have = clipsOf(d), add = clipsOf(data).filter(x => !have.includes(x)), merged = [...have, ...add].slice(0, 5);
    if (add.length && merged.length > have.length && d.id && !(path[0] === 'grupos' && d.addedBy && d.addedBy !== S.uid)) {
      await run(() => patch(path, d.id, { clips: merged }), (isMinePath(path) ? 'Ya estaba en tu lista: ' : 'Ya estaba en la lista del grupo: ') + (d.title || data.title) + ' · clips añadidos');
      return 'dup';
    }
    toast((isMinePath(path) ? 'Ya está en tu lista: ' : 'Ya está en la lista del grupo: ') + (d.title || data.title)); return 'dup'
  }
  S.pend.push({ path: path.join('/'), it: data, t: Date.now() });
  const ok = await run(() => put(path, nid(), data), msg);
  if (!ok) S.pend = S.pend.filter(x => x.it !== data);
  return ok;
}
// Grupos de títulos repetidos en una lista
function dupGroups(list) {
  const out = [], used = new Set();
  for (const a of list) {
    if (used.has(a.id)) continue;
    const g = list.filter(b => !used.has(b.id) && sameTitle(a, b));
    if (g.length > 1) { g.forEach(x => used.add(x.id)); out.push(g) }
  }
  return out;
}
// Cuál se queda: el que tiene nota, luego el visto, luego el más antiguo
const keepScore = (x, ctx) => ctx === 'mine' ? (myNota(x) > 0 ? 4 : 0) + (x.status === 'terminado' ? 2 : x.status === 'empezado' ? 1 : 0) : ((x.seenBy || []).length ? 2 : 0) + (x.addedBy === S.uid ? 1 : 0);
async function mergeDups(ctx) {
  const list = ctx === 'mine' ? S.mine : S.fam, path = ctx === 'mine' ? P.mine() : FAM(), groups = dupGroups(list);
  if (!groups.length) return;
  const extra = groups.reduce((t, g) => t + g.length - 1, 0);
  if (!await ask(`Hay ${groups.length} título${groups.length === 1 ? '' : 's'} repetido${groups.length === 1 ? '' : 's'}. Se quedará una copia de cada uno (la que tenga tu nota o estado) y se quitarán ${extra}. ¿Seguir?`, 'Quitar repetidos')) return;
  let n = 0;
  for (const g of groups) {
    const keep = [...g].sort((a, b) => keepScore(b, ctx) - keepScore(a, ctx) || (a.created || 0) - (b.created || 0))[0];
    const fix = {};
    for (const x of g) {
      if (x === keep) continue;
      if (!keep.note && x.note) fix.note = x.note;
      if (!keep.by && x.by) fix.by = x.by;
      if (!keep.poster && x.poster) fix.poster = x.poster;
      if (ctx === 'fam') fix.seenBy = [...new Set([...(fix.seenBy || keep.seenBy || []), ...(x.seenBy || [])])];
    }
    if (Object.keys(fix).length && !(ctx === 'fam' && Object.keys(fix).length === 1 && fix.seenBy?.length === (keep.seenBy || []).length)) await patch(path, keep.id, fix).catch(e => console.warn(e));
    for (const x of g) if (x !== keep) { try { await del(path, x.id); n++ } catch (e) { console.warn(e) } }
  }
  toast(`Quitados ${n} repetido${n === 1 ? '' : 's'}`);
}
const dupBar = (list, ctx) => { const g = dupGroups(list); if (!g.length) return ''; const n = g.reduce((t, x) => t + x.length - 1, 0); return `<div class="dupbar"><span>Hay ${n} título${n === 1 ? '' : 's'} repetido${n === 1 ? '' : 's'}: ${g.slice(0, 3).map(x => esc(x[0].title)).join(', ')}${g.length > 3 ? '…' : ''}</span><button class="sm" data-act="mergedups" data-v="${ctx}">Quitar repetidos</button></div>` };
// Sagas compartidas en el grupo actual (con la clave con la que las veo yo)
function sharedSagaKeys() {
  const mine = new Set((S.mySagas || []).map(x => x.id)), ks = [], sigs = new Set();
  // Si dos sagas compartidas son iguales (mismo nombre y títulos, p. ej. una copia), sale solo una: primero la mía
  const list = [...(S.gSagas || [])].sort((a, b) => mine.has(b.id) - mine.has(a.id));
  for (const x of list) {
    const k = mine.has(x.id) ? 's-' + x.id : (MYBASE.get('gs-' + x.id) || 'gs-' + x.id), sig = norm(x.nombre) + '|' + (x.items || []).map(e => e.k).sort().join(',');
    if (ks.includes(k) || sigs.has(sig)) continue; ks.push(k); sigs.add(sig);
  }
  return ks;
}
// En la tele no se muestran libros (no se pueden «ver» ahí)
const tvOk = it => !IS_TV || it.kind !== 'libro';
function grid(arr, ctx) {
  const web = IS_TV ? tvWebRow() : '';
  const soloSagas = S.kind === 'saga', grp = S.agrupar || soloSagas;
  // Filtro «Sagas»: las automáticas solo cuentan con 2 títulos o más en la lista (sin mirar estado ni búsqueda);
  // las creadas a mano (s-) y las compartidas en el grupo (gs-) salen siempre
  const tot = new Map(); if (soloSagas) for (const it of arr) { const k = sagaKeyOf(it); if (k) tot.set(k, (tot.get(k) || 0) + 1) }
  const esSaga = k => /^g?s-/.test(k) || tot.get(k) > 1;
  const f = filt(arr, ctx).filter(it => (!soloSagas || esSaga(sagaKeyOf(it))) && tvOk(it));
  // En la lista del grupo, las sagas compartidas salen en «Todo» y «Sagas» aunque no se agrupe o falten títulos; en Libros, Series y Pelis, solo al agrupar
  const shared = (grp || S.kind === 'todo') && ctx === 'fam' && S.status === 'todos' ? sharedSagaKeys().filter(k => { const inf = sagaInfo(k); return (S.kind === 'todo' || soloSagas || (inf.entries || []).some(e => (e.kind || 'peli') === S.kind)) && (!S.q || norm(inf.name).includes(norm(S.q)) || f.some(it => sagaKeyOf(it) === k)) }) : [];
  if (!f.length && !shared.length && web) return web + `<p class="mut tvnone">En tu lista no hay nada con «${esc(S.q.trim())}».</p>`;
  if (!f.length && !shared.length) return soloSagas && arr.length && !S.q && S.status === 'todos' ? '<div class="empty"><h3>Aún no hay sagas</h3><p>Aquí salen las sagas con dos títulos o más en la lista, y las que crees tú desde la ficha de un título con «Añadir a saga».</p></div>' : empty(ctx, arr.length);
  const by = new Map(); for (const it of f) { const k = sagaKeyOf(it); if (k) { if (!by.has(k)) by.set(k, []); by.get(k).push(it) } }
  const all = new Map(); if (grp || shared.length) for (const it of arr) { if (!tvOk(it)) continue; const k = sagaKeyOf(it); if (k) { if (!all.has(k)) all.set(k, []); all.get(k).push(it) } }
  const done = new Set(), out = [], kinds = [];
  for (const k of shared) if (!grp || !by.has(k)) { done.add(k); out.push(sagaCard(k, by.get(k) || [], ctx, all.get(k))); kinds.push('saga') }
  for (const it of f) {
    const k = grp && sagaKeyOf(it);
    if (k && (by.get(k).length > 1 || shared.includes(k) || soloSagas)) { if (!done.has(k)) { done.add(k); out.push(sagaCard(k, by.get(k), ctx, all.get(k))); kinds.push('saga') } }
    else { out.push(card(it, ctx)); kinds.push(it.kind || 'peli') }
  }
  // En la tele, «Todo» se ve en filas horizontales por tipo, como en las apps de streaming
  if (IS_TV && S.kind === 'todo') {
    const T = [['peli', 'Películas'], ['serie', 'Series'], ['libro', 'Libros'], ['saga', 'Sagas']];
    return web + T.map(([k, t]) => { const h = out.filter((_, i) => kinds[i] === k); return h.length ? `<section class="dsec tvrow"><h3>${t} <span class="mut">${h.length}</span></h3><div class="srow">${h.join('')}</div></section>` : '' }).join('');
  }
  return `<div class="grid">${out.join('')}</div>`;
}
// Tele: al buscar, además de tu lista, una fila con cualquier película o serie de TMDB (se abre como en Descubrir)
let tvWebT = 0;
function tvWebRow() {
  const q = (S.q || '').trim(); if (q.length < 2 || !CONFIG.tmdbKey) return '';
  if (S.tvWeb?.q !== q) tvWebSearch(q);
  const w = S.tvWeb;
  const body = !w || w.busy ? '<p class="mut">Buscando…</p>' : w.list.length ? `<div class="srow">${w.list.map(it => card(it, 'prev')).join('')}</div>` : '<p class="mut">No hay películas ni series con ese nombre.</p>';
  return `<section class="dsec tvrow tvweb"><h3>En todo el catálogo</h3>${body}</section>`;
}
function tvWebSearch(q) {
  S.tvWeb = { q, busy: true, list: [] };
  clearTimeout(tvWebT);
  tvWebT = setTimeout(async () => {
    let list = [];
    try {
      const j = await tmdb('/search/multi', { query: q, include_adult: 'false' });
      list = (j.results || []).filter(r => (r.media_type === 'movie' || r.media_type === 'tv') && (r.title || r.name)).slice(0, 20).map(r => ({
        kind: r.media_type === 'tv' ? 'serie' : 'peli', title: r.title || r.name, creator: '', year: (r.release_date || r.first_air_date || '').slice(0, 4),
        ref: { src: 'tmdb', type: r.media_type, id: r.id }, poster: img(r.poster_path) || '', note: '', by: '', id: `w-${r.media_type}-${r.id}`, _web: 1 }));
    } catch (e) { }
    if ((S.q || '').trim() !== q) return;
    S.prev = [...(S.prev || []).filter(x => !x._web), ...list];
    S.tvWeb = { q, busy: false, list };
    render();
  }, 450);
}
function row(it) {
  if (it.kind === 'saga') return sagaRow(it);
  const inc = S.box === 'in', st = { nueva: inc ? 'Nueva' : 'Pendiente de abrir', guardada: 'Guardada', descartada: 'Descartada' }[it.state] || '';
  return `<article class="row${inc && it.state === 'nueva' ? ' new' : ''}">
  <button class="rc" data-act="open" data-ctx="${inc ? 'inbox' : 'sent'}" data-id="${esc(it.id)}" aria-label="Ver ${esc(it.title)}">${coverHTML(it)}</button>
  <div class="rb"><button class="rx" data-act="envhide" data-id="${esc(it.id)}" aria-label="Quitar de ${inc ? 'Recibidas' : 'Enviadas'}" title="Quitar">✕</button><span class="from">${esc(inc ? 'De ' + whoEnv(it, it.from) : 'Para ' + whoEnv(it, it.to))} · ${esc(ago(it.created))}</span><h3>${esc(it.title)}</h3><span class="m">${esc(meta(it))}</span>${it.note ? `<p class="msg">${esc(it.note)}</p>` : ''}
  ${inc && it.state === 'nueva' ? `<div class="acts"><button class="pri sm" data-act="keep" data-id="${esc(it.id)}">A mi lista</button><button class="sm" data-act="tofam" data-id="${esc(it.id)}">Al grupo</button><button class="sm ghost" data-act="discard" data-id="${esc(it.id)}">Descartar</button></div>` : `<em class="tag">${st}</em>`}</div></article>`;
}
function sagaRow(it) {
  const inc = S.box === 'in', st = { nueva: inc ? 'Nueva' : 'Pendiente de abrir', guardada: 'Guardada', descartada: 'Descartada' }[it.state] || '', n = (it.items || []).length;
  return `<article class="row${inc && it.state === 'nueva' ? ' new' : ''}">
  <button class="rc" data-act="envsaga" data-id="${esc(it.id)}" aria-label="Ver la saga ${esc(it.title)}">${coverHTML(it)}</button>
  <div class="rb"><button class="rx" data-act="envhide" data-id="${esc(it.id)}" aria-label="Quitar de ${inc ? 'Recibidas' : 'Enviadas'}" title="Quitar">✕</button><span class="from">${esc(inc ? 'De ' + whoEnv(it, it.from) : 'Para ' + whoEnv(it, it.to))} · ${esc(ago(it.created))}</span><h3>📚 ${esc(it.title)}</h3><span class="m">Saga · ${n} ${n === 1 ? 'título' : 'títulos'}</span>${it.note ? `<p class="msg">${esc(it.note)}</p>` : ''}
  ${inc && it.state === 'nueva' ? `<div class="acts"><button class="pri sm" data-act="keepsaga" data-id="${esc(it.id)}">Guardar en mis sagas</button><button class="sm" data-act="envsaga" data-id="${esc(it.id)}">Ver</button><button class="sm ghost" data-act="discard" data-id="${esc(it.id)}">Descartar</button></div>` : `<em class="tag">${st}</em><div class="acts"><button class="sm" data-act="envsaga" data-id="${esc(it.id)}">Ver la saga</button></div>`}</div></article>`;
}
function famView() {
  const seg = `<div class="seg" style="margin-bottom:14px"><button data-act="famview" data-v="comun" aria-pressed="${S.famView === 'comun'}">Lista común</button><button data-act="famview" data-v="cada" aria-pressed="${S.famView === 'cada'}">Listas de cada uno</button><button data-act="famview" data-v="sint" aria-pressed="${S.famView === 'sint'}">Sintonía</button></div>`;
  const gbar = `<div class="gbar"><button class="gsel" data-act="groups" aria-label="Cambiar de grupo">${gFoto(S.g) ? gAvatar(S.g) : '👥'} <b>${esc(gName(S.g))}</b> ▾</button><span class="gbtns"><button class="sm ghost" data-act="stats" aria-label="Estadísticas de «${esc(gName(S.g))}»">📊 Estadísticas</button><button class="sm ghost" data-act="managegroup">Gestionar e invitar</button></span></div>`;
  const solo = !isLegacy(S.g) && S.mem[S.uid] && Object.keys(S.mem).length === 1
    ? `<div class="soloinv"><p><b>Aún solo estás tú en «${esc(gName(S.g))}».</b> Invita a alguien para empezar a recomendaros cosas.</p><button class="pri sm" data-act="invite">Invitar</button></div>` : '';
  if (S.famView === 'comun') return gbar + solo + seg + dupBar(S.fam, 'fam') + grid(S.fam, 'fam');
  if (S.famView === 'sint') return gbar + solo + seg + sintView();
  const pub = Object.entries(S.mem).filter(([id, m]) => id !== S.uid && m?.publico).sort((a, b) => (a[1].alias || '').localeCompare(b[1].alias || ''));
  const mine = S.mem[S.uid]?.publico;
  if (!pub.length) return gbar + seg + `<div class="empty"><h3>Nadie comparte su lista todavía</h3><p>Cada persona decide si enseña su lista personal con el botón «Compartir mi lista», arriba. ${mine ? 'La tuya ya es visible para el grupo.' : 'La tuya ahora mismo es privada.'}</p><button data-act="shareapp">${mine ? 'Dejar de compartir la mía' : 'Compartir mi lista'}</button></div>`;
  if (!pub.some(([id]) => id === S.otherId)) watchOther(pub[0][0]);
  const chips = `<div class="chips" style="margin-bottom:14px" role="group" aria-label="Persona">${pub.map(([id, m]) => `<button data-act="otherpick" data-v="${esc(id)}" aria-pressed="${id === S.otherId}">${esc(m.alias)}</button>`).join('')}</div>`;
  const list = filt(S.other, 'other'), sr = sintCalc().res.find(r => r.id === S.otherId);
  const sint = sr ? `<p class="sintchip">🎯 Sintonía contigo: <b>${sr.pct != null ? sr.pct + ' %' : '—'}</b> <span class="mut small">${esc(sintExpl(sr))}</span> <button class="linkish" data-act="sintp" data-v="${esc(S.otherId)}">Ver detalle</button></p>` : '';
  return gbar + seg + chips + sint + (S.otherLoading ? '<p class="mut">Cargando…</p>' : list.length ? grid(S.other, 'other') : `<div class="empty"><p>${S.other.length ? 'Nada con estos filtros.' : 'Su lista está vacía.'}</p></div>`);
}
function watchOther(id) {
  if (S.otherId === id && S.otherUnsub) return;
  S.otherUnsub?.(); S.otherId = id; S.other = []; S.otherLoading = true;
  S.otherUnsub = F.onSnapshot(F.collection(db, 'usuarios', id, 'items'), s => { S.other = s.docs.map(d => ({ id: d.id, ...d.data() })); S.otherLoading = false; render(); refreshDetail(); loadCols(); setTimeout(backfillEdad, 1500); setTimeout(loadBookSeries, 2500) },
    e => { S.otherLoading = false; S.other = []; render() });
}
function inboxView() {
  const seg = `<div class="seg" style="margin-bottom:6px"><button data-act="box" data-v="in" aria-pressed="${S.box === 'in'}">Recibidas</button><button data-act="box" data-v="out" aria-pressed="${S.box === 'out'}">Enviadas</button></div>`;
  const all = S.box === 'in' ? S.inbox.filter(x => x.state !== 'descartada' && !x.hidTo) : S.sent.filter(x => !x.hidFrom);
  const arr = all.filter(it => (S.kind === 'todo' || it.kind === S.kind) && match(it) && tvOk(it)).sort((a, b) => (S.box === 'in' ? (b.state === 'nueva') - (a.state === 'nueva') : 0) || (b.created || 0) - (a.created || 0));
  if (!arr.length) return seg + `<div class="empty">${all.length ? '' : stack}<h3>${all.length ? 'Nada con estos filtros' : S.box === 'in' ? 'Aún no te han enviado nada' : 'Aún no has enviado nada'}</h3><p>${all.length ? 'Cambia el tipo o la búsqueda.' : S.box === 'in' ? 'Cuando alguien te envíe una recomendación aparecerá aquí, separada de tus listas, hasta que decidas guardarla.' : 'Abre cualquier título de tus listas y pulsa «Enviar a…».'}</p></div>`;
  return seg + `<div class="rows">${arr.map(row).join('')}</div>`;
}
function discoverView() {
  const kt = S.kind === 'todo' ? (IS_TV ? 'series y películas' : 'libros, series y películas') : { libro: 'libros', serie: 'series', peli: 'películas', saga: 'entregas de tus sagas' }[S.kind] || 'títulos';
  const nh = Object.keys(S.hidden).length;
  const head = `<section class="disc"><h2>Para ti</h2><p class="mut">${kt[0].toUpperCase() + kt.slice(1)} elegidos a partir de lo que mejor has puntuado. Descarta lo que no te interese o márcalo como visto: así las sugerencias mejoran. Solo pasan a tus listas si los guardas.</p>
  <div class="acts"><button class="sm" data-act="discover" ${S.dbusy ? 'disabled' : ''}>${S.dbusy ? 'Buscando…' : 'Actualizar sugerencias'}</button>${Object.keys(S.mem).length > 1 ? '<button class="sm" data-act="together">🍿 Para ver juntos</button>' : ''}<button class="sm ghost" data-act="plats">▶ ${myPlats().size ? 'Mis plataformas (' + myPlats().size + ')' : 'Marca tus plataformas'}</button></div>
  ${myPlats().size ? `<label class="toggle sml"><input type="checkbox" data-act="solomias" ${S.soloMias ? 'checked' : ''}> Solo lo que puedo ver ya (pelis y series)</label>` : ''}<p class="err">${esc(S.derr || '')}</p></section>`;
  const foot = nh ? `<p style="margin-top:22px"><button class="sm ghost" data-act="sghidden">Ver descartadas (${nh})</button></p>` : '';
  const list = S.sugg.map((it, i) => ({ ...it, id: String(i) })).filter(x => tvOk(x) && (S.kind === 'todo' || (S.kind === 'saga' ? x.sec === 'sagas' || x.sec === 'pronto' : x.kind === S.kind)) && !S.hidden[x.key] && (!S.soloMias || !myPlats().size || x.kind === 'libro' || canWatch(provsOf(x)).length));
  const checking = S.soloMias && S.availBusy ? '<p class="mut small">Comprobando dónde se ve cada una…</p>' : '';
  if (!list.length) { if (S.soloMias && S.sugg.length) return head + `<div class="empty"><p>${S.availBusy ? 'Comprobando dónde se ve cada una…' : 'Nada de esto está ahora en tus plataformas. Quita el filtro o actualiza las sugerencias.'}</p></div>` + foot; return head + (S.dbusy ? '' : `<div class="empty"><p>${S.mine.length + S.fam.length ? 'Pulsa «Actualizar sugerencias».' : 'Añade y puntúa algunos títulos y aquí aparecerán sugerencias.'}</p></div>`) + foot }
  const secs = new Map(); for (const it of list) { if (!secs.has(it.sec)) secs.set(it.sec, { t: it.secT, items: [] }); secs.get(it.sec).items.push(it) }
  const sg = it => `<div class="sg">${card(it, 'sugg')}<div class="sga"><button class="sm ghost" data-act="sgno" data-id="${it.id}" aria-label="Descartar ${esc(it.title)}">✕ Descartar</button><button class="sm" data-act="sgseen" data-id="${it.id}">✓ ${it.kind === 'libro' ? 'Ya lo leí' : 'Ya la vi'}</button></div></div>`;
  return head + checking + [...secs.values()].map(x => `<section class="dsec"><h3>${esc(x.t)}</h3><div class="srow">${x.items.map(sg).join('')}</div></section>`).join('') + foot;
}
// --- Tele: banner destacado arriba de «Mi lista» (como Netflix/Prime): 4 títulos, imagen grande y tráiler sin sonido ---
const HERO = { key: '', list: [], i: 0, auto: 0, vid: 0, tick: 0 };
const FIRETV = /\bAFT[A-Z0-9]/.test(navigator.userAgent); // los Fire TV de Amazon se identifican como «AFTxx»
function heroPool() {
  const mine = new Set((S.mine || []).map(fkey)), seen = new Set(), out = [];
  const by = (a, b) => (b.created || 0) - (a.created || 0);
  const fam = (S.fam || []).filter(x => x.addedBy && x.addedBy !== S.uid && x.kind !== 'libro' && tmdbRefOf(x) && !mine.has(fkey(x))).sort(by).map(it => ({ ctx: 'fam', it }));
  const own = (S.mine || []).filter(x => x.status !== 'terminado' && x.kind !== 'libro' && tmdbRefOf(x)).sort(by).map(it => ({ ctx: 'mine', it }));
  for (const e of [...fam.slice(0, 2), ...own, ...fam.slice(2)]) { const k = fkey(e.it); if (!seen.has(k)) { seen.add(k); out.push(e) } if (out.length === 4) break }
  // Tele, del 31 de diciembre al 6 de enero: dos películas de Nochevieja abren el banner con la felicitación
  if (IS_TV && festYear()) {
    festHits(); const n = NOCHEVIEJA.length, fest = [];
    for (let j = 0; j < n && fest.length < 2; j++) {
      const i = (festI + j) % n, h = FEST.hit[i]; if (!h) continue;
      S.prev = S.prev || []; let it = S.prev.find(x => x.id === 'fest' + i);
      if (!it) { it = { ...h, title: NOCHEVIEJA[i].t, poster: (h.poster || '').replace('/w154/', '/w342/'), note: '', by: '', why: 'Para empezar ' + festYear() + ': ' + NOCHEVIEJA[i].w, id: 'fest' + i, _fest: i }; S.prev.push(it) }
      fest.push({ ctx: 'prev', it });
    }
    return [...fest, ...out];
  }
  return out;
}
const heroInfo = r => vcache('hero:' + r.type + r.id, () => tmdb(`/${r.type}/${r.id}`, {}));
function heroBox() {
  let h = $('#tvhero');
  if (!h) { h = document.createElement('section'); h.id = 'tvhero'; h.hidden = true; $('#view').before(h) }
  return h;
}
function heroRender() {
  if (!IS_TV) return;
  const h = heroBox(), on = S.tab === 'mi-lista' && S.loaded && !$('#q')?.value;
  const list = on ? heroPool() : [], key = list.map(e => e.ctx + e.it.id).join('|');
  if (!list.length) { h.hidden = true; h.innerHTML = ''; HERO.key = ''; clearInterval(HERO.auto); clearTimeout(HERO.vid); return }
  h.hidden = false;
  if (key === HERO.key) return;
  HERO.key = key; HERO.list = list; HERO.i = Math.min(HERO.i, list.length - 1);
  heroShow(HERO.i, true);
}
function heroShow(i, keepFocus) {
  const h = heroBox(), n = HERO.list.length; if (!n) return;
  HERO.i = (i + n) % n;
  const { ctx, it } = HERO.list[HERO.i], r = tmdbRefOf(it), f = fichaOf(it) || {};
  const hadFocus = document.activeElement?.classList?.contains('tvhero');
  const al = S.perfil?.alias;
  const kick = it._fest != null ? `🥂 ¡Feliz ${festYear()}${al ? ', ' + esc(al) : ''}! · Para empezar el año` : ctx === 'fam' ? `Recomendado por ${esc(who(it.addedBy))} en ${esc(gName(S.g))}` : it.status === 'empezado' ? 'Sigue donde lo dejaste' : 'En tu lista';
  const metaTxt = [f.year || it.year, it.kind === 'serie' ? 'Serie' : 'Película', f.tmdb ? '★ ' + f.tmdb : '', it._fest != null ? NOCHEVIEJA[it._fest].w : ''].filter(Boolean).join(' · ');
  h.innerHTML = `<button class="tvhero" data-act="open" data-ctx="${ctx}" data-id="${esc(it.id)}" aria-label="${esc(it.title)}. ${kick}. OK para ver la ficha; izquierda y derecha para cambiar">
    <div class="hbg"${f.poster ? ` style="background-image:url('${esc(f.poster)}')"` : ''}></div><div class="hvid"></div><div class="hshade"></div>
    <div class="hinfo"><p class="hkick">${kick}</p><h2>${esc(it.title)}</h2><p class="hmeta">${esc(metaTxt)}</p><p class="hov">${esc((f.sinopsis || '').slice(0, 260))}</p>
    <p class="hdots" aria-hidden="true">${HERO.list.map((_, j) => `<i class="${j === HERO.i ? 'on' : ''}"></i>`).join('')}<span>OK · ver ficha &nbsp; ◀ ▶ · cambiar</span></p></div></button>`;
  if (hadFocus || (keepFocus && hadFocus)) h.querySelector('.tvhero').focus({ preventScroll: true });
  const cur = HERO.i;
  if (r) heroInfo(r).then(j => {
    if (HERO.i !== cur || !h.querySelector('.tvhero')) return;
    const bg = h.querySelector('.hbg'); if (j.backdrop_path) bg.style.backgroundImage = `url('${img(j.backdrop_path, 'w1280')}')`, bg.classList.add('wide');
    if (!f.sinopsis && j.overview) h.querySelector('.hov').textContent = j.overview.slice(0, 260);
    if (!f.tmdb && j.vote_average) h.querySelector('.hmeta').textContent = [f.year || it.year, it.kind === 'serie' ? 'Serie' : 'Película', '★ ' + j.vote_average.toFixed(1), it._fest != null ? NOCHEVIEJA[it._fest].w : ''].filter(Boolean).join(' · ');
  }).catch(() => { });
  // El tráiler empieza a los 3 s; pasa al siguiente a los 40 s (o 9 s si no hay tráiler)
  clearTimeout(HERO.vid); clearInterval(HERO.auto);
  // En Fire TV (poca potencia) el tráiler de fondo va a tirones: solo imágenes, que cambian cada 9 s
  if (FIRETV) { HERO.auto = setTimeout(() => heroShow(HERO.i + 1), 9000); return }
  HERO.vid = setTimeout(async () => {
    const t = r && await loadTrailer(r).catch(() => null);
    if (HERO.i !== cur || !t || !heroVisible()) { HERO.auto = setTimeout(() => heroShow(HERO.i + 1), 6000); return }
    // Con sonido en la app de Android TV (deja reproducir sin pulsar nada); en un navegador de tele, sin sonido (si no, no arrancaría)
    const q = new URLSearchParams({ autoplay: 1, mute: window.RecTV ? 0 : 1, controls: 0, loop: 1, playlist: t.key, rel: 0, playsinline: 1, iv_load_policy: 3, disablekb: 1, fs: 0, modestbranding: 1, start: 4, origin: location.origin });
    const v = h.querySelector('.hvid'); if (!v) return;
    v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${t.key}?${q}" title="Tráiler" tabindex="-1" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    setTimeout(() => v.classList.add('on'), 1800);
    HERO.auto = setTimeout(() => heroShow(HERO.i + 1), window.RecTV ? 40000 : 26000);
  }, 3000);
}
const heroVisible = () => { const h = $('#tvhero'); return h && !h.hidden && $('#sheet').hidden && h.getBoundingClientRect().bottom > 60 && document.visibilityState === 'visible' };
// Si se abre una ficha o el banner sale de la vista, el tráiler de fondo se para
if (IS_TV) setInterval(() => { const v = $('#tvhero .hvid'); if (v?.firstChild && !heroVisible()) { v.innerHTML = ''; v.classList.remove('on'); clearTimeout(HERO.auto); HERO.auto = setTimeout(() => heroVisible() && heroShow(HERO.i), 1500) } }, 1000);
// ◀ ▶ con el banner seleccionado cambian de título
if (IS_TV) window.addEventListener('keydown', e => {
  if (!document.activeElement?.classList?.contains('tvhero') || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault(); e.stopImmediatePropagation(); heroShow(HERO.i + (e.key === 'ArrowRight' ? 1 : -1));
}, true);
// --- Móvil y ordenador: mini carrusel de destacados arriba de «Descubrir» (versión pequeña del de la tele, sin tráiler) ---
const MH = { key: '', list: [], i: 0, t: 0, hold: false };
const MH_MS = 7000, MH_RM = matchMedia('(prefers-reduced-motion: reduce)');
function mhBox() {
  let h = $('#mhero');
  if (!h) { h = document.createElement('section'); h.id = 'mhero'; h.hidden = true; h.setAttribute('aria-label', 'Destacados'); ($('#bar') || $('#view')).before(h);
    h.addEventListener('pointerenter', () => { MH.hold = true }); h.addEventListener('pointerleave', () => { MH.hold = false });
    h.addEventListener('focusin', () => { MH.hold = true }); h.addEventListener('focusout', () => { MH.hold = false });
    let x0 = null; h.addEventListener('touchstart', e => { x0 = e.touches[0].clientX }, { passive: true });
    h.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { MH.swiped = Date.now(); mhShow(MH.i + (dx < 0 ? 1 : -1)) } }, { passive: true });
    h.addEventListener('click', e => { if (Date.now() - (MH.swiped || 0) < 400) { e.preventDefault(); e.stopPropagation() } }, true);
  }
  return h;
}
function mhRender() {
  if (IS_TV) return;
  const h = mhBox(), on = S.tab === 'descubrir' && S.loaded;
  const list = on ? heroPool() : [], key = list.map(e => e.ctx + e.it.id).join('|');
  if (!list.length) { h.hidden = true; h.innerHTML = ''; MH.key = ''; clearTimeout(MH.t); return }
  h.hidden = false;
  if (key === MH.key && h.firstChild) return;
  MH.key = key; MH.list = list; MH.i = Math.min(MH.i, list.length - 1);
  mhShow(MH.i);
}
function mhShow(i) {
  const h = mhBox(), n = MH.list.length; if (!n) return;
  MH.i = (i + n) % n;
  const { ctx, it } = MH.list[MH.i], r = tmdbRefOf(it), f = fichaOf(it) || {}, cur = MH.i;
  const kick = ctx === 'fam' ? `Recomendado por ${esc(who(it.addedBy))}` : it.status === 'empezado' ? 'Sigue donde lo dejaste' : 'En tu lista';
  const metaTxt = [f.year || it.year, it.kind === 'serie' ? 'Serie' : 'Película', f.tmdb ? '★ ' + f.tmdb : ''].filter(Boolean).join(' · ');
  const hadFocus = h.contains(document.activeElement) ? document.activeElement.dataset.act : '';
  h.innerHTML = `<div class="mh"><button class="mhc" data-act="open" data-ctx="${ctx}" data-id="${esc(it.id)}" aria-label="${esc(it.title)}. ${kick}. Abrir la ficha">
    <span class="mhbg"${f.poster ? ` style="background-image:url('${esc(f.poster)}')"` : ''}></span><span class="mhsh"></span>
    <span class="mhi"><span class="mhk">${kick}</span><b>${esc(it.title)}</b><span class="mhm">${esc(metaTxt)}</span></span></button>
    ${n > 1 ? `<button class="mhn mhp" data-act="mhnav" data-v="-1" aria-label="Anterior">‹</button><button class="mhn mhx" data-act="mhnav" data-v="1" aria-label="Siguiente">›</button>
    <span class="mhd">${MH.list.map((_, j) => `<button data-act="mhgo" data-v="${j}" class="${j === MH.i ? 'on' : ''}" aria-label="Destacado ${j + 1} de ${n}"${j === MH.i ? ' aria-current="true"' : ''}></button>`).join('')}</span>` : ''}</div>`;
  if (hadFocus) h.querySelector(`[data-act="${hadFocus}"]${hadFocus === 'mhgo' ? `[data-v="${MH.i}"]` : ''}`)?.focus({ preventScroll: true });
  if (r) heroInfo(r).then(j => {
    if (MH.i !== cur) return; const bg = h.querySelector('.mhbg'); if (!bg) return;
    if (j.backdrop_path) { bg.style.backgroundImage = `url('${img(j.backdrop_path, 'w780')}')`; bg.classList.add('wide') }
    if (!f.tmdb && j.vote_average) h.querySelector('.mhm').textContent = [f.year || it.year, it.kind === 'serie' ? 'Serie' : 'Película', '★ ' + j.vote_average.toFixed(1)].filter(Boolean).join(' · ');
  }).catch(() => { });
  // Pasa solo cada 7 s, salvo con el ratón o el foco encima, con una ficha abierta o si el sistema pide menos movimiento
  clearTimeout(MH.t);
  if (n > 1 && !MH_RM.matches) { const tick = () => { MH.t = setTimeout(() => { if (MH.hold || !$('#sheet').hidden || document.visibilityState !== 'visible' || h.hidden) return tick(); mhShow(MH.i + 1) }, MH_MS) }; tick() }
}
// --- App de Android TV: canal del inicio, abrir una ficha desde fuera y búsqueda por voz ---
let tvChTimer = 0, tvChLast = '';
function tvChannel() {
  if (!window.RecTV?.setChannel) return;
  clearTimeout(tvChTimer);
  tvChTimer = setTimeout(() => {
    const l = (S.mine || []).filter(it => it.status !== 'terminado' && it.kind !== 'libro').sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 30)
      .map(it => ({ id: it.id, t: it.title || '', k: it.kind || 'peli', p: posterOf(it) || '', d: [meta(it), it.note].filter(Boolean).join(' · ').slice(0, 200) }));
    const j = JSON.stringify(l); if (j === tvChLast) return; tvChLast = j;
    try { window.RecTV.setChannel(j) } catch (e) { }
  }, 2500);
}
// --- App de Android TV: actualizarse desde dentro (compara la versión instalada con tv.json, que publica la compilación) ---
let tvUpdChecked = false;
async function tvCheckUpdate(manual) {
  if (!window.RecTV) return;
  if (!window.RecTV.update || !window.RecTV.appVersion) { if (manual) toast('Esta versión de la app no sabe actualizarse sola: instala la nueva desde Downloader (recomendados.github.io/tv.apk)'); return }
  const cur = +window.RecTV.appVersion() || 0;
  let j; try { j = await (await fetch('tv.json?t=' + Date.now(), { cache: 'no-store' })).json() } catch (e) { if (manual) toast('No se pudo comprobar si hay versión nueva'); return }
  const nw = +j?.code || 0, name = String(j?.name || '1.' + nw);
  if (nw <= cur) { if (manual) toast('Ya tienes la última versión de la app (1.' + cur + ')'); return }
  if (!manual) { const k = 'rec.tvupd.' + nw; try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1') } catch (e) { } }
  if (await ask(`Hay una versión nueva de la app de la tele (${name}). Se descarga y Android te pedirá confirmar la instalación. No pierdes nada.`, 'Actualizar')) window.RecTV.update();
}
window.tvUpdState = st => { const m = { descargando: 'Descargando la actualización…', instalando: 'Pulsa «Instalar» para terminar' }[st]; if (m) toast(m) };
window.tvOpenItem = (id, n = 0) => {
  if (!S.mine?.some(x => x.id === id)) { if (n < 40) setTimeout(() => window.tvOpenItem(id, n + 1), 250); return }
  if (location.hash !== '#mi-lista') location.hash = '#mi-lista';
  setTimeout(() => openItem('mine', id), 150);
};
window.tvSearch = text => {
  if (!$('#sheet').hidden) closeSheet();
  if (!['#mi-lista', '#grupo'].includes(location.hash)) location.hash = '#mi-lista';
  setTimeout(() => window.tvOpenSearch?.(String(text || '').slice(0, 80)), 120);
};
function render() {
  if ($('#app').hidden) return;
  if (window.RecTV && S.loaded && !tvUpdChecked) { tvUpdChecked = true; setTimeout(() => tvCheckUpdate(false), 5000) }
  tvChannel(); heroRender(); mhRender(); renderComFoot();
  $$('.tabs a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href').slice(1) === S.tab ? 'page' : 'false'));
  const n = S.inbox.filter(x => x.state === 'nueva' && !x.hidTo).length; $('#badge').textContent = n || ''; $('#badge').hidden = !n;
  { const hg = $('#hg'), gn = S.g ? gName(S.g, '') : '', gf = S.g ? gFoto(S.g) : ''; hg.innerHTML = (gf ? `<img class="hgf" src="${esc(gf)}" alt="">` : '') + esc(gn); hg.hidden = !gn; hg.title = gn ? 'Cambiar de grupo (ahora: ' + gn + ')' : ''; document.title = gn ? 'Recomendados · ' + gn : 'Recomendados' }
  $('#agr').setAttribute('aria-pressed', S.agrupar); $('#agr').hidden = S.kind === 'saga' || (S.tab !== 'mi-lista' && S.tab !== 'grupo'); { const al = S.perfil?.alias || '', h = $('#hello'), html = al ? avatar(S.uid, al) + `<span>${esc(al)}</span>` : '<span>Perfil</span>'; if (h.dataset.h !== html) { h.dataset.h = html; h.innerHTML = html } h.setAttribute('aria-label', al ? `Tu perfil (${al}) e invitaciones` : 'Tu perfil e invitaciones') } $('#tabg').textContent = S.g ? gName(S.g) : 'Grupo'; { const sb = $('#shareapp'), on = !!S.mem[S.uid]?.publico; sb.hidden = !S.mem[S.uid]; sb.classList.toggle('on', on); sb.querySelector('span').textContent = on ? 'Lista compartida' : 'Compartir mi lista'; sb.setAttribute('aria-pressed', on) }
  $$('.chips button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.kind)));
  $('#status').value = S.status; $('#orden').value = S.orden; $('#orden').hidden = S.tab === 'recomendaciones' || S.tab === 'descubrir';
  $('#status').hidden = S.tab === 'recomendaciones' || S.tab === 'descubrir'; $('#q').hidden = S.tab === 'descubrir';
  $('#fab').hidden = S.tab === 'recomendaciones' || S.tab === 'descubrir';
  const v = $('#view');
  if (!S.loaded && S.tab !== 'descubrir') { v.innerHTML = '<p class="mut">Cargando…</p>'; return }
  { const nw = $('#newsw'), nh = newsBar(); if (nw && nw.dataset.h !== nh) { nw.innerHTML = nh; nw.dataset.h = nh } }
  { const fw = $('#festw'), fh = festBar(); if (fw && fw.dataset.h !== fh) { fw.innerHTML = fh; fw.dataset.h = fh } }
  const html = installBar() + (S.tab === 'mi-lista' ? dupBar(S.mine, 'mine') + grid(S.mine, 'mine') : S.tab === 'grupo' ? famView() : S.tab === 'recomendaciones' ? inboxView() : discoverView());
  if (IS_TV) tvPaint(v, html); else v.innerHTML = html;
  tnNav();
}
// Tele: al llegar datos nuevos no se redibuja la lista si no ha cambiado nada; y si cambia, se conserva el título
// seleccionado y la posición de cada fila (antes el foco desaparecía y volvía, y parecía que se atascaba)
function tvPaint(v, html) {
  if (v._h === html && v.firstElementChild === v._first) return;
  const ae = document.activeElement, inV = ae && ae !== v && v.contains(ae);
  const q = s => (window.CSS?.escape ? CSS.escape(s) : String(s).replace(/"/g, '\\"'));
  let sel = '';
  if (inV) {
    const c = ae.closest('.card'), d = (c || ae).dataset;
    if (c) sel = d.id != null ? `.card[data-ctx="${q(d.ctx || '')}"][data-id="${q(d.id)}"]` : d.v != null ? `.card[data-v="${q(d.v)}"]` : '';
    else if (d.act) sel = `[data-act="${q(d.act)}"]` + (d.v != null ? `[data-v="${q(d.v)}"]` : '') + (d.id != null ? `[data-id="${q(d.id)}"]` : '');
  }
  const rows = [...v.querySelectorAll('.srow')].map(r => r.scrollLeft);
  v.innerHTML = html; v._h = html; v._first = v.firstElementChild;
  v.querySelectorAll('.srow').forEach((r, i) => { if (rows[i]) r.scrollLeft = rows[i] });
  const t = sel && v.querySelector(sel);
  if (!t) return;
  t.focus({ preventScroll: true });
  const row = t.closest('.srow');
  if (row) { const rr = row.getBoundingClientRect(), er = t.getBoundingClientRect(); row.scrollLeft = Math.max(0, row.scrollLeft + er.left - rr.left - 24) }
}

/* ---------- hojas ---------- */
// Al repintar una ficha con un vídeo en marcha, se cambia todo menos el reproductor (#shv), para que no se corte:
// se baja por el camino que lleva hasta él y, en cada nivel, se cambian sus hermanos y se copian los atributos.
function fillSheet(shb, html, keep) {
  const live = keep && shb.querySelector('#shv:not([hidden])');
  if (live) {
    const t = document.createElement('template'); t.innerHTML = html; const slot = t.content.querySelector('#shv');
    if (slot) {
      const path = n => { const p = []; for (; n && n !== shb && n !== t.content; n = n.parentNode) p.unshift(n); return p };
      const po = path(live), pn = path(slot);
      if (po.length === pn.length && po.every((n, i) => n.tagName === pn[i].tagName)) {
        let o = shb, nw = t.content;
        for (let i = 0; i < po.length; i++) {
          const keepN = po[i], kids = [...nw.childNodes], at = kids.indexOf(pn[i]);
          [...o.childNodes].forEach(c => { if (c !== keepN) c.remove() });
          keepN.before(...kids.slice(0, at)); keepN.after(...kids.slice(at + 1));
          if (i < po.length - 1) { [...keepN.attributes].forEach(a => keepN.removeAttribute(a.name)); [...pn[i].attributes].forEach(a => keepN.setAttribute(a.name, a.value)) }
          o = keepN; nw = pn[i];
        }
        return;
      }
    }
  }
  shb.innerHTML = html;
}
function openSheet(html, kind, keep) {
  const sh = $('.sh'), y = sh.scrollTop, wasOpen = !$('#sheet').hidden;
  if (!wasOpen && !S.hist) { try { history.pushState({ sheet: 1 }, ''); S.hist = true } catch (e) { } }
  if (!keep) S.dirty = false;
  S.sheet = kind || ''; $('#sheet').dataset.kind = S.sheet; fillSheet($('#shb'), html, keep); $('#sheet').hidden = false; document.body.classList.add('lock');
  sh.scrollTop = keep ? y : 0; if (!keep) sh.focus({ preventScroll: true });
}
// Vídeos (tráiler y clips) dentro de la ficha, debajo del título. El reproductor (#shv) no se toca al repintar la ficha
// (ver fillSheet), así que sigue sonando aunque la ficha se actualice (notas, votos, comentarios…).
const ytId = u => { const m = String(u || '').trim().match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live|v)\/)([\w-]{11})(?![\w-])/) || String(u || '').trim().match(/^([\w-]{11})$/); return m ? m[1] : '' };
// Reproductor propio sobre el de YouTube: el vídeo arranca solo y sin la interfaz de YouTube encima; al tocarlo salen
// nuestros controles (pausa, sonido, avance, pantalla completa) y se esconden a los 3 s. Se manda con la API de mensajes del
// reproductor (enablejsapi), sin cargar scripts de YouTube. Si el móvil se pone en horizontal, el vídeo ocupa toda la pantalla.
const VI = {
  play: '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
  vol: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" stroke-linecap="round"/></svg>',
  mute: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" stroke-linecap="round"/></svg>',
  fs: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  fsx: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'
};
const VP = { st: -1, t: 0, d: 0, muted: false, hideT: 0, tryT: 0 };
const vFrame = () => $('#shv iframe');
function vCmd(func, args = []) { try { vFrame()?.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com') } catch (e) { } }
const vClock = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
function vPaint() {
  const v = $('#shv'); if (!v || v.hidden) return; const box = v.querySelector('.vbox'); if (!box) return;
  const playing = VP.st === 1 || VP.st === 3;
  box.classList.toggle('playing', playing); box.classList.toggle('started', VP.st !== -1 && VP.st !== 5);
  const pp = box.querySelector('[data-act=vpp]'); if (pp) { pp.innerHTML = playing ? VI.pause : VI.play; pp.setAttribute('aria-label', playing ? 'Pausa' : 'Reproducir') }
  const mu = box.querySelector('[data-act=vmute]'); if (mu) { mu.innerHTML = VP.muted ? VI.mute : VI.vol; mu.setAttribute('aria-label', VP.muted ? 'Activar sonido' : 'Silenciar') }
  const fsOn = !!document.fullscreenElement || v.classList.contains('vfs'), fb = box.querySelector('[data-act=vfs]'); if (fb) { fb.innerHTML = fsOn ? VI.fsx : VI.fs; fb.setAttribute('aria-label', fsOn ? 'Salir de pantalla completa' : 'Pantalla completa') }
  const r = box.querySelector('.vseek'); if (r && !r.matches(':active')) { r.max = Math.max(1, Math.round(VP.d)); r.value = Math.round(VP.t) }
  const tm = box.querySelector('.vtime'); if (tm) tm.textContent = vClock(VP.t) + ' / ' + vClock(VP.d);
}
// El vídeo se ve justo en la caja; el reproductor de YouTube se hace más alto por arriba y por abajo para que su barra de
// título, el logo y las sugerencias queden fuera de la vista (la caja recorta lo que sobresale).
function vFit() {
  const box = $('#shv .vbox'), f = box?.querySelector('iframe'); if (!f) return;
  const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
  const vh = Math.min(H, W * 9 / 16), vw = vh * 16 / 9, pad = Math.round(Math.max(72, vh * .2));
  Object.assign(f.style, { left: (W - vw) / 2 + 'px', top: (H - vh) / 2 - pad + 'px', width: vw + 'px', height: vh + 2 * pad + 'px' });
}
function vShowUI(ms = 3000) {
  const box = $('#shv .vbox'); if (!box) return; box.classList.add('ui'); clearTimeout(VP.hideT);
  VP.hideT = setTimeout(() => { if (VP.st === 1) box.classList.remove('ui') }, ms);
}
addEventListener('message', e => {
  if (e.origin !== 'https://www.youtube-nocookie.com' || !vFrame() || e.source !== vFrame().contentWindow) return;
  let m; try { m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data } catch (x) { return }
  const i = m?.info;   // (no se manda «play» al estar listo: ya arranca solo y YouTube pintaría su icono de pausa en medio)
  if (i && typeof i === 'object') {
    if ('playerState' in i) VP.st = i.playerState; if ('currentTime' in i) VP.t = i.currentTime; if ('duration' in i) VP.d = i.duration; if ('muted' in i) VP.muted = !!i.muted;
    if (VP.st === 0) $('#shv .vbox')?.classList.add('ui');
    vPaint();
  }
});
function playVideo(id, label) {
  if (!/^[\w-]{11}$/.test(id || '')) return; const v = $('#shv'), it = S.cur?.it;
  Object.assign(VP, { st: -1, t: 0, d: 0, muted: false }); clearTimeout(VP.tryT); clearTimeout(VP.hideT);
  const q = new URLSearchParams({ autoplay: 1, controls: 0, rel: 0, playsinline: 1, iv_load_policy: 3, disablekb: 1, fs: 0, enablejsapi: 1, origin: location.origin, widget_referrer: location.href });
  v.innerHTML = `<div class="vbox"><iframe src="https://www.youtube-nocookie.com/embed/${id}?${q}" title="${esc(label + (it ? ' · ' + it.title : ''))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
    <button class="vtap" data-act="vtap" aria-label="Mostrar controles"></button>
    <div class="vui"><button class="vbig" data-act="vpp" aria-label="Reproducir">${VI.play}</button>
      <div class="vctl"><button data-act="vmute" aria-label="Silenciar">${VI.vol}</button><input class="vseek" type="range" min="0" max="1" step="1" value="0" aria-label="Avanzar o retroceder"><span class="vtime">0:00 / 0:00</span><button data-act="vfs" aria-label="Pantalla completa">${VI.fs}</button></div></div></div>
   <div class="vbar"><span>${esc(label)}</span><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Abrir en YouTube</a><button class="sm ghost" data-act="vidclose">Cerrar vídeo</button></div>`;
  const f = v.querySelector('iframe');
  f.addEventListener('load', () => { const hi = () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), 'https://www.youtube-nocookie.com') } catch (e) { } }; hi(); setTimeout(hi, 400); setTimeout(hi, 1200) });
  v.querySelector('.vseek').addEventListener('input', e => { VP.t = +e.target.value; vCmd('seekTo', [VP.t, true]); vShowUI() });
  // Si el navegador no deja arrancar solo (algunos iPhone), se quita nuestra capa para usar el botón de YouTube
  VP.tryT = setTimeout(() => { if (VP.st === -1 || VP.st === 5) v.querySelector('.vbox')?.classList.add('blocked') }, 2500);
  try { new ResizeObserver(vFit).observe(v.querySelector('.vbox')) } catch (e) { }
  v.hidden = false; vFit(); v.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); vRotate();
  if (IS_TV) setTimeout(() => v.querySelector('.vtap')?.focus({ preventScroll: true }), 300);
}
// Mando de la tele con un vídeo: OK = pantalla completa (y luego pausa/seguir), ◀ ▶ = 10 s, Atrás = salir de pantalla completa
if (IS_TV) window.addEventListener('keydown', e => {
  const v = $('#shv'); if (!v || v.hidden || !v.querySelector('iframe')) return;
  const full = v.classList.contains('vfs'), onVid = document.activeElement?.closest?.('#shv .vbox');
  if (!full && !(onVid && e.key === 'Enter')) return;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation() };
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'MediaPlayPause') {
    stop(); if (!full) { vFull(true); if (!(VP.st === 1 || VP.st === 3)) { vCmd('playVideo'); VP.st = 3 } vShowUI(); return }
    const playing = VP.st === 1 || VP.st === 3; vCmd(playing ? 'pauseVideo' : 'playVideo'); VP.st = playing ? 2 : 3; vPaint(); vShowUI(playing ? 6e4 : 2500);
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'MediaRewind' || e.key === 'MediaFastForward') {
    stop(); VP.t = Math.max(0, Math.min((VP.d || 1e9) - 1, (VP.t || 0) + (/Right|Forward/.test(e.key) ? 10 : -10))); vCmd('seekTo', [VP.t, true]); vPaint(); vShowUI();
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { stop(); vShowUI() }
  else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'GoBack') { stop(); vFull(false) }
}, true);
async function vFull(on) {
  const v = $('#shv'), box = v?.querySelector('.vbox'); if (!box) return;
  if (IS_TV) { v.classList.toggle('vfs', !!on); vPaint(); setTimeout(vFit, 50); setTimeout(() => v.querySelector('.vtap')?.focus({ preventScroll: true }), 60); if (!on) setTimeout(() => v.scrollIntoView({ block: 'nearest' }), 80); return }
  if (on) {
    try { await (box.requestFullscreen || box.webkitRequestFullscreen).call(box); try { await screen.orientation?.lock?.('landscape') } catch (e) { } }
    catch (e) { v.classList.add('vfs') }   // sin pantalla completa real, la imitamos
  } else {
    v.classList.remove('vfs'); try { if (document.fullscreenElement) await document.exitFullscreen(); screen.orientation?.unlock?.() } catch (e) { }
  }
  vPaint();
}
// Al girar el móvil con un vídeo puesto: en horizontal ocupa toda la pantalla; al volver a vertical, vuelve a su sitio
const vLand = matchMedia('(orientation: landscape) and (pointer: coarse)');
function vRotate() { const v = $('#shv'); if (!v || v.hidden || !v.querySelector('iframe')) return; if (!document.fullscreenElement) v.classList.toggle('vfs', vLand.matches); vPaint(); setTimeout(vFit, 50) }
try { vLand.addEventListener('change', vRotate) } catch (e) { vLand.addListener?.(vRotate) }
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { try { screen.orientation?.unlock?.() } catch (e) { } } vPaint(); setTimeout(vFit, 50) });
function closeVideo() { const v = $('#shv'); clearTimeout(VP.tryT); clearTimeout(VP.hideT); if (document.fullscreenElement) { try { document.exitFullscreen() } catch (e) { } } if (v) { v.hidden = true; v.innerHTML = ''; v.classList.remove('vfs') } }
// Filas horizontales (reparto, clips, filas de Descubrir): flechas a los lados en vez de barra de desplazamiento.
// Solo sale la flecha hacia donde queda contenido. En pantallas táctiles se sigue deslizando con el dedo.
const HSEL = '.srow, .cast, .clrow';
function hsUpd(w) { const el = w.querySelector(':scope > .hsc'); if (!el) return; const m = el.scrollWidth - el.clientWidth; w.classList.toggle('can-l', el.scrollLeft > 4); w.classList.toggle('can-r', m > 4 && el.scrollLeft < m - 4) }
function armScrollers() {
  document.querySelectorAll(HSEL).forEach(el => {
    if (el.classList.contains('hsc')) return;
    const w = document.createElement('div'); w.className = 'hsw'; el.before(w); w.append(el); el.classList.add('hsc');
    w.insertAdjacentHTML('beforeend', '<button class="hsa l" data-act="hscroll" data-v="-1" aria-label="Anterior" tabindex="-1"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button class="hsa r" data-act="hscroll" data-v="1" aria-label="Siguiente" tabindex="-1"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>');
    const u = () => hsUpd(w); el.addEventListener('scroll', u, { passive: true }); el.addEventListener('load', u, true);
    try { new ResizeObserver(u).observe(el) } catch (e) { } u();
  });
}
{ let q = 0; new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; armScrollers() }) }).observe(document.body, { childList: true, subtree: true }) }
function hideSheet() { closeVideo(); $('#sheet').hidden = true; $('#shb').innerHTML = ''; S.sheet = ''; S.dirty = false; document.body.classList.remove('lock'); S.form = null }
function closeSheet() { const h = S.hist; hideSheet(); if (h) { S.hist = false; S.popping = true; history.back() } }
// Confirmación propia de la app (en vez de la ventana gris del navegador)
function ask(msg, ok = 'Aceptar', danger = false) {
  return new Promise(res => {
    $('#ask')?.remove();
    const d = document.createElement('div'); d.id = 'ask'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<div class="askc"><p>${esc(msg)}</p><div class="acts"><button class="ghost sm" data-r="0">Cancelar</button><button class="sm ${danger ? 'pri danger-pri' : 'pri'}" data-r="1">${esc(ok)}</button></div></div>`;
    const done = v => { d.remove(); removeEventListener('keydown', key, true); res(v) };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(false) } else if (e.key === 'Enter') { e.preventDefault(); done(true) } };
    d.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); else if (e.target === d) done(false) });
    addEventListener('keydown', key, true);
    document.body.append(d); d.querySelector('[data-r="1"]').focus();
  });
}
function askDiscard() {
  if ($('#discard')) return;
  const d = document.createElement('div'); d.id = 'discard'; d.className = 'confirm';
  d.innerHTML = '<p>Tienes cambios sin guardar.</p><div class="acts"><button class="sm danger" data-act="discardok">Descartar</button><button class="pri sm" data-act="keepedit">Seguir editando</button></div>';
  $('#shb').prepend(d); $('.sh').scrollTop = 0;
}
function requestClose() { if (S.dirty) askDiscard(); else closeSheet() }
addEventListener('popstate', () => {
  if (S.popping) { S.popping = false; return }
  if (!$('#zoom').hidden) { S.zoomHist = false; hideZoom(); return }
  if ($('#sheet').hidden) return;
  if (S.dirty) { try { history.pushState({ sheet: 1 }, ''); S.hist = true } catch (e) { } askDiscard(); return }
  S.hist = false; hideSheet();
});
/* ---------- portada a pantalla completa ---------- */
const bigImg = u => {
  if (!u) return '';
  if (u.includes('image.tmdb.org')) return u.replace(/\/t\/p\/w\d+\//, '/t/p/w780/');
  if (u.includes('covers.openlibrary.org')) return u.replace(/-[SM]\.jpg$/, '-L.jpg');
  if (u.includes('books.google')) return u.replace(/&fife=[^&]*/, '') + '&fife=w800-h1200';
  return u;
};
function openZoom() {
  const it = S.cur?.it; const small = it && posterOf(it); if (!small) return;
  const z = $('#zoom'), im = z.querySelector('img'), big = safeImg(bigImg(small)) || small;
  im.src = small; im.alt = 'Portada de ' + (it.title || '');
  if (big !== small) { const pre = new Image(); pre.referrerPolicy = 'no-referrer'; pre.onload = () => { if (!z.hidden && im.src === small) im.src = big }; pre.src = big }
  z.hidden = false; document.body.classList.add('zooming');
  try { history.pushState({ zoom: 1 }, ''); S.zoomHist = true } catch (e) { S.zoomHist = false }
  try { z.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => { }) } catch (e) { }
  z.querySelector('.zx').focus({ preventScroll: true });
}
function hideZoom() {
  const z = $('#zoom'); if (z.hidden) return false;
  z.hidden = true; z.querySelector('img').removeAttribute('src'); document.body.classList.remove('zooming');
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { });
  $('.cvbtn')?.focus({ preventScroll: true });
  return true;
}
function closeZoom() { if (hideZoom() && S.zoomHist) { S.zoomHist = false; S.popping = true; history.back() } }
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !$('#zoom').hidden) closeZoom() });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#zoom').hidden) { e.stopPropagation(); closeZoom() } }, true);
const refreshDetail = () => { if (S.sheet === 'item' && S.cur) openItem(S.cur.ctx, S.cur.id, true); else if (S.sheet === 'sintp' && S.sintP) openSintPerson(S.sintP, true) };
const srcOf = ctx => ({ prev: S.prev || [], other: S.other, mine: S.mine, fam: S.fam, inbox: S.inbox, sent: S.sent, sugg: S.sugg.map((x, i) => ({ ...x, id: String(i) })) }[ctx] || []);
function links(it) {
  const f = fichaOf(it), q = [it.title, it.year || f?.year].filter(Boolean).join(' ');
  if (it.kind === 'libro') return [['Goodreads', 'https://www.goodreads.com/search?q=' + enc([it.title, it.creator || f?.creator].filter(Boolean).join(' '))], f?.gbUrl && ['Google Books', f.gbUrl], f?.olUrl && ['Open Library', f.olUrl]].filter(Boolean);
  return [['FilmAffinity', 'https://www.filmaffinity.com/es/search.php?stext=' + enc(it.title)], ['IMDb', /^tt\d{5,12}$/.test(f?.imdbId || '') ? `https://www.imdb.com/title/${f.imdbId}/` : 'https://www.imdb.com/find/?q=' + enc(q)], f?.jw && ['Dónde verla (JustWatch)', f.jw]].filter(Boolean);
}
// Enlace para ver el título en cada plataforma: su buscador cuando se ha comprobado que funciona,
// y si no, la página de JustWatch del título (desde ahí se salta directo a cada servicio)
const WATCH = [
  [/netflix/, 'https://www.netflix.com/search?q='],
  [/amazon|prime video/, 'https://www.primevideo.com/-/es/search/ref=atv_nb_sug?phrase='],
  [/filmin/, 'https://www.filmin.es/busqueda/texto/', true],
  [/apple ?tv/, 'https://tv.apple.com/es/search?term='],
  [/google play/, 'https://play.google.com/store/search?c=movies&q='],
  [/youtube/, 'https://www.youtube.com/results?search_query='],
];
// En Android, tocar el logo abre la app del servicio (si está instalada) a través de Google Play,
// y copia el título para pegarlo en su buscador. Si no hay app, se usa el enlace web.
const APPS = [[/netflix/, 'com.netflix.mediaclient'], [/amazon|prime video/, 'com.amazon.avod.thirdpartyclient'], [/disney/, 'com.disney.disneyplus'], [/^(hbo ?)?max\b|hbo/, 'com.wbd.stream'], [/movistar/, 'es.plus.yomvi'], [/filmin/, 'com.filmin.filmin'], [/skyshowtime/, 'com.skyshowtime.skyshowtime.google'], [/youtube/, 'com.google.android.youtube']];
// Enlaces probados en Android: Prime Video abre su búsqueda si se deja que el móvil elija la app;
// Disney+ y Netflix se abren forzando su app. El resto, a través de Google Play.
const APP_LINK = {
  'com.amazon.avod.thirdpartyclient': { u: t => 'www.primevideo.com/-/es/search/ref=atv_nb_sug?phrase=' + enc(t), libre: true, busca: true },
  'com.disney.disneyplus': { u: t => 'www.disneyplus.com/es-es/search?q=' + enc(t) },
  'com.netflix.mediaclient': { u: t => 'www.netflix.com/search?q=' + enc(t) },
};
const IS_ANDROID = /Android/i.test(navigator.userAgent) && !/RecomendadosTV/.test(navigator.userAgent);
const appPkg = n => IS_ANDROID ? (APPS.find(([re]) => re.test(norm(n)))?.[1] || '') : '';
document.addEventListener('click', e => {
  // En la app de Android TV, la propia app abre el servicio de la tele (en la ficha si hay enlace directo)
  const tvA = window.RecTV && e.target.closest?.('a.logo[data-n]');
  if (tvA) { e.preventDefault(); e.stopImmediatePropagation(); window.RecTV.open(tvA.dataset.deep ? tvA.href : '', tvA.dataset.n || '', tvA.dataset.t || ''); return }
  const a = e.target.closest?.('a.logo[data-pkg]'); if (!a) return;
  e.preventDefault();
  const t = a.dataset.t || '', n = a.dataset.n || '';
  const own = APP_LINK[a.dataset.pkg], fb = `S.browser_fallback_url=${encodeURIComponent(a.href)};end`;
  // Con enlace directo a la ficha: se abre la app en ese título (Prime Video, dejando que el móvil elija la app)
  if (a.dataset.deep) { location.href = `intent://${a.href.replace(/^https:\/\//, '')}#Intent;scheme=https;${own?.libre ? '' : `package=${a.dataset.pkg};`}${fb}`; return }
  if (t && !own?.busca) { try { navigator.clipboard?.writeText(t) } catch (x) { } toast(`«${t}» copiado: si no sale ya buscado, pégalo en el buscador de ${n}`) }
  location.href = own ? `intent://${own.u(t)}#Intent;scheme=https;${own.libre ? '' : `package=${a.dataset.pkg};`}${fb}` : `intent://launch?id=${a.dataset.pkg}#Intent;scheme=market;package=com.android.vending;${fb}`;
}, true);
// Enlaces directos a la ficha en cada plataforma, a través de nuestro servicio en Cloudflare (que consulta JustWatch)
const JW_URL = 'https://recomendados-jw.recomendados-gdm.workers.dev/';
const DEEP = {};
function loadDeep(it) {
  const t = tmdbType(it), k = fkey(it); if (!JW_URL || !t || DEEP[k]) return;
  const f = fichaOf(it); if (!f?.act || !f.ref) return;
  DEEP[k] = 'cargando';
  const qs = new URLSearchParams({ q: it.title || '', y: f.year || it.year || '', imdb: f.imdbId || '', tmdb: String(it.ref?.id || f.ref.id), k: t });
  fetch(JW_URL + '?' + qs).then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(j => { DEEP[k] = Array.isArray(j.offers) ? j.offers : []; if (j.title) jwReconcile(it, k, DEEP[k]); if (S.cur?.it && fkey(S.cur.it) === k) refreshDetail() })
    .catch(e => { console.warn('JustWatch', e); DEEP[k] = [] });
}
// TMDB recibe las plataformas de JustWatch con retraso (y la ficha se guarda hasta una semana).
// Si JustWatch (al día) dice otra cosa, manda JustWatch: se corrige la ficha para todos.
const JW_T = { FLATRATE: 'suscripción', FREE: 'gratis', ADS: 'gratis', RENT: 'alquiler', BUY: 'compra' };
function jwReconcile(it, k, offers) {
  const f = S.fichas[k]; if (!f) return;
  const logo = n => (f.plataformas || []).find(p => norm(p.n) === norm(n) || (platOf(p.n) && platOf(p.n) === platOf(n)))?.logo || '';
  const seen = new Set(), next = [];
  for (const o of offers) { const t = JW_T[o.m]; if (!t || !o.n) continue; const key = o.n + '|' + t; if (seen.has(key)) continue; seen.add(key); next.push({ n: o.n, t, logo: logo(o.n) }) }
  const sig = a => (a || []).filter(p => p.t === 'suscripción' || p.t === 'gratis').map(p => norm(p.n) + '|' + p.t).sort().join(',');
  if (sig(next) === sig(f.plataformas)) return;
  // Se conservan alquiler y compra de TMDB si JustWatch no los trae (solo se corrige lo que importa: suscripción y gratis)
  const keep = next.some(p => p.t === 'alquiler' || p.t === 'compra') ? [] : (f.plataformas || []).filter(p => p.t === 'alquiler' || p.t === 'compra');
  const plataformas = [...next, ...keep].slice(0, 40);
  S.fichas[k] = { ...f, plataformas };
  mergeFicha(k, { plataformas }).catch(e => console.warn('ficha', e));
  render();
}
// Solo para la cuenta de Miguel, que tiene HBO Max de Bulgaria: se mira en JustWatch Bulgaria al abrir una ficha
const HBO_BG_UID = 'hXs7mlgpJ9cXzJP46vK8Dhn77Ze2';
const BG = {};
// Resultados guardados en el dispositivo 3 días, para marcar en verde las tarjetas de «Mi lista» sin volver a preguntar
const BGC = (() => { try { return JSON.parse(localStorage.getItem('rec.bgc') || '{}') } catch (e) { return {} } })(), BG_TTL = 3 * 864e5;
const bgSaveC = () => { try { localStorage.setItem('rec.bgc', JSON.stringify(BGC)) } catch (e) { } };
const bgOn = () => S.uid === HBO_BG_UID && !!JW_URL;
function bgFetch(it) {
  const t = tmdbType(it), f = fichaOf(it), k = fkey(it);
  const qs = new URLSearchParams({ q: f?.origTitle || it.title || '', y: f?.year || it.year || '', imdb: f?.imdbId || '', tmdb: String(it.ref?.id || tmdbRefOf(it)?.id || ''), k: t, c: 'BG' });
  return fetch(JW_URL + '?' + qs).then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(j => { const o = (Array.isArray(j.offers) ? j.offers : []).filter(o => /^(HBO )?Max$/i.test(o.n) && (o.m === 'FLATRATE' || o.m === 'ADS' || o.m === 'FREE')).slice(0, 1); BG[k] = o; BGC[k] = { v: o.length ? 1 : 0, at: Date.now() }; bgSaveC(); return o });
}
function loadBG(it) {
  const t = tmdbType(it), k = fkey(it); if (!bgOn() || !t || BG[k]) return;
  const f = fichaOf(it); if (!f?.act) return;
  BG[k] = 'cargando';
  bgFetch(it).then(() => { if (S.cur?.it && fkey(S.cur.it) === k) refreshDetail(); bgRerender() }).catch(e => { console.warn('JustWatch BG', e); delete BG[k] });
}
const bgIn = it => { const c = BGC[fkey(it)]; return !!c?.v && Date.now() - c.at < BG_TTL * 2 };
// Cola en segundo plano, con mucha calma para no saturar JustWatch (del que dependen los enlaces de todos):
// de una en una, cada 4 s, como mucho 25 por sesión; si falla una, se para y no vuelve a intentarlo hasta dentro de 2 horas.
let bgBusy = false, bgT = 0, bgDone = 0;
const bgOff = () => { try { return Date.now() < +(localStorage.getItem('rec.bgoff') || 0) } catch (e) { return false } };
const bgRerender = () => { clearTimeout(bgT); bgT = setTimeout(() => { if (S.tab === 'mi-lista') render() }, 900) };
async function bgSweep() {
  if (!bgOn() || bgBusy || bgOff() || document.visibilityState !== 'visible') return; bgBusy = true;
  try {
    const todo = S.mine.filter(it => tmdbType(it) && fichaOf(it)?.act && !BG[fkey(it)] && !(BGC[fkey(it)] && Date.now() - BGC[fkey(it)].at < BG_TTL));
    for (const it of todo) {
      if (bgDone >= 25 || bgOff() || document.visibilityState !== 'visible') break;
      const k = fkey(it); BG[k] = 'cargando'; bgDone++;
      try { await bgFetch(it) } catch (e) { delete BG[k]; try { localStorage.setItem('rec.bgoff', String(Date.now() + 2 * 36e5)) } catch (e2) { } break }
      bgRerender(); await new Promise(r => setTimeout(r, 4000));
    }
  } finally { bgBusy = false }
}
function bgHTML(it) {
  const o = BG[fkey(it)]; if (!Array.isArray(o) || !o.length) return '';
  const u = safeUrl(o[0].u), pk = appPkg('HBO Max');
  return `<p class="plbg"><span class="mut">En Bulgaria (solo tú):</span> ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener" title="Abrir en HBO Max Bulgaria" data-t="${esc(it.title)}" data-n="HBO Max"${pk ? ` data-pkg="${esc(pk)}"` : ''} data-deep="1" class="logo">` : '<span class="logo">'}🇧🇬 HBO Max${u ? '<span class="go" aria-hidden="true">↗</span></a>' : '</span>'}</p>`;
}
function deepUrl(it, n) {
  const o = DEEP[fkey(it)]; if (!Array.isArray(o) || !o.length) return '';
  const nn = norm(n), pn = platOf(n), m = o.find(x => norm(x.n) === nn) || (pn && o.find(x => platOf(x.n) === pn));
  return m ? safeUrl(m.u) || '' : '';
}
function watchUrl(n, it, f) {
  const title = it.title, d = deepUrl(it, n); if (d) return d;
  const w = WATCH.find(([re]) => re.test(norm(n)));
  if (w && title) return w[1] + (w[2] ? encodeURIComponent(title.replace(/[\/?#]/g, ' ').trim()) + '?q=' + enc(title) : enc(title));
  return f?.jw || '';
}
function infoHTML(it) {
  const f = fichaOf(it), key = fkey(it), a = avgK(key), busy = S.busyK.has(key), book = it.kind === 'libro';
  const chip = (lab, val, max, sub, url) => val ? `${safeUrl(url) ? `<a class="sc" href="${esc(safeUrl(url))}" target="_blank" rel="noopener">` : '<span class="sc">'}<small>${lab}</small><b>${esc(val)}</b><small>/${max}${sub ? ' · ' + esc(sub) : ''}</small>${safeUrl(url) ? '</a>' : '</span>'}` : '';
  let notas = book ? chip('Google Books', f?.gb, 5, f?.gbCount ? f.gbCount + ' votos' : '', f?.gbUrl) + chip('Open Library', f?.ol, 5, f?.olCount ? f.olCount + ' votos' : '', f?.olUrl)
    : chip('IMDb', f?.imdb, 10, f?.imdbVotes ? f.imdbVotes + ' votos' : '', /^tt\d{5,12}$/.test(f?.imdbId || '') ? `https://www.imdb.com/title/${f.imdbId}/` : '') + `<a class="sc" href="https://www.filmaffinity.com/es/search.php?stext=${enc(it.title)}" target="_blank" rel="noopener"><small>FilmAffinity</small><b>Ver</b><small>nota en su web</small></a>`;
  if (book) notas += `<a class="sc" href="https://www.goodreads.com/search?q=${enc([it.title, it.creator || f?.creator].filter(Boolean).join(' '))}" target="_blank" rel="noopener"><small>Goodreads</small><b>Ver</b><small>nota en su web</small></a>`;
  notas += `<span class="sc app"><small>Nota de la app</small><b>${a ? a.a : '—'}</b><small>${a ? `sobre 10 · ${a.n} voto${a.n > 1 ? 's' : ''}` : 'sin votos'}</small></span>`;
  let plat = '';
  if (!book && f?.act) {
    const g = {}; (f.plataformas || []).forEach(p => (g[p.t || 'otras'] ??= []).push(p));
    const order = [['suscripción', 'Con suscripción'], ['gratis', 'Gratis'], ['alquiler', 'Alquiler'], ['compra', 'Compra']];
    plat = `<div class="plat"><h4>Dónde verla en España</h4>${(f.plataformas || []).length ? order.filter(([k]) => g[k]).map(([k, l]) => `<p><span class="mut">${l}:</span> ${g[k].map(p => { const u = watchUrl(p.n, it, f), pk = u && appPkg(p.n), dp = !!deepUrl(it, p.n); return `<${u ? `a href="${esc(u)}" target="_blank" rel="noopener" title="Abrir en ${esc(p.n)}"${` data-t="${esc(it.title)}" data-n="${esc(p.n)}"${pk ? ` data-pkg="${esc(pk)}"` : ''}${dp ? ' data-deep="1"' : ''}`}` : 'span'} class="logo">${/^\/[\w.-]+$/.test(p.logo || '') ? `<img src="${esc(img(p.logo, 'w92'))}" alt="">` : ''}${esc(p.n)}${u ? '<span class="go" aria-hidden="true">↗</span>' : ''}</${u ? 'a' : 'span'}>` }).join('')}</p>`).join('') : '<p class="mut">Ahora mismo no está en ninguna plataforma de streaming en España.</p>'}${bgHTML(it)}<p class="mut small">Datos de JustWatch${f.jw ? ` · <a href="${esc(f.jw)}" target="_blank" rel="noopener">ver en JustWatch</a>` : ''}</p></div>`;
  }
  const state = busy ? '<p class="mut">Buscando datos…</p>' : S.lerr[key] ? `<p class="err">${esc(S.lerr[key])}</p>` : f?.act && !f.ref ? '<p class="mut">No encontré este título en la base de datos. Usa «Editar» para elegir el correcto.</p>' : '';
  return `<div class="info"><div class="scores">${notas}</div>${f?.sinopsis ? `<p class="syn${S.synOpen ? ' open' : ''}">${esc(f.sinopsis)}</p>${f.sinopsis.length > 220 && !S.synOpen ? '<button class="ghost sm" data-act="synmore" style="justify-self:start">Ver más</button>' : ''}` : ''}${plat}${state}
   <p class="mut small">${f?.act ? 'Actualizado ' + esc(ago(f.act)) : ''} ${busy ? '' : `<button class="ghost sm" data-act="lookup">${f?.act ? 'Actualizar' : 'Buscar datos'}</button>`}</p></div>`;
}
// En la lista del grupo, solo quien añadió un título puede editarlo; borrarlo, también quien administra el grupo.
// (Los títulos antiguos sin autor siguen abiertos a todos.)
const famMine = it => !it.addedBy || it.addedBy === S.uid;
const famAdmin = () => S.groups?.[S.g]?.doc?.admin === S.uid;
const clipsOf = it => (Array.isArray(it?.clips) ? it.clips : []).filter(x => /^[\w-]{11}$/.test(x)).slice(0, 5);
function clipsHTML(it) {
  const c = clipsOf(it); if (!c.length || it.kind === 'libro') return '';
  return `<div class="clips"><h4>Clips</h4><div class="clrow">${c.map((id, i) => `<button class="clipb" data-act="clip" data-v="${id}" data-t="Clip ${i + 1}" aria-label="Ver el clip ${i + 1}"><img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="pl" aria-hidden="true">▶</span></button>`).join('')}</div></div>`;
}
function openItem(ctx, id, keep) {
  const it = srcOf(ctx).find(x => x.id === id); if (!it) { closeSheet(); return }
  if (!keep) { S.synOpen = false; S.listenOpen = false; closeVideo() }
  S.cur = { ctx, id, it }; const k = K[it.kind] || K.peli, lib = it.kind === 'libro', f = fichaOf(it);
  const line = [it.by && ctx !== 'inbox' && ctx !== 'sent' ? 'Recomendado por ' + it.by : '', ctx === 'fam' && it.addedBy ? 'Añadido por ' + who(it.addedBy) : '', ctx === 'other' ? 'En la lista de ' + who(S.otherId) + ' · ' + ((K[it.kind] || K.peli).s[ST.indexOf(it.status || 'pendiente')] || '') + (myNota(it) ? ' · ' + starsTxt(myNota(it)) + ' (' + myNota(it) + '/10)' : '') : '', ctx === 'inbox' ? 'Te lo envió ' + whoEnv(it, it.from) : '', ctx === 'sent' ? 'Enviado a ' + whoEnv(it, it.to) : '', ctx === 'sugg' && it.why ? it.why : '', ctx === 'prev' && it._back ? (it._back.sim ? `Parecida a «${it._back.name}»` : (it.kind === 'libro' ? 'De los libros de ' : 'De la filmografía de ') + it._back.name) : '', ctx === 'prev' && it.why ? it.why : ''].filter(Boolean).join(' · ');
  const stars = halfStars;
  let c = '', top = '';
  if (ctx === 'mine') top = `<div class="seg">${ST.map((s, i) => `<button data-act="status" data-v="${s}" aria-pressed="${(it.status || 'pendiente') === s}">${k.s[i]}</button>`).join('')}</div>${stars('rate', myNota(it))}`, c = `
    <div class="acts"><button class="pri" data-act="send">Compartir…</button><button data-act="copyfam">Añadir al grupo</button><button data-act="edit">Editar</button><button class="ghost danger" data-act="del">Borrar</button></div>`;
  if (ctx === 'fam') {
    const seen = it.seenBy || [], me = seen.includes(S.uid);
    top = `${stars('vote', myVote(fkey(it)))}<button class="wide ${me ? 'ok' : ''}" data-act="seen">${me ? '✓ ' + (lib ? 'Lo he leído' : 'Lo he visto') : (lib ? 'Marcar como leído' : 'Marcar como visto')}</button>${seen.length ? `<p class="mut">${lib ? 'Leído' : 'Visto'} por: ${esc(seen.map(who).join(', '))}</p>` : ''}`; c = `
    <div class="acts"><button class="pri" data-act="send">Compartir…</button><button data-act="copymine">Guardar en mi lista</button>${famMine(it) ? '<button data-act="edit">Editar</button>' : ''}${famMine(it) || famAdmin() ? '<button class="ghost danger" data-act="del">Borrar</button>' : ''}</div>`;
  }
  if (ctx === 'inbox') c = it.state === 'nueva' ? `<div class="acts"><button class="pri" data-act="keep" data-id="${esc(id)}">Guardar en mi lista</button><button data-act="tofam" data-id="${esc(id)}">Añadir al grupo</button><button class="ghost" data-act="discard" data-id="${esc(id)}">Descartar</button></div>` : `<p class="mut">${it.state === 'guardada' ? 'Ya la guardaste.' : 'La descartaste.'}</p>`;
  if (ctx === 'prev') { const mineIt = inMyLists(it); c = `<div class="acts">${mineIt ? `<button class="pri" data-act="personopen" data-v="${esc(mineIt.id)}">Ya está en tu lista: abrir</button>` : '<button class="pri" data-act="prevmine">＋ Mi lista</button>'}<button data-act="prevfam">Añadir al grupo</button></div>${it._back ? `<div class="acts"><button class="sm ghost" data-act="prevback">‹ Volver a ${it._back.sim ? 'los similares' : esc(it._back.name)}</button></div>` : ''}` }
  if (ctx !== 'mine' && ctx !== 'fam' && it.kind !== 'saga') top = `<div class="ovote"><span class="lbl">Tu nota${it.kind === 'libro' ? ' (si lo has leído)' : ' (si la has visto)'}</span>${stars('ovote', myVote(fkey(it)))}</div>`;
  if (ctx === 'other') c = `<div class="acts"><button class="pri" data-act="othermine">Guardar en mi lista</button><button data-act="otherfam">Añadir al grupo</button></div>`;
  if (ctx === 'sugg') c = `<div class="acts"><button class="pri" data-act="savesugg">Guardar en mi lista</button><button data-act="suggfam">Añadir al grupo</button><button data-act="sgseen" data-id="${esc(id)}">✓ ${lib ? 'Ya lo leí' : 'Ya la vi'}</button><button class="ghost" data-act="sgno" data-id="${esc(id)}">✕ Descartar</button></div>`;
  // Sugerencias, recibidas, vistas previas y listas de otros: «Guardar en mi lista / Añadir al grupo» arriba, junto al título
  // (abajo del todo, tras el reparto, no se veían, sobre todo en la tele)
  if (c && ['sugg', 'prev', 'inbox', 'other'].includes(ctx)) { top = c.replace('<div class="acts">', '<div class="acts qa">') + top; c = '' }
  openSheet(`<div class="det">${posterOf(it) ? `<button class="cvbtn" data-act="zoom" aria-label="Ver la portada a pantalla completa">${coverHTML(it, true)}</button>` : coverHTML(it)}<div><span class="kind">${edadHTML(it)}${k.n}${(it.year || f?.year) ? ' · ' + esc(it.year || f.year) : ''}</span>${it.kind !== 'libro' && edadOf(it) != null ? `<span class="mut small">${edadOf(it) ? esc(EDAD_T[edadOf(it)] || '') : 'Sin calificación por edades en España'}</span>` : ''}<h2>${esc(it.title)}</h2>${(it.creator || f?.creator) ? `<p class="m">${creatorLinks(it, String(it.creator || f.creator))}</p>` : ''}${line ? `<p class="by">${esc(line)}</p>` : ''}</div><div class="drest"><div id="shv" hidden></div><div class="dlinks">${sagaLinkOrAdd(it, ctx)}${trailerOf(it) ? `<button class="dlink" data-act="trailer">${DI.play}<span>Tráiler</span></button>` : ''}<button class="dlink" data-act="similar">${DI.sim}<span>Similares</span></button></div>
   ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}${top ? `<div class="mine">${top}</div>` : ''}${probHTML(it)}</div></div>${clipsHTML(it)}${infoHTML(it)}${castHTML(it)}${c}
   ${ctx !== 'mine' && ctx !== 'fam' && it.kind !== 'saga' ? '<div class="acts shout"><button data-act="send">Compartir…</button></div>' : ''}<p class="mut small">Ver en: ${links(it).map(([n, u]) => `<a href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>${ctx === 'fam' ? commentsHTML(it) : ''}`, 'item', keep);
  upgradeImgs($('#sheet .det'));
  if (!keep) enrich(it, false);
  loadDeep(it); loadBG(it);
}

/* ---------- datos de cada título ---------- */
async function enrich(it, force) {
  if (!it?.title) return;
  const key = fkey(it), f = S.fichas[key];
  if (S.busyK.has(key)) return;
  if (!force && f?.act && Date.now() - f.act < WEEK) return;
  if (!force && S.lerr[key]) return;
  S.busyK.add(key); delete S.lerr[key]; refreshDetail();
  try {
    let ref = it.ref || f?.ref || null;
    if (!ref && (it.kind === 'libro' || CONFIG.tmdbKey)) {
      const res = await searchTitles(it.kind, it.kind === 'libro' ? [it.title, it.creator].filter(Boolean).join(' ') : it.title, it.kind === 'libro' ? '' : it.year);
      ref = (res.find(r => norm(r.title) === norm(it.title)) || res[0])?.ref || null;
    }
    const d = { kind: it.kind, title: it.title, act: Date.now() };
    if (ref?.src === 'tmdb') Object.assign(d, await tmdbData(ref));
    else if (it.kind === 'libro') Object.assign(d, await bookData(ref, it));
    d.ref = ref;
    await mergeFicha(key, d);
  } catch (e) { console.warn(e); S.lerr[key] = /clave/.test(e?.message) ? e.message : 'No se pudieron traer los datos. Inténtalo más tarde.' }
  S.busyK.delete(key); refreshDetail(); render();
}
async function vote(it, n) {
  const v = Math.max(0, Math.min(10, Math.round(n || 0))), key = fkey(it), gs = S.perfil?.grupos || [];
  if (S.perfil) S.perfil.notas = { ...(S.perfil.notas || {}), [key]: v };
  try {
    await F.setDoc(D('perfiles', S.uid), { notas: { [key]: v } }, { merge: true });
    await Promise.all(gs.map(g => F.setDoc(D('grupos', g, 'votos', S.uid), { notas: { [key]: v } }, { merge: true }).catch(e => console.warn(e))));
    // Para quien aún use la versión antigua de la app en «Familia»
    if (gs.some(isLegacy)) await mergeFicha(key, { kind: it.kind, title: it.title, notas: { [S.uid]: v }, votos: { [S.uid]: Math.round(v / 2) } }).catch(() => { });
    else if (!S.fichas[key]) await mergeFicha(key, { kind: it.kind, title: it.title }).catch(() => { });
  } catch (e) { console.warn(e); toast('No se pudo guardar tu voto.') }
}
let refreshed = false;
async function refreshStale() {
  if (refreshed) return; refreshed = true; setTimeout(backfillEdad, 4000);
  const all = [...S.mine, ...S.fam].filter(it => { const f = fichaOf(it); return !f?.act || Date.now() - f.act > WEEK });
  for (const it of all.slice(0, 12)) await enrich(it, false);
}

/* ---------- sugerencias ---------- */
const core = t => norm(t).replace(/\(.*?\)|\[.*?\]/g, ' ').split(/[|\/]/)[0].replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
const listY = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : (a[0] || '');
const myRating = it => S.mine.includes(it) ? myNota(it) : myVote(fkey(it));
async function discover() {
  S.dbusy = true; S.derr = ''; render();
  try {
    const pool = [...S.mine, ...S.fam];
    const seenT = new Set([...pool, ...S.inbox].flatMap(x => [norm(x.title), core(x.title)]));
    const hidT = new Set(Object.values(S.hidden).flatMap(h => [norm(h.title || ''), core(h.title || '')]));
    const seenKeys = new Set([...pool, ...S.inbox].filter(x => x.ref).map(fkey));
    const skip = r => !r.title || (r.ref && seenKeys.has(fkey(r))) || seenT.has(norm(r.title)) || seenT.has(core(r.title)) || S.hidden[fkey(r)] || hidT.has(core(r.title));
    for (const it of pool.filter(x => !fichaOf(x)?.act).slice(0, 8)) await enrich(it, false);
    // Qué te gustó (pesa más un 5 que un 4), qué gustó en el grupo y qué no te gustó.
    const bases = new Map(), disliked = [];
    for (const it of pool) {
      const m = myRating(it), g = +(avgK(fkey(it))?.a || 0), k = fkey(it);
      let b = null;
      if (m >= 8) b = { it, w: m >= 10 ? 2 : m >= 9 ? 1.5 : 1, mine: true, r: m };
      else if (!m && g >= 8) b = { it, w: 0.75, mine: false, r: g };
      else if (m && m <= 4) disliked.push(it);
      if (b && (!bases.has(k) || bases.get(k).w < b.w)) bases.set(k, b);
    }
    let base = [...bases.values()];
    // Si hay pocas notas, también sirven los títulos de tu lista y de la del grupo aunque no estén puntuados
    if (base.length < 6) {
      const low = new Set(disliked.map(fkey)), used0 = new Set(base.map(b => fkey(b.it)));
      const extra = [...S.mine.filter(it => !myRating(it)).map(it => ({ it, src: 'mia' })), ...S.fam.filter(it => !myRating(it) && !(+(avgK(fkey(it))?.a || 0))).map(it => ({ it, src: 'grupo' }))]
        .filter(x => x.it.kind !== 'libro' && !low.has(fkey(x.it)) && !used0.has(fkey(x.it)) && used0.add(fkey(x.it)))
        .sort((a, b) => (b.it.created || 0) - (a.it.created || 0)).slice(0, 12 - base.length);
      for (const x of extra) if (!fichaOf(x.it)?.recs) await enrich(x.it, false);
      base = base.concat(extra.map(x => ({ it: x.it, w: x.src === 'mia' ? 0.5 : 0.4, mine: null, src: x.src, r: 0 })));
    }
    const score = new Map();
    for (const b of base) for (const r of fichaOf(b.it)?.recs || []) {
      if (skip(r)) continue;
      const k = fkey(r), e = score.get(k) || { ...r, n: 0, from: [] };
      e.n += b.w; if (!e.from.includes(b)) e.from.push(b); score.set(k, e);
    }
    for (const it of disliked) for (const r of fichaOf(it)?.recs || []) { const e = score.get(fkey(r)); if (e) e.n -= 1.5 }
    const ranked = [...score.values()].filter(e => e.n > 0).sort((a, b) => b.n - a.n || b.from.length - a.from.length);
    const out = [], used = new Set(), usedT = new Set();
    const add = (e, sec, secT, why, showWhy) => { const k = fkey(e), ct = e.kind + ':' + core(e.title); if (used.has(k) || usedT.has(ct)) return; used.add(k); usedT.add(ct); out.push({ kind: e.kind, ref: e.ref, title: e.title, year: e.year || '', creator: e.creator || '', poster: e.poster || '', by: '', note: '', sec, secT, why, showWhy, key: k }) };
    const label = b => b.mine === true ? 'te gustó' : b.mine === false ? 'gustó en el grupo' : b.src === 'grupo' ? 'está en la lista del grupo' : 'tienes en tu lista';
    // 1) Lo que encaja con varios favoritos a la vez
    for (const e of ranked.filter(e => e.from.length >= 2).slice(0, 10))
      add(e, 'multi', 'Encajan con varios de tus favoritos', 'Por ' + listY(e.from.slice(0, 3).map(b => b.it.title)), true);
    // 2) Una sección por cada favorito
    let nsec = 0;
    for (const b of [...base].sort((a, c) => c.w - a.w || c.r - a.r)) {
      if (nsec >= 5) break;
      const items = ranked.filter(e => e.from.includes(b) && !used.has(fkey(e))).slice(0, 8);
      if (items.length < 2) continue; nsec++;
      const t = b.mine === null ? `Parecidas a «${b.it.title}»${b.src === 'grupo' ? ', de la lista del grupo' : ''}` : `Porque ${label(b)} «${b.it.title}»`;
      for (const e of items) add(e, 'p:' + fkey(b.it), t, `Porque ${label(b)} ${b.it.title}`, false);
    }
    // 3) Directores, creadores, actores y géneros (TMDB) y temas de libros
    const soon = []; S.favGenres = null;
    try { await moreVariety(base, skip, add, r => !used.has(fkey(r)) && !usedT.has(r.kind + ':' + core(r.title)), soon) } catch (e) { console.warn(e) }
    // Sigue tus sagas y próximos estrenos
    try { await sagaSugg(add, soon) } catch (e) { console.warn(e) }
    const hoy = new Date().toISOString().slice(0, 10);
    for (const x of soon.filter(x => (x.r.date || '') > hoy).sort((a, b) => a.r.date.localeCompare(b.r.date)).slice(0, 10)) if (!S.hidden[fkey(x.r)]) add(x.r, 'pronto', 'Próximos estrenos de tus sagas y directores', `${x.why} · llega el ${fechaES(x.r.date)}`, true);
    // Para ver esta noche en mis plataformas
    try { await tonight(skip, add) } catch (e) { console.warn(e) }
    // 3b) Más libros de los autores que te gustan
    const authors = [...new Set(base.filter(b => b.it.kind === 'libro').sort((a, c) => c.w - a.w).map(b => (b.it.creator || fichaOf(b.it)?.creator || '').split(',')[0].trim()).filter(Boolean))].slice(0, 3);
    for (const a of authors) {
      try {
        const res = (S.gbDown ? await olSearch('', a, 8).catch(() => []) : await searchTitles('libro', `inauthor:"${a}"`).catch(() => olSearch('', a, 8))).filter(r => !skip(r) && !used.has(fkey(r))).slice(0, 6);
        for (const r of res) add({ ...r, kind: 'libro' }, 'a:' + a, `Más de ${a}`, `Otro libro de ${a}`, false);
      } catch (e) { }
    }
    // 4) El resto
    for (const e of ranked.filter(e => !used.has(fkey(e))).slice(0, 8)) add(e, 'mas', 'Más sugerencias', 'Por ' + listY(e.from.slice(0, 2).map(b => b.it.title)), true);
    // Orden de secciones: esta noche, lo que encaja con varios, dos secciones «porque te gustó», y después tus sagas
    const secOrder = []; for (const x of out) if (!secOrder.includes(x.sec)) secOrder.push(x.sec);
    const rest = secOrder.filter(k => !['noche', 'multi', 'sagas', 'pronto', 'mas'].includes(k));
    const order = [...secOrder.filter(k => k === 'noche'), ...secOrder.filter(k => k === 'multi'), ...rest.slice(0, 2), ...secOrder.filter(k => k === 'sagas'), ...rest.slice(2), ...secOrder.filter(k => k === 'pronto'), ...secOrder.filter(k => k === 'mas')];
    S.sugg = [...S.sugg.filter(x => x.sec === 'juntos'), ...order.flatMap(k => out.filter(x => x.sec === k))];
    markAvail(S.sugg);
    if (!S.sugg.length) S.derr = pool.length ? 'Todavía no hay suficientes datos. Puntúa algunos títulos y vuelve a probar.' : '';
  } catch (e) { console.warn(e); S.derr = 'No se pudieron calcular sugerencias.' }
  S.dbusy = false; S.discovered = true; render();
}
const autoDiscover = () => { if (S.mineAny && S.fichasAny && S.tab === 'descubrir' && !S.discovered && !S.dbusy) discover() };

/* ---------- más variedad en Descubrir ---------- */
const VC = new Map();
const vcache = (k, fn) => { if (!VC.has(k)) VC.set(k, fn().catch(e => { VC.delete(k); throw e })); return VC.get(k) };
const tmdbRec = (r, type) => ({ kind: type === 'tv' ? 'serie' : 'peli', ref: { src: 'tmdb', type, id: r.id }, title: r.title || r.name || '', year: (r.release_date || r.first_air_date || '').slice(0, 4), creator: '', poster: img(r.poster_path) });
const GEN_ES = { 'action & adventure': 'acción y aventura', 'sci-fi & fantasy': 'ciencia ficción y fantasía', 'war & politics': 'bélico y política', 'kids': 'infantil', 'news': 'noticias', 'reality': 'telerrealidad', 'soap': 'telenovela', 'talk': 'tertulias' };
const SUBJ = { 'science fiction': 'ciencia ficción', 'fantasy': 'fantasía', 'thrillers': 'thriller', 'thriller': 'thriller', 'suspense': 'suspense', 'mystery': 'misterio', 'mystery & detective': 'misterio', 'historical': 'novela histórica', 'historical fiction': 'novela histórica', 'romance': 'romántica', 'horror': 'terror', 'crime': 'novela negra', 'biography & autobiography': 'biografías', 'classics': 'clásicos', 'action & adventure': 'aventuras', 'adventure stories': 'aventuras', 'humor': 'humor', 'literary': 'narrativa', 'dystopian': 'distopías', 'space opera': 'ciencia ficción', 'hard science fiction': 'ciencia ficción' };
async function moreVariety(base, skip, add, free, soon = []) {
  let fav = [...base].filter(b => b.mine !== null).sort((a, c) => c.w - a.w || c.r - a.r);
  if (fav.length < 3) fav = fav.concat(base.filter(b => b.src === 'mia').slice(0, 4));
  const tm = fav.filter(b => b.it.ref?.src === 'tmdb' && /^\d+$/.test(String(b.it.ref.id))).slice(0, 6);
  // Fichas de TMDB con reparto, dirección y géneros
  const det = (await Promise.all(tm.map(b => vcache('d:' + b.it.ref.type + b.it.ref.id, () => tmdb(`/${b.it.ref.type}/${b.it.ref.id}`, { append_to_response: 'credits' })).then(j => ({ b, j })).catch(() => null)))).filter(Boolean);
  const people = new Map(), genres = new Map();
  const bump = (m, k, v, b) => { const e = m.get(k) || { ...v, w: 0, from: [] }; e.w += b.w; if (!e.from.includes(b.it.title)) e.from.push(b.it.title); m.set(k, e) };
  for (const { b, j } of det) {
    const type = b.it.ref.type;
    if (type === 'movie') for (const c of (j.credits?.crew || []).filter(c => c.job === 'Director').slice(0, 2)) bump(people, 'c' + c.id, { id: c.id, name: c.name, role: 'dir' }, b);
    else for (const c of (j.created_by || []).slice(0, 2)) bump(people, 'c' + c.id, { id: c.id, name: c.name, role: 'cre' }, b);
    for (const c of (j.credits?.cast || []).slice(0, 3)) bump(people, 'a' + c.id, { id: c.id, name: c.name, role: 'act' }, b);
    for (const g of j.genres || []) bump(genres, type + g.id, { id: g.id, name: g.name, type }, b);
  }
  const rank = m => [...m.values()].sort((a, c) => c.from.length - a.from.length || c.w - a.w);
  S.favGenres = { movie: rank(genres).filter(g => g.type === 'movie').slice(0, 3).map(g => g.id), tv: rank(genres).filter(g => g.type === 'tv').slice(0, 3).map(g => g.id) };
  const section = (list, sec, t, why) => { const got = list.filter(r => r.title && r.poster && !skip(r) && free(r)); const seenK = new Set(), uniq = got.filter(r => { const k = core(r.title); if (seenK.has(k)) return false; seenK.add(k); return true }).slice(0, 8); if (uniq.length < 3) return 0; for (const r of uniq) add(r, sec, t, why, false); return uniq.length };
  // Dirección / creación: hasta 2 personas
  for (const p of rank(people).filter(p => p.role !== 'act').slice(0, 2)) {
    try {
      const cr = await vcache('p:' + p.id, () => tmdb(`/person/${p.id}/combined_credits`));
      const jobs = (cr.crew || []).filter(c => ['Director', 'Creator'].includes(c.job) && c.vote_count >= 50).sort((a, c) => c.vote_count - a.vote_count);
      const hoy = new Date().toISOString().slice(0, 10);
      for (const c of (cr.crew || []).filter(c => c.job === 'Director' && (c.release_date || '') > hoy)) soon.push({ r: { ...tmdbRec(c, 'movie'), date: c.release_date }, why: `Nueva de ${p.name}, ${p.role === 'dir' ? 'director' : 'creador'} de ${p.from[0]}` });
      const t = `Más de ${p.name}`, what = p.role === 'dir' ? 'director' : 'creador';
      section(jobs.map(r => tmdbRec(r, r.media_type === 'tv' ? 'tv' : 'movie')), 'd:' + p.id, `${t}, ${what} de «${p.from[0]}»`, `De ${p.name}, ${what} de ${p.from[0]}`);
    } catch (e) { }
  }
  // Reparto: hasta 2 actores o actrices
  for (const p of rank(people).filter(p => p.role === 'act').slice(0, 2)) {
    try {
      const cr = await vcache('p:' + p.id, () => tmdb(`/person/${p.id}/combined_credits`));
      const roles = (cr.cast || []).filter(c => c.vote_count >= 150 && !(c.genre_ids || []).some(g => g === 10767 || g === 10763) && !/^(himself|herself|self|él mismo|ella misma)/i.test(c.character || '')).sort((a, c) => c.vote_count - a.vote_count);
      section(roles.map(r => tmdbRec(r, r.media_type === 'tv' ? 'tv' : 'movie')), 'c:' + p.id, `Con ${p.name}, de «${p.from[0]}»`, `Sale ${p.name}, de ${p.from[0]}`);
    } catch (e) { }
  }
  // Géneros: el favorito en películas y el favorito en series
  for (const type of ['movie', 'tv']) {
    const g = rank(genres).find(x => x.type === type); if (!g) continue;
    const liked = new Set([...genres.values()].map(x => x.id)), without = [16, 10762, 10767, 10763, 10764].filter(id => !liked.has(id)).join(',');
    const gname = GEN_ES[g.name.toLowerCase()] || g.name.toLowerCase();
    try {
      const page = 1 + Math.floor(Math.random() * 3);
      const j = await vcache(`g:${type}${g.id}:${page}:${without}`, () => tmdb(`/discover/${type}`, { with_genres: g.id, without_genres: without, sort_by: 'vote_average.desc', 'vote_count.gte': type === 'movie' ? 1500 : 400, page, include_adult: 'false' }));
      section((j.results || []).map(r => tmdbRec(r, type)), 'g:' + type + g.id, `Lo mejor de ${gname} (${type === 'movie' ? 'películas' : 'series'})`, `Muy valorada en ${gname}, un género que te gusta`);
    } catch (e) { }
  }
  // Libros: el tema que más se repite en tus libros favoritos
  const books = fav.filter(b => b.it.kind === 'libro').slice(0, 4), subj = new Map();
  for (const b of books) {
    let cats = [];
    try {
      if (b.it.ref?.src === 'gb' && !S.gbDown) { const v = await vcache('gb:' + b.it.ref.id, () => gbooks('/volumes/' + enc(b.it.ref.id))); cats = (v.volumeInfo?.categories || []).map(c => c.split('/').map(x => x.trim()).filter(x => x && x.toLowerCase() !== 'general' && x.toLowerCase() !== 'fiction').pop()).filter(Boolean) }
      else if (b.it.ref?.src === 'ol') { const w = await vcache('olw:' + b.it.ref.id, () => fetch(`https://openlibrary.org/works/${enc(b.it.ref.id)}.json`).then(r => r.json())); cats = (w.subjects || []).filter(x => SUBJ[x.toLowerCase()]).slice(0, 3) }
    } catch (e) { }
    for (const c of cats) { const k = c.toLowerCase(); bump(subj, k, { name: c }, b) }
  }
  const top = rank(subj)[0];
  if (top) {
    const es = SUBJ[top.name.toLowerCase()] || top.name;
    let res = [];
    try {
      if (!S.gbDown) {
        const j = await vcache('gs:' + top.name, () => gbooks('/volumes', { q: `subject:"${top.name}"`, langRestrict: 'es', orderBy: 'relevance', maxResults: '30', printType: 'books' }));
        res = (j.items || []).map(v => { const i = v.volumeInfo || {}; return { kind: 'libro', ref: { src: 'gb', id: v.id }, title: i.title || '', creator: (i.authors || []).slice(0, 2).join(', '), year: (i.publishedDate || '').slice(0, 4), poster: gbImg(i.imageLinks), n: i.ratingsCount || 0 } }).filter(r => r.creator).sort((a, c) => c.n - a.n);
      }
    } catch (e) { }
    if (res.length < 4) {
      try {
        const slug = top.name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '_');
        const j = await vcache('ols:' + slug, () => fetch(`https://openlibrary.org/subjects/${slug}.json?limit=30`).then(r => r.json()));
        res = res.concat((j.works || []).map(w => ({ kind: 'libro', ref: { src: 'ol', id: String(w.key || '').split('/').pop() }, title: w.title || '', creator: (w.authors || []).map(a => a.name).slice(0, 2).join(', '), year: w.first_publish_year ? String(w.first_publish_year) : '', poster: olCover(w.cover_id) })));
      } catch (e) { }
    }
    section(res, 's:' + top.name, `Más libros de ${es}`, `De ${es}, como ${top.from[0]}`);
  }
}
/* ---------- mis plataformas ---------- */
const PLATS = [['Netflix', /netflix/], ['Prime Video', /amazon prime|prime video/], ['Disney+', /disney/], ['Max', /^(hbo ?)?max\b|hbo/], ['Movistar Plus+', /movistar/], ['Apple TV+', /apple ?tv/], ['SkyShowtime', /skyshowtime/], ['Filmin', /filmin/], ['Atresplayer', /atres ?player/], ['Mitele', /mitele/], ['RTVE Play', /rtve/], ['Rakuten TV', /rakuten/], ['Pluto TV', /pluto/], ['Crunchyroll', /crunchyroll/]];
const platOf = n => PLATS.find(([, re]) => re.test(norm(n)))?.[0] || null;
const myPlats = () => new Set(S.perfil?.plataformas || []);
const provsOf = it => fichaOf(it)?.plataformas || it.prov || null;
// Dónde lo puedo ver ya: en mis plataformas (suscripción) o gratis
function canWatch(provs) {
  const mine = myPlats(), out = [];
  for (const p of provs || []) { const n = platOf(p.n); if (p.t === 'gratis') out.push(n || p.n); else if (p.t === 'suscripción' && n && mine.has(n)) out.push(n) }
  return [...new Set(out)];
}
// Fecha de una novedad con su hora (en la hora de quien la lee)
const fechaES = d => { try { const x = new Date(d.includes('T') ? d : d + 'T12:00:00'); return x.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) + (d.includes('T') ? ', ' + x.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '') } catch (e) { return d } };
const WP = (() => { try { return JSON.parse(localStorage.getItem('rec.wp') || '{}') } catch (e) { return {} } })();
let wpT = null;
const saveWP = () => { clearTimeout(wpT); wpT = setTimeout(() => { try { const now = Date.now(); for (const k in WP) if (now - WP[k].at > 3 * 864e5) delete WP[k]; localStorage.setItem('rec.wp', JSON.stringify(WP)) } catch (e) { } }, 600) };
async function providers(ref) {
  const k = ref.type + ref.id, c = WP[k]; if (c && Date.now() - c.at < 3 * 864e5 && 'e' in c) return c;
  const j = await tmdb(`/${ref.type}/${ref.id}`, { append_to_response: 'watch/providers,' + (ref.type === 'tv' ? 'content_ratings' : 'release_dates') }), es = j['watch/providers']?.results?.ES || {}, p = [];
  for (const [arr, t] of [[es.flatrate, 'suscripción'], [es.free, 'gratis'], [es.ads, 'gratis']]) for (const x of arr || []) if (!p.some(y => y.n === x.provider_name && y.t === t)) p.push({ n: x.provider_name, t });
  WP[k] = { at: Date.now(), p, e: edadES(j, ref.type) }; saveWP(); return WP[k];
}
// Averigua en segundo plano dónde se ve cada sugerencia
async function markAvail(list) {
  const todo = list.filter(it => tmdbType(it) && (!it.prov || it.edad === undefined) && !(fichaOf(it)?.plataformas && 'edad' in (fichaOf(it) || {}))); if (!todo.length) return;
  let i = 0, dirty = false; S.availBusy = (S.availBusy || 0) + 1;
  const iv = setInterval(() => { if (dirty) { dirty = false; if (S.tab === 'descubrir') render() } }, 700);
  const worker = async () => { while (i < todo.length) { const it = todo[i++]; try { const w = await providers(it.ref); it.prov = w.p; it.edad = w.e } catch (e) { it.prov = it.prov || []; it.edad = '' } dirty = true } };
  try { await Promise.all([1, 2, 3, 4, 5, 6].map(worker)) } finally { clearInterval(iv); S.availBusy--; if (S.tab === 'descubrir') render() }
}
// IDs de TMDB de mis plataformas
async function myProviderIds(type) {
  const mine = myPlats(); if (!mine.size) return [];
  const j = await vcache('wpl:' + type, () => tmdb(`/watch/providers/${type}`, { watch_region: 'ES' }));
  return (j.results || []).filter(p => mine.has(platOf(p.provider_name))).map(p => p.provider_id);
}
async function tonight(skip, add) {
  if (!myPlats().size) return;
  for (const type of ['movie', 'tv']) {
    const ids = await myProviderIds(type); if (!ids.length) continue;
    const gs = S.favGenres?.[type] || [];
    const j = await vcache(`tn:${type}:${ids.join('|')}:${gs.join('|')}`, () => tmdb(`/discover/${type}`, { with_watch_providers: ids.join('|'), watch_region: 'ES', with_watch_monetization_types: 'flatrate', with_genres: gs.join('|'), sort_by: 'vote_average.desc', 'vote_count.gte': type === 'movie' ? 800 : 250, without_genres: '10767,10763,10764', include_adult: 'false', page: 1 + Math.floor(Math.random() * 2) }));
    const got = (j.results || []).map(r => tmdbRec(r, type)).filter(r => r.title && r.poster && !skip(r)).slice(0, 7);
    for (const r of got) add(r, 'noche', 'Para ver esta noche en tus plataformas', gs.length ? 'De los géneros que más te gustan' : 'Muy valorada', false);
  }
}
function openPlats() {
  const mine = myPlats();
  openSheet(`<h2 style="padding-right:40px">Tus plataformas</h2><p class="mut">Marca las que tienes. Descubrir pondrá primero lo que puedes ver ya, y en las fichas verás dónde está. Lo gratis (RTVE Play, Pluto TV…) cuenta siempre.</p>
  <form data-form="plats"><div class="ppl">${PLATS.map(([n]) => `<label class="pp"><input type="checkbox" name="p" value="${esc(n)}" ${mine.has(n) ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div>
  <button class="pri wide" type="submit">Guardar</button></form>`, 'plats', !!S.sheet);
}
async function savePlats(f) {
  const v = new FormData(f).getAll('p').map(String).filter(n => PLATS.some(([x]) => x === n)).slice(0, 20);
  if (await run(() => F.setDoc(D('perfiles', S.uid), { plataformas: v }, { merge: true }), v.length ? 'Plataformas guardadas' : 'Sin plataformas')) { S.perfil.plataformas = v; if (!v.length) S.soloMias = false; closeSheet(); S.discovered = false; render(); if (S.tab === 'descubrir') discover() }
}

/* ---------- sigue tus sagas ---------- */
async function sagaSugg(add, soon) {
  const keys = new Set(); for (const it of [...S.mine, ...S.fam]) { const k = sagaKeyOf(it); if (k) keys.add(k) }
  const seenK = k => S.mine.some(x => fkey(x) === k && x.status === 'terminado') || S.fam.some(x => fkey(x) === k && (x.seenBy || []).includes(S.uid)) || myVote(k) > 0;
  const seen = (k, e) => { if (seenK(k)) return true; if (!e) return false; const a = entryMatch(S.mine, e); if (a && (a.status === 'terminado' || myVote(fkey(a)) > 0)) return true; const b = entryMatch(S.fam, e); return !!(b && (b.seenBy || []).includes(S.uid)) };
  const nexts = [];
  for (const key of keys) {
    if (key.startsWith('c-')) { try { await colParts(+key.slice(2)) } catch (e) { continue } }
    const info = sagaInfo(key); if (!info.entries?.length) continue;
    const order = sagaOrdered(info), done = order.map(e => seen(e.k, e)), n = done.filter(Boolean).length; if (!n) continue;
    const last = done.lastIndexOf(true);
    const next = order.find((e, i) => i > last && !done[i] && released(e)) || order.find((e, i) => !done[i] && released(e));
    if (next) nexts.push({ e: next, info, n, total: order.length });
    for (const e of order.filter(e => !released(e))) soon.push({ r: entryRec(e), why: `Nueva entrega de «${info.name}»` });
  }
  nexts.sort((a, b) => b.n / b.total - a.n / a.total);
  for (const x of nexts.slice(0, 12)) {
    const r = entryRec(x.e); if (S.hidden[fkey(r)]) continue;
    const inList = !!(entryMatch(S.mine, x.e) || entryMatch(S.fam, x.e));
    add(r, 'sagas', 'Sigue tus sagas', `Siguiente de «${x.info.name}» · llevas ${x.n} de ${x.total}${inList ? ' · ya está en tus listas' : ''}`, true);
  }
}
const entryRec = e => ({ kind: e.kind || (e.type === 'tv' ? 'serie' : 'peli'), ref: e.ref || (e.id ? { src: 'tmdb', type: e.type || 'movie', id: e.id } : null), title: e.title, year: String(e.date || '').slice(0, 4), date: e.date || '', creator: e.creator || '', poster: e.poster ? (String(e.poster).startsWith('http') ? e.poster : img(e.poster)) : '' });

/* ---------- En sintonía ---------- */
// El cálculo está en sintonia.js (funciones puras). Aquí solo se preparan los perfiles con lo que la app
// ya tiene cargado: notas del grupo (votos), lista del grupo (quién añadió y quién vio cada título),
// mis listas y envíos, y las listas personales de quien las comparte en el grupo (las únicas que se pueden leer).
const SL = {}; let slBusy = false, slVer = 0, SC = null;
const SL_TTL = 30 * 60e3; // las listas compartidas se leen como mucho una vez cada media hora
const estadoDe = it => it.status === 'terminado' ? 'visto' : it.status === 'empezado' ? 'empezado' : 'pendiente';
const sintMiembros = () => Object.keys(S.mem || {}).filter(id => S.mem[id]?.alias);
async function loadSintListas() {
  if (slBusy || !S.g || !S.uid) return; const g = S.g;
  const ids = sintMiembros().filter(id => id !== S.uid && S.mem[id]?.publico && !(SL[id] && Date.now() - SL[id].t < SL_TTL));
  if (!ids.length) return; slBusy = true;
  try {
    for (const id of ids) {
      if (S.otherId === id && !S.otherLoading && S.other.length) { SL[id] = { t: Date.now(), items: S.other }; continue }
      try { const q = await F.getDocs(F.collection(db, 'usuarios', id, 'items')); SL[id] = { t: Date.now(), items: q.docs.map(d => ({ id: d.id, ...d.data() })) } }
      catch (e) { SL[id] = { t: Date.now(), items: null } }
    }
  } finally { slBusy = false; slVer++; if (S.g === g) { render(); refreshDetail() } }
}
function perfilSint(id) {
  const notas = {}, estados = {}, add = (k, e) => (estados[k] ??= []).push(e);
  for (const [k, n] of Object.entries(id === S.uid ? notasDe(S.uid) : (S.gv[id]?.notas || {}))) if (n > 0) notas[k] = n;
  for (const it of (id === S.uid ? S.mine : SL[id]?.items) || []) add(fkey(it), estadoDe(it));
  for (const it of S.fam) { const k = fkey(it); if (it.addedBy === id) add(k, 'recomendado'); if ((it.seenBy || []).includes(id)) add(k, 'visto') }
  if (id === S.uid) for (const x of S.sent) if (x.kind !== 'saga') add(fkey(x), 'recomendado');
  return { id, notas, estados };
}
// Se recalcula solo si ha cambiado algo de lo que depende (al cambiar de pantalla no se repite nada)
function sintCalc() {
  const deps = [S.g, S.uid, S.gv, S.fam, S.mine, S.sent, S.mem, S.perfil?.notas, slVer];
  if (SC && SC.deps.every((d, i) => d === deps[i])) return SC;
  const yo = perfilSint(S.uid), otros = sintMiembros().filter(id => id !== S.uid).map(perfilSint), by = Object.fromEntries(otros.map(p => [p.id, p]));
  const res = SN.afinidades(yo, otros);
  SC = { deps, yo, res, by, vec: res.map(af => ({ perfil: by[af.id], af })) };
  return SC;
}
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
function sintExpl(r) {
  const tc = r.comunes.length;
  if (r.base === 'notas') return `Coincidís en ${plural(r.notas, 'nota', 'notas')}${tc > r.notas ? ` · ${plural(tc, 'título', 'títulos')} en común` : ''}`;
  if (r.base === 'listas') return `Tenéis ${plural(tc, 'título', 'títulos')} en común · sintonía estimada, aún faltan notas en común`;
  if (r.motivo === 'pocas-notas') return `Faltan datos: ${plural(r.notas, 'nota', 'notas')} en común (hacen falta ${SN.UMBRAL.notasMin})`;
  if (r.motivo === 'pocos-titulos') return `Faltan datos: aún tenéis pocos títulos en común`;
  return 'Faltan datos: aún no tenéis títulos ni notas en común';
}
const avHue = id => [...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const avatar = (id, name, big) => { const f = fotoDe(id); return f ? `<span class="av foto${big ? ' big' : ''}" aria-hidden="true"><img src="${esc(f)}" alt="" width="${big ? 56 : 40}" height="${big ? 56 : 40}"></span>` : `<span class="av${big ? ' big' : ''}" aria-hidden="true" style="--h:${avHue(id)}">${esc((String(name || '?').trim()[0] || '?').toUpperCase())}</span>` };
const pctHTML = r => r.pct != null ? `<b>${r.pct} %</b>${r.estimada ? '<small>estimada</small>' : ''}` : '<small>Faltan datos</small>';
function sintView() {
  loadSintListas();
  const { res } = sintCalc();
  if (!res.length) return '<div class="empty"><h3>Aún solo estás tú</h3><p>Cuando haya más gente en el grupo verás con quién coincides en gustos.</p></div>';
  const any = res.some(r => r.pct != null);
  const rows = res.map(r => { const nm = S.mem[r.id]?.alias || who(r.id), ex = sintExpl(r);
    return `<li><button class="sintp" data-act="sintp" data-v="${esc(r.id)}" aria-label="${esc(nm)}: ${r.pct != null ? r.pct + ' % de sintonía' + (r.estimada ? ' estimada' : '') : 'faltan datos'}. ${esc(ex)}">${avatar(r.id, nm)}<span class="sn"><b>${esc(nm)}</b><small>${esc(ex)}</small>${r.pct != null ? `<span class="sbar${r.estimada ? ' est' : ''}" aria-hidden="true"><i style="width:${r.pct}%"></i></span>` : ''}</span><span class="sp">${pctHTML(r)}</span></button></li>` }).join('');
  const priv = sintMiembros().some(id => id !== S.uid && !S.mem[id]?.publico) ? '<p class="mut small">De quien no comparte su lista personal solo cuentan sus notas y lo que ha añadido o visto en la lista del grupo.</p>' : '';
  return `<section class="sintv" aria-label="Sintonía con cada persona del grupo">
   <p class="mut small">Cuánto coincides en gustos con cada persona del grupo. Cuenta sobre todo el parecido de vuestras notas en los mismos títulos; mientras faltan notas, se estima por los títulos que tenéis en común (los raros cuentan más que los que tiene todo el mundo).</p>
   ${any ? `<ul class="sintl">${rows}</ul>` : '<div class="empty"><h3>Aún no hay datos para calcular la sintonía</h3><p>Guarda en tu lista lo que has visto o leído y puntúa algunos títulos que conozcas. Con unas cuantas notas en común con alguien ya se puede calcular.</p></div>'}
   ${quickRateHTML()}${priv}</section>`;
}
// Puntuar rápido unos cuantos títulos conocidos (opcional): primero lo que ya has visto sin nota, luego lo más puntuado del grupo
function quickRateCands() {
  const mine = notasDe(S.uid), seen = new Set(), out = [];
  const push = (ctx, it) => { const k = fkey(it); if (seen.has(k) || mine[k] > 0 || it.kind === 'saga' || S.qskip?.has(k)) return; seen.add(k); out.push({ ctx, it, k }) };
  for (const it of S.mine) if (it.status === 'terminado') push('mine', it);
  for (const it of S.fam) if ((it.seenBy || []).includes(S.uid)) push('fam', it);
  const cnt = {}; for (const [id, v] of Object.entries(S.gv)) if (id !== S.uid) for (const [k, n] of Object.entries(v.notas || {})) if (n > 0) cnt[k] = (cnt[k] || 0) + 1;
  for (const k of Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])) {
    if (out.length >= 8) break; const f = S.fichas[k]; if (!f?.title || !f.ref) continue;
    const it = { kind: f.kind, title: f.title, ref: f.ref, poster: f.poster || '', year: f.year || '' }; if (fkey(it) === k) push('known', it);
  }
  return out;
}
function quickRateHTML() {
  // Las filas no cambian solas (aunque otros voten a la vez): solo se va la que puntúas o saltas, y entra otra al final
  const mine = notasDe(S.uid), ok = x => !(mine[x.k] > 0) && !S.qskip?.has(x.k);
  if (S.qrG !== S.g) { S.qrG = S.g; S.qrList = [] }
  const c = (S.qrList || []).filter(ok);
  if (c.length < 4) for (const x of quickRateCands()) { if (c.length >= 4) break; if (!c.some(y => y.k === x.k)) c.push(x) }
  S.qrList = c; S.qr = c; if (!c.length) return '';
  return `<div class="qrate"><h3 class="sth">Afina tu sintonía</h3><p class="mut small">Si quieres, puntúa algunos títulos que conozcas: cuantas más notas en común, más fiable.</p>
   <ul>${c.map((x, i) => `<li data-qi="${i}"><button class="qpic" data-act="qopen" aria-label="Ver la ficha de ${esc(x.it.title)}">${posterOf(x.it) ? `<img src="${esc(posterOf(x.it))}" alt="" loading="lazy">` : `<span aria-hidden="true">${{ libro: '📖', serie: '📺' }[x.it.kind] || '🎬'}</span>`}</button><span class="qt"><button class="linkish qtt" data-act="qopen">${esc(x.it.title)}</button><small class="mut">${esc(K[x.it.kind]?.n || '')}${x.ctx === 'known' ? ' · puntuado en el grupo' : x.ctx === 'mine' ? ' · visto, sin nota' : ''}</small></span>${halfStars('qrate', 0)}${x.ctx === 'known' ? `<button class="ghost sm" data-act="qskip">${x.it.kind === 'libro' ? 'No lo he leído' : 'No lo he visto'}</button>` : '<span></span>'}</li>`).join('')}</ul></div>`;
}
// Índice clave → título para el detalle (sin lecturas: listas y fichas ya cargadas)
function keyIndex() {
  const m = new Map();
  for (const l of [S.mine, S.fam, ...Object.values(SL).map(x => x.items || [])]) for (const it of l) { const k = fkey(it); if (!m.has(k)) m.set(k, { ...pick(it), note: '' }) }
  return m;
}
function objOfKey(k) {
  const it = keyIndex().get(k); if (it) return it;
  const f = S.fichas[k]; if (!f?.title) return null;
  const x = { kind: f.kind, title: f.title, creator: f.creator || '', year: f.year || '', note: '', ref: f.ref || null, poster: f.poster || '' };
  return fkey(x) === k ? x : null;
}
const ESTADO_T = { recomendado: 'lo recomendó', visto: 'visto', puntuado: 'puntuado', empezado: 'empezado', pendiente: 'pendiente' };
function openSintPerson(id, keep) {
  const C = sintCalc(), r = C.res.find(x => x.id === id), p = C.by[id]; if (!r || !p) return;
  loadSintListas(); S.sintP = id;
  const nm = S.mem[id]?.alias || who(id), ki = keyIndex(), tt = k => ki.get(k)?.title || S.fichas[k]?.title || '', yo = C.yo, mn = yo.notas, on = p.notas;
  const n2 = k => `<span class="nn"><span>Tú <b>${mn[k]}</b></span><span>${esc(nm)} <b>${on[k]}</b></span></span>`;
  const rowT = (k, extra = '') => `<li><button class="linkish" data-act="sintview" data-v="${esc(k)}">${esc(tt(k))}</button>${extra}</li>`;
  const comN = r.notasComunes.filter(tt);
  const coinc = comN.filter(k => Math.abs(mn[k] - on[k]) <= 1).sort((a, b) => (on[b] + mn[b]) - (on[a] + mn[a])).slice(0, 8);
  const desac = comN.filter(k => Math.abs(mn[k] - on[k]) >= 3).sort((a, b) => Math.abs(mn[b] - on[b]) - Math.abs(mn[a] - on[a])).slice(0, 6);
  const comL = r.comunes.filter(k => tt(k) && !(mn[k] > 0 && on[k] > 0)).slice(0, 12);
  const mio = SN.interes(yo), suyo = SN.interes(p), estOf = k => { const e = p.estados[k] || []; return ['recomendado', 'visto', 'empezado', 'pendiente'].find(x => e.includes(x)) || (on[k] ? 'puntuado' : '') };
  const nuevos = [...suyo.keys()].filter(k => !mio.has(k) && !(mn[k] > 0) && tt(k) && (!on[k] || on[k] >= 6) && (on[k] >= 8 || p.estados[k]))
    .map(k => ({ k, pr: SN.notaProbable(yo, C.vec, k)?.nota || 0, n: on[k] || 0, f: suyo.get(k) }))
    .sort((a, b) => b.pr - a.pr || b.n - a.n || b.f - a.f).slice(0, 10);
  const sec = (h, body, emptyTxt) => `<h3 class="sth">${h}</h3>${body || `<p class="mut small">${emptyTxt}</p>`}`;
  openSheet(`<div class="sinth">${avatar(id, nm, true)}<div><h2>${esc(nm)}</h2><p class="sinpct">${r.pct != null ? `${r.pct} % de sintonía${r.estimada ? ' <span class="mut">(estimada)</span>' : ''}` : 'Aún faltan datos para calcular la sintonía'}</p><p class="mut small">${esc(sintExpl(r))}</p></div></div>
   ${r.pct != null ? `<div class="sbar big${r.estimada ? ' est' : ''}" aria-hidden="true"><i style="width:${r.pct}%"></i></div>` : ''}
   ${sec('Coincidís en la nota', coinc.length ? `<ul class="sintk">${coinc.map(k => rowT(k, n2(k))).join('')}</ul>` : '', comN.length ? 'En los títulos que habéis puntuado los dos aún no coincidís en la nota.' : 'Aún no habéis puntuado los mismos títulos.')}
   ${desac.length ? sec('Donde más discrepáis', `<ul class="sintk">${desac.map(k => rowT(k, n2(k))).join('')}</ul>`) : ''}
   ${sec('En común en vuestras listas', comL.length ? `<ul class="sintk">${comL.map(k => rowT(k)).join('')}</ul>` : '', S.mem[id]?.publico ? 'Aún no tenéis títulos en común en vuestras listas.' : `${esc(nm)} no comparte su lista personal: solo cuenta lo que ha puntuado, añadido o visto en el grupo.`)}
   ${sec(`De ${esc(nm)} y aún no lo tienes`, nuevos.length ? `<ul class="sintk">${nuevos.map(x => `<li class="nw"><span class="kt"><button class="linkish" data-act="sintview" data-v="${esc(x.k)}">${esc(tt(x.k))}</button><span class="mut small">${[x.n ? `su nota: ${x.n}/10` : ESTADO_T[estOf(x.k)] || '', x.pr ? `nota probable para ti: ${x.pr}/10` : ''].filter(Boolean).join(' · ')}</span></span><button class="sm" data-act="sintadd" data-v="${esc(x.k)}" aria-label="Añadir ${esc(tt(x.k))} a Mi lista">＋ Mi lista</button></li>`).join('')}</ul>` : '', 'No hay nada suyo bien puntuado o guardado que no tengas ya.')}
   <p class="mut small">La sintonía se calcula con las notas de cada uno centradas en su propia media (quien puntúa siempre alto y quien puntúa bajo pueden coincidir), los títulos en común (los raros cuentan más) y lo que ha recomendado, visto o tiene pendiente cada uno. Solo con datos del grupo.</p>`, 'sintp', keep);
}
// «Nota probable para ti» en la ficha de lo que aún no has puntuado
function probHTML(it) {
  if (!S.g || !S.uid || it.kind === 'saga') return '';
  const k = fkey(it); if (notasDe(S.uid)[k] > 0) return '';
  loadSintListas();
  const C = sintCalc(), p = SN.notaProbable(C.yo, C.vec, k);
  if (p) return `<div class="probn" role="note"><span class="pk">Nota probable para ti</span><b>${esc(starsTxt(p.nota))} <span>${p.nota}/10</span></b><small class="mut">Según ${p.personas.length === 1 ? 'una persona' : p.personas.length + ' personas'} en sintonía contigo (${esc(p.personas.map(id => S.mem[id]?.alias || who(id)).join(', '))})</small></div>`;
  const w = SN.interesaAfines(C.vec, k);
  return w.length ? `<div class="probn soft" role="note"><span class="pk">A gente en sintonía contigo le interesa</span><small class="mut">${esc(w.map(id => S.mem[id]?.alias || who(id)).join(', '))}</small></div>` : '';
}
/* ---------- para ver juntos ---------- */
function openTogether() {
  const ppl = Object.entries(S.mem).filter(([, m]) => m?.alias).sort((a, b) => (b[0] === S.uid) - (a[0] === S.uid) || a[1].alias.localeCompare(b[1].alias));
  openSheet(`<h2 style="padding-right:40px">🍿 Para ver juntos</h2><p class="mut">Elige quién va a verla. Busco lo que encaja con los gustos de todos y que nadie haya visto, según las notas de cada uno en «${esc(gName(S.g))}».</p>
  <form data-form="together"><div class="ppl" role="group" aria-label="Quién">${ppl.map(([id, m]) => `<label class="pp"><input type="checkbox" name="who" value="${esc(id)}" ${id === S.uid ? 'checked' : ''}><span>${esc(id === S.uid ? 'Yo' : m.alias)}</span></label>`).join('')}</div>
  <div class="seg" role="radiogroup" aria-label="Qué"><label><input type="radio" name="tipo" value="movie" checked><span>Película</span></label><label><input type="radio" name="tipo" value="tv"><span>Serie</span></label></div>
  <label class="toggle sml"><input type="checkbox" name="kids"> Apta para niños</label>
  ${myPlats().size ? '<label class="toggle sml"><input type="checkbox" name="mias" checked> Solo en mis plataformas</label>' : ''}
  <p class="err" id="tgerr"></p><button class="pri wide" type="submit">Buscar</button></form>`, 'together');
}
const notasDe = u => { if (u !== S.uid) return S.gv[u]?.notas || {}; const m = { ...(S.perfil?.notas || {}) }; for (const it of S.mine) { const n = myNota(it); if (n) m[fkey(it)] = n } return m };
async function fillCreator(r, f) {
  try {
    const id = r.ref.id, name = r.ref.type === 'tv'
      ? ((await vcache('d:tv' + id, () => tmdb(`/tv/${id}`, { append_to_response: 'credits' }))).created_by || []).map(c => c.name).slice(0, 2).join(', ')
      : ((await vcache('cr:' + id, () => tmdb(`/movie/${id}/credits`))).crew || []).filter(c => c.job === 'Director').map(c => c.name).slice(0, 2).join(', ');
    const el = f.elements.creator;
    if (name && el && f.isConnected && S.form?.ref?.id === id && !el.value.trim()) { el.value = name; r.creator = name }
  } catch (e) { }
}
const KIDS = { movie: [10751, 16], tv: [10762, 10751, 16] }, NOKIDS = [27, 53, 80, 10752, 9648];
async function together(f) {
  const d = new FormData(f), sel = d.getAll('who').map(String), err = $('#tgerr');
  if (sel.length < 2) { err.textContent = 'Elige al menos dos personas.'; return }
  const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Buscando…'; err.textContent = '';
  try { await juntosMostrar({ sel, tipo: d.get('tipo') === 'tv' ? 'tv' : 'movie', kids: !!d.get('kids'), mias: !!d.get('mias') }, err, 'Para ver juntos') }
  finally { btn.disabled = false; btn.textContent = 'Buscar' }
}
const nmJ = u => u === S.uid ? (S.perfil?.alias || 'Yo') : (S.mem[u]?.alias || who(u));
const KIDS_EDAD = new Set(['TP', '7']);
// Busca qué ver juntos (móvil y tele). Candidatos: recomendaciones de TMDB a partir de lo que os gustó a cada uno,
// y lo que el grupo ya tiene (lista común, lo pendiente de cada presente, lo que han puntuado los que no están).
// Fuera lo que ya haya visto alguno de los presentes. Orden: la nota probable media de los presentes (sintonía)
// cuando la hay; si no, cuánto encaja con los gustos de cada uno.
async function juntosBuscar({ sel, tipo, kids, mias }) {
  const types = tipo === 'any' ? ['movie', 'tv'] : [tipo];
  await loadSintListas();
  const notas = Object.fromEntries(sel.map(u => [u, notasDe(u)])), seenK = new Set();
  for (const u of sel) for (const [k, n] of Object.entries(notas[u])) if (n > 0) seenK.add(k);
  for (const it of S.fam) if ((it.seenBy || []).some(u => sel.includes(u))) seenK.add(fkey(it));
  if (sel.includes(S.uid)) for (const it of S.mine) if (it.status === 'terminado') seenK.add(fkey(it));
  for (const u of sel) for (const it of SL[u]?.items || []) if (it.status === 'terminado') seenK.add(fkey(it));
  const cand = new Map(), mute = new Set();
  const get = (k, rec, pop) => { let e = cand.get(k); if (!e) { e = { rec, who: new Map(), pop: pop || 0, src: [] }; cand.set(k, e) } return e };
  // 1. Recomendaciones de TMDB por lo que le encantó a cada presente
  for (const type of types) {
    const pre = `tmdb-${type}-`;
    for (const u of sel) {
      const liked = Object.entries(notas[u]).filter(([k, n]) => k.startsWith(pre) && n >= 8).sort((a, b) => b[1] - a[1]).slice(0, types.length > 1 ? 5 : 8);
      if (!liked.length) { mute.add(u); continue }
      const lists = await Promise.all(liked.map(([k, n]) => vcache('rc:' + k, () => tmdb(`/${type}/${k.slice(pre.length)}/recommendations`)).then(j => ({ n, j })).catch(() => null)));
      for (const x of lists.filter(Boolean)) for (const r of x.j.results || []) {
        const rec = { ...tmdbRec(r, type), g: r.genre_ids || [] }, k = fkey(rec);
        if (seenK.has(k) || S.hidden[k] || !rec.poster || r.adult) continue;
        const e = get(k, rec, r.vote_average); e.rec.g ??= rec.g; e.who.set(u, Math.max(e.who.get(u) || 0, x.n - 7));
      }
    }
  }
  for (const u of sel) if (Object.values(notas[u]).some(n => n >= 8)) mute.delete(u);
  // 2. Lo que el grupo ya tiene
  const addIt = (it, src) => {
    if (!it || it.kind === 'libro' || it.kind === 'saga') return; const t = tmdbType(it); if (!t || !types.includes(t)) return;
    const k = fkey(it); if (seenK.has(k) || S.hidden[k]) return; const poster = posterOf(it); if (!poster) return;
    const f = fichaOf(it) || {}, e = get(k, { kind: t === 'tv' ? 'serie' : 'peli', ref: it.ref, title: it.title, year: it.year || f.year || '', creator: '', poster, prov: f.plataformas || it.prov || null, edad: f.edad ?? it.edad ?? null, g: null }, +f.tmdb || 0);
    if (!e.src.includes(src)) e.src.push(src);
  };
  for (const it of S.fam) addIt(it, 'grupo');
  for (const u of sel) for (const it of (u === S.uid ? S.mine : SL[u]?.items) || []) if (it.status !== 'terminado') addIt(it, 'pend:' + u);
  for (const [id, v] of Object.entries(S.gv)) if (!sel.includes(id)) for (const [k, n] of Object.entries(v.notas || {})) if (n >= 7) addIt(objOfKey(k), 'nota:' + id);
  // 3. Nota probable de cada presente (según quién está en sintonía con él o ella)
  const perf = Object.fromEntries(sintMiembros().map(id => [id, perfilSint(id)])), vec = {};
  for (const u of sel) if (perf[u]) vec[u] = SN.afinidades(perf[u], Object.values(perf).filter(p => p.id !== u)).map(af => ({ perfil: perf[af.id], af }));
  for (const [k, e] of cand) { const ps = sel.map(u => vec[u] && SN.notaProbable(perf[u], vec[u], k)).filter(Boolean); e.pred = ps.length ? ps.reduce((s, p) => s + p.nota, 0) / ps.length : null; e.npred = ps.length }
  const kidOk = e => !kids || (e.rec.g ? e.rec.g.some(x => KIDS[e.rec.ref.type].includes(x)) && !e.rec.g.some(x => NOKIDS.includes(x)) : KIDS_EDAD.has(e.rec.edad));
  const need = Math.min(2, sel.length);
  let list = [...cand.values()].filter(e => kidOk(e) && (e.pred == null || e.pred >= 5) && (e.who.size >= need || e.src.length || e.pred != null))
    .map(e => ({ ...e, w: (e.pred == null ? 1 : e.pred >= 7 ? 2 : 1) * 1000 + (e.pred || 0) * 20 + e.npred * 5 + e.who.size * 10 + [...e.who.values()].reduce((a, b) => a + b, 0) + (e.src.length ? 8 : 0) + e.pop / 10 }))
    .sort((a, b) => b.w - a.w);
  // Si hay poco, lo más valorado de los géneros que comparten
  if (list.length < 8) for (const type of types) {
    const gc = new Map(); for (const e of cand.values()) if (e.rec.ref.type === type) for (const g of e.rec.g || []) { const s = gc.get(g) || new Set(); for (const u of e.who.keys()) s.add(u); gc.set(g, s) }
    const common = [...gc.entries()].filter(([, s]) => s.size >= Math.max(need, sel.length - mute.size)).sort((a, b) => b[1].size - a[1].size).map(([g]) => g).filter(g => !kids || !NOKIDS.includes(g)).slice(0, 2);
    if (!common.length && !kids) continue;
    try {
      const j = await vcache(`tg:${type}:${common.join(',')}:${kids}`, () => tmdb(`/discover/${type}`, { with_genres: [...common, ...(kids ? [type === 'tv' ? 10762 : 10751] : [])].join(','), without_genres: kids ? NOKIDS.join(',') : '10767,10763,10764', sort_by: 'vote_average.desc', 'vote_count.gte': type === 'movie' ? 1000 : 300, include_adult: 'false' }));
      for (const r of j.results || []) { const rec = { ...tmdbRec(r, type), g: r.genre_ids || [] }, k = fkey(rec); if (seenK.has(k) || S.hidden[k] || !rec.poster || list.some(x => fkey(x.rec) === k)) continue; list.push({ rec, who: new Map(), src: [], pred: null, npred: 0, w: 0, gen: true }) }
    } catch (e) { }
  }
  list = list.slice(0, 36);
  if (mias) { await Promise.all(list.map(async e => { if (e.rec.prov?.length) return; try { const w = await providers(e.rec.ref); e.rec.prov = w.p; e.rec.edad ??= w.e } catch (x) { e.rec.prov = [] } })); list = list.filter(e => canWatch(e.rec.prov).length) }
  return { list: list.slice(0, IS_TV ? 18 : 12), mute: [...mute] };
}
function juntosWhy(e, sel) {
  if (e.pred != null) {
    const fans = e.src.filter(s => s.startsWith('nota:')).map(s => s.slice(5)).filter(id => (S.gv[id]?.notas?.[fkey(e.rec)] || 0) >= 8).map(nmJ);
    return `Nota probable para ${sel.length > 1 ? 'vosotros' : 'ti'}: ${Math.round(e.pred)}/10${fans.length ? ` · a ${listY(fans)} le encantó` : ''}`;
  }
  const pend = e.src.filter(s => s.startsWith('pend:')).map(s => nmJ(s.slice(5)));
  if (pend.length) return `${listY(pend)} la ${pend.length > 1 ? 'tienen' : 'tiene'} pendiente`;
  if (e.src.includes('grupo')) return 'Está en la lista del grupo';
  if (e.gen) return 'Muy valorada en un género que os gusta';
  return sel.length > 1 ? 'Encaja con ' + listY([...e.who.keys()].map(nmJ)) : 'Parecida a lo que te gustó';
}
async function juntosMostrar(opts, err, titulo) {
  try {
    const { list, mute } = await juntosBuscar(opts);
    if (!list.length) { err.textContent = 'No he encontrado nada que encaje. Prueba con menos personas o quitando filtros.'; return false }
    const secT = `${titulo}: ${listY(opts.sel.map(nmJ))}`;
    const items = list.map(e => ({ kind: e.rec.ref.type === 'tv' ? 'serie' : 'peli', ref: e.rec.ref, title: e.rec.title, year: e.rec.year, creator: '', poster: e.rec.poster, prov: e.rec.prov, edad: e.rec.edad, by: '', note: '', sec: 'juntos', secT, why: juntosWhy(e, opts.sel), showWhy: true, key: fkey(e.rec) }));
    S.sugg = [...items, ...S.sugg.filter(x => x.sec !== 'juntos')];
    // Al cerrar la ventana el navegador vuelve atrás en el historial: se cambia de pestaña cuando ha terminado
    const go = () => { if (S.tab !== 'descubrir') location.hash = 'descubrir'; render(); markAvail(items); window.scrollTo(0, 0); if (IS_TV) setTimeout(() => document.querySelector('#view .dsec .card')?.focus(), 450) };
    if (S.hist) { addEventListener('popstate', () => setTimeout(go, 0), { once: true }); closeSheet() } else { closeSheet(); go() }
    if (mute.length) toast(`${listY(mute.map(nmJ))} aún no ${mute.length > 1 ? 'han' : 'ha'} puntuado nada así: he tenido menos en cuenta sus gustos`);
    return true;
  } catch (e) { console.warn(e); err.textContent = 'No se pudo buscar. Prueba otra vez.'; return false }
}

/* ---------- tele: ¿Qué vemos esta noche? ---------- */
function tnNav() {
  if (!IS_TV) return; const tw = $('.tabs .tw'); if (!tw) return;
  let b = tw.querySelector('.tvtnav');
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'tvtnav'; b.dataset.act = 'tonight'; b.textContent = '🍿 Esta noche'; b.setAttribute('aria-label', '¿Qué vemos esta noche?'); tw.querySelector('a[href="#descubrir"]')?.after(b) }
  b.hidden = !(S.uid && S.g && Object.keys(S.mem || {}).length > 1);
}
const tnKey = () => 'rec.tn.' + S.g;
function tnState() {
  if (S.tn?.g === S.g) return S.tn;
  let st = {}; try { st = JSON.parse(localStorage.getItem(tnKey()) || '{}') } catch (e) { }
  const ok = id => S.mem[id]?.alias;
  S.tn = { g: S.g, sel: (st.sel || []).filter(ok), tipo: ['any', 'movie', 'tv'].includes(st.tipo) ? st.tipo : 'any', kids: !!st.kids, mias: st.mias !== false && myPlats().size > 0 };
  if (!S.tn.sel.length) S.tn.sel = [S.uid];
  return S.tn;
}
const tnSave = () => { try { const { sel, tipo, kids, mias } = S.tn; localStorage.setItem(tnKey(), JSON.stringify({ sel, tipo, kids, mias })) } catch (e) { } };
function openTonight(focus) {
  const st = tnState(), ppl = Object.entries(S.mem).filter(([, m]) => m?.alias).sort((a, b) => (b[0] === S.uid) - (a[0] === S.uid) || a[1].alias.localeCompare(b[1].alias));
  openSheet(`<h2 style="padding-right:40px">🍿 ¿Qué vemos esta noche?</h2>
   <p class="mut tnsub">¿Quién está en el sofá? Busco lo que no ha visto ninguno y os puede gustar a todos.</p>
   <div class="tnp" role="group" aria-label="Quién está">${ppl.map(([id, m]) => `<button class="tnb" data-act="tnwho" data-v="${esc(id)}" aria-pressed="${st.sel.includes(id)}">${avatar(id, m.alias)}<span>${esc(id === S.uid ? 'Yo' : m.alias)}</span></button>`).join('')}</div>
   <div class="seg" role="group" aria-label="Qué">${[['any', 'Lo que sea'], ['movie', 'Película'], ['tv', 'Serie']].map(([v, t]) => `<button data-act="tntipo" data-v="${v}" aria-pressed="${st.tipo === v}">${t}</button>`).join('')}</div>
   <div class="tnopts"><button class="tnt" data-act="tnkids" data-v="k" aria-pressed="${st.kids}">👶 Apta para niños</button>${myPlats().size ? `<button class="tnt" data-act="tnmias" data-v="m" aria-pressed="${st.mias}">▶ Solo en mis plataformas</button>` : ''}</div>
   <p class="err" id="tgerr"></p><button class="pri wide" data-act="tngo" id="tngo">Buscar</button>`, 'tonight', !!focus);
  if (focus) $(`#sheet [data-act="${focus[0]}"][data-v="${CSS.escape(focus[1])}"]`)?.focus({ preventScroll: true });
  else setTimeout(() => { $('#sheet .tnb')?.focus({ preventScroll: true }); const sh = $('#sheet .sh'); if (sh) sh.scrollTop = 0 }, 80);
}
async function tonightGo(b) {
  const st = tnState(), err = $('#tgerr'); if (!st.sel.length) { err.textContent = 'Elige al menos a una persona.'; return }
  tnSave(); b.disabled = true; b.textContent = 'Buscando…'; err.textContent = '';
  try { await juntosMostrar({ sel: st.sel, tipo: st.tipo, kids: st.kids, mias: st.mias }, err, 'Esta noche') }
  finally { if (b.isConnected) { b.disabled = false; b.textContent = 'Buscar' } }
}

/* ---------- bienvenida para quien tiene la lista vacía ---------- */
const onbKey = () => 'rec.onb.' + S.uid;
function maybeOnboard() {
  // ?bienvenida en el enlace la abre siempre (para probarla)
  // (una sola vez por persona en cada dispositivo: si el enlace se queda guardado en un acceso directo o en el historial, no vuelve a salir)
  if (S.uid && S.wantOnb) { let ya = false; try { ya = !!localStorage.getItem('rec.onbl.' + S.uid) } catch (e) { } if (ya) S.wantOnb = false }
  if (S.uid && !S.onbShown && S.wantOnb) { if ($('#app').hidden || S.sheet) { setTimeout(maybeOnboard, 1500); return } S.onbShown = true; S.wantOnb = false; try { localStorage.setItem('rec.onbl.' + S.uid, '1') } catch (e) { } openOnboard(false); return }
  if (!S.uid || S.onbShown || S.mine.length) return;
  // Se ofrece hasta 3 veces (una por visita) mientras la lista siga vacía
  try { const v = localStorage.getItem(onbKey()); if (v === 'done' || +v >= 3) return } catch (e) { }
  if ($('#app').hidden || S.sheet) { setTimeout(maybeOnboard, 1500); return }
  S.onbShown = true; openOnboard(true);
}
async function openOnboard(auto) {
  S.onb = { auto: !!auto, step: 1, tab: 'movie', items: null, liked: new Map(), want: new Set() }; renderOnb();
  const out = { movie: [], tv: [], libro: [] }, seen = new Set();
  const push = (t, r, grp) => { const k = fkey(r); if (!r.title || !r.poster || seen.has(k)) return; seen.add(k); out[t].push({ ...r, k, grp }) };
  for (const it of S.fam) push(it.kind === 'libro' ? 'libro' : it.kind === 'serie' ? 'tv' : 'movie', { kind: it.kind, ref: it.ref || null, title: it.title, year: it.year || '', creator: it.creator || '', poster: posterOf(it) }, true);
  const get = (path, p = {}) => tmdb(path, p).then(j => j.results || []).catch(() => []);
  const [tm1, tm2, pm, tt1, tt2, tr] = await Promise.all([get('/trending/movie/week'), get('/trending/movie/week', { page: 2 }), get('/movie/popular', { region: 'ES' }), get('/trending/tv/week'), get('/trending/tv/week', { page: 2 }), get('/tv/top_rated')]);
  for (const r of [...tm1, ...pm, ...tm2]) push('movie', tmdbRec(r, 'movie'));
  for (const r of [...tt1, ...tt2, ...tr]) push('tv', tmdbRec(r, 'tv'));
  if (!S.onb) return; S.onb.items = out; if (!out.movie.length && out.tv.length) S.onb.tab = 'tv'; renderOnb();
}
function renderOnb() {
  const O = S.onb; if (!O) return; const st1 = O.step === 1;
  const tabs = [['movie', 'Pelis'], ['tv', 'Series'], ...(O.items?.libro?.length ? [['libro', 'Libros']] : [])];
  const list = (O.items?.[O.tab] || []).filter(r => st1 || !O.liked.has(r.k));
  const badge = r => st1 ? (O.liked.get(r.k) === 10 ? '❤️' : O.liked.get(r.k) ? '👍' : '') : (O.want.has(r.k) ? '🔖' : '');
  const n = st1 ? O.liked.size : O.want.size;
  openSheet(`<h2 style="padding-right:40px">${st1 ? '¿Qué has visto y te gustó?' : '¿Y qué te apetece ver?'}</h2>
  <p class="mut">${st1 ? 'Toca las que te gustaron: <b>un toque 👍</b>, <b>dos toques ❤️ me encantó</b>. Con unas pocas ya puedo sugerirte cosas.' : 'Toca las que quieras ver. Se guardan en tu lista como pendientes.'}</p>
  <div class="seg" role="group" aria-label="Tipo">${tabs.map(([v, t]) => `<button data-act="onbtab" data-v="${v}" aria-pressed="${O.tab === v}">${t}</button>`).join('')}</div>
  ${O.items ? `<div class="onbg">${list.map(r => `<button class="onbc${badge(r) ? ' on' : ''}" data-act="onbpick" data-k="${esc(r.k)}" aria-label="${esc(r.title)}"><img src="${esc(r.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer"><i class="ob">${badge(r)}</i>${r.grp ? '<em class="og">En tu grupo</em>' : ''}<span>${esc(r.title)}</span></button>`).join('') || '<p class="mut">Nada por aquí.</p>'}</div>` : '<p class="mut">Cargando portadas…</p>'}
  <div class="onbf"><button class="pri wide" data-act="${st1 ? 'onbnext' : 'onbdone'}" ${st1 && n < 3 ? 'disabled' : ''}>${st1 ? onbNextTxt(n) : (n ? `Terminar (${n})` : 'Terminar')}</button>
  <button class="ghost sm" data-act="${st1 ? 'onbskip' : 'onbback'}">${st1 ? 'Ahora no' : '‹ Atrás'}</button></div>`, 'onb', true);
}
const onbNextTxt = n => n >= 3 ? `Siguiente (${n})` : n ? `Marca ${3 - n} más para seguir` : 'Marca al menos 3 para seguir';
function onbPick(b) {
  const O = S.onb, k = b.dataset.k; if (!O) return;
  if (O.step === 1) { const v = O.liked.get(k); if (!v) O.liked.set(k, 8); else if (v === 8) O.liked.set(k, 10); else O.liked.delete(k) }
  else { if (O.want.has(k)) O.want.delete(k); else O.want.add(k) }
  const bd = O.step === 1 ? (O.liked.get(k) === 10 ? '❤️' : O.liked.get(k) ? '👍' : '') : (O.want.has(k) ? '🔖' : '');
  b.querySelector('.ob').textContent = bd; b.classList.toggle('on', !!bd);
  const n = O.step === 1 ? O.liked.size : O.want.size, nb = $('.onbf .pri');
  if (nb) { nb.textContent = O.step === 1 ? onbNextTxt(n) : (n ? `Terminar (${n})` : 'Terminar'); nb.disabled = O.step === 1 && n < 3 }
}
async function onbFinish() {
  const O = S.onb; if (!O) return; const all = Object.values(O.items || {}).flat(), byK = new Map(all.map(r => [r.k, r]));
  const btn = $('.onbf .pri'); if (btn) { btn.disabled = true; btn.textContent = 'Guardando…' }
  let n = 0; const now = Date.now();
  for (const [k, v] of O.liked) { const r = byK.get(k); if (!r) continue; const it = { ...pick(r), note: '', by: '', status: 'terminado', rating: Math.round(v / 2), nota: v, created: now - n }; if (await addNew(P.mine(), it) === true) { n++; vote(r, v) } }
  for (const k of O.want) { const r = byK.get(k); if (!r) continue; if (await addNew(P.mine(), { ...pick(r), note: '', by: '', status: 'pendiente', rating: 0, created: now - n }) === true) n++ }
  try { localStorage.setItem(onbKey(), 'done') } catch (e) { }
  S.onb = null; closeSheet();
  if (n) { toast(`Listo: ${n} ${n === 1 ? 'título' : 'títulos'} en tu lista`); S.discovered = false; S.sugg = []; setTimeout(() => { location.hash = O.liked.size ? 'descubrir' : 'mi-lista' }, 350) }
  setTimeout(() => { if (!S.sheet && !isStandalone()) openInstall() }, 1800);
}

/* ---------- comentarios en la lista del grupo ---------- */
const comsOf = id => (S.coms || []).filter(c => c.item === id);
const comSeenKey = id => 'rec.cs.' + S.g + '.' + id;
const comsNew = id => { let seen = 0; try { seen = +localStorage.getItem(comSeenKey(id)) || 0 } catch (e) { } return comsOf(id).filter(c => c.uid !== S.uid && (c.creado || 0) > seen).length };
const comsMarkSeen = id => { const l = comsOf(id); if (!l.length) return; try { localStorage.setItem(comSeenKey(id), String(Math.max(...l.map(c => c.creado || 0)))) } catch (e) { } };
// Reacciones: un documento por persona y comentario (reacciones/{comentario}_{uid}) con sus emojis.
// Se guardan con un código (las reglas de la base de datos solo aceptan estos).
const REAC = { up: '👍', love: '❤️', haha: '😂', wow: '😮', sad: '😢', pray: '🙏',
  heyes: '😍', fire: '🔥', clap: '👏', party: '🎉', rofl: '🤣', star: '🤩', cool: '😎', wink: '😉', think: '🤔', mind: '🤯',
  scream: '😱', cry: '😭', angry: '😡', roll: '🙄', grim: '😬', sleep: '😴', sick: '🤢', skull: '💀', pop: '🍿', cent: '💯',
  eyes: '👀', raise: '🙌', ok: '👌', down: '👎', broken: '💔', tear: '🥲' };
const REAC_QUICK = ['up', 'love', 'haha', 'wow', 'sad', 'pray'];
const reacOf = cid => { const out = {}; for (const r of S.reac || []) if (r.c === cid) for (const e of r.e || []) if (REAC[e]) (out[e] = out[e] || []).push(r.uid); return out };
const ICO_REAC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M20.5 11.5A8.5 8.5 0 1 1 12.5 3"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.6"/><path d="M19 2v6M16 5h6"/></svg>';
function comHTML(c, isReply) {
  const r = reacOf(c.id), mine = e => (r[e] || []).includes(S.uid), open = S.comPick === c.id;
  const chips = Object.keys(REAC).filter(e => r[e]?.length).map(e => `<button class="rch${mine(e) ? ' on' : ''}" data-act="comreac" data-id="${esc(c.id)}" data-v="${e}" aria-pressed="${mine(e)}" title="${esc(r[e].map(u => u === S.uid ? 'Tú' : who(u)).join(', '))}">${REAC[e]} <span>${r[e].length}</span></button>`).join('');
  const pe = e => `<button class="rpe${mine(e) ? ' on' : ''}" data-act="comreac" data-id="${esc(c.id)}" data-v="${e}" aria-pressed="${mine(e)}" aria-label="Reaccionar con ${REAC[e]}">${REAC[e]}</button>`;
  const pop = open ? `<div class="rpop" role="group" aria-label="Elige una reacción">${REAC_QUICK.map(pe).join('')}<button class="rpe rmore" data-act="commore" data-id="${esc(c.id)}" aria-expanded="${!!S.comMore}" aria-label="Más emojis">${S.comMore ? '−' : '+'}</button>${S.comMore ? `<div class="rall">${Object.keys(REAC).filter(e => !REAC_QUICK.includes(e)).map(pe).join('')}</div>` : ''}</div>` : '';
  const canDel = c.uid === S.uid || S.groups[S.g]?.doc?.admin === S.uid;
  return `<div class="com${c.uid === S.uid ? ' mio' : ''}${isReply ? ' resp' : ''}${open ? ' rabierto' : ''}">${pop}<div class="ch"><b>${esc(comName(c))}</b><em>${esc(ago(c.creado))}${c.editado ? ' · editado' : ''}</em><span class="chr"><button class="radd" data-act="compick" data-id="${esc(c.id)}" aria-expanded="${open}" aria-label="Reaccionar" title="Reaccionar">${ICO_REAC}</button><button class="cdel" data-act="comreply" data-id="${esc(c.resp && !isReply ? c.id : (c.resp || c.id))}" data-v="${esc(c.uid === S.uid ? 'ti' : c.alias || who(c.uid))}">Responder</button>${canDel ? `<button class="cdel" data-act="comdel" data-id="${esc(c.id)}" aria-label="Borrar comentario">Borrar</button>` : ''}</span></div><p>${esc(c.texto)}</p>${chips ? `<div class="cacts">${chips}</div>` : ''}</div>`;
}
function comsListHTML(it) {
  const l = comsOf(it.id);
  if (!l.length) return '<p class="mut small">Todavía no hay comentarios. ¿Qué os ha parecido?</p>';
  const ids = new Set(l.map(c => c.id)), roots = l.filter(c => !c.resp || !ids.has(c.resp));
  return roots.map(c => comHTML(c, false) + l.filter(x => x.resp === c.id).map(x => comHTML(x, true)).join('')).join('');
}
const replyBar = () => S.comReply ? `<span>↪ Respondiendo a <b>${esc(S.comReply.alias)}</b></span><button type="button" class="cdel" data-act="comreplyx" aria-label="Dejar de responder">✕</button>` : '';
function commentsHTML(it) {
  if (!S.g || !it?.id || S.comsOff) return '';
  setTimeout(() => comsMarkSeen(it.id), 0);
  const n = comsOf(it.id).length;
  return `<section class="coms" aria-label="Comentarios del grupo"><h4>💬 Comentarios del grupo <span id="comn">${n ? '(' + n + ')' : ''}</span></h4><div id="coml">${comsListHTML(it)}</div>
  <form class="comf" data-form="comment"><div class="crbar" id="crbar"${S.comReply ? '' : ' hidden'}>${replyBar()}</div><label class="sr" for="comt">Escribe un comentario</label><textarea id="comt" name="t" rows="2" maxlength="1000" placeholder="Escribe tu opinión para el grupo…">${esc(S.comDraft?.[it.id] || '')}</textarea><button class="pri sm" type="submit">Enviar</button></form></section>`;
}
// Cuando llega un comentario solo se repinta la lista, para no perder lo que estás escribiendo
function refreshComments() {
  const it = S.cur?.it, l = $('#coml'); if (!l || S.cur?.ctx !== 'fam' || !it) return;
  l.innerHTML = comsListHTML(it); const n = comsOf(it.id).length; $('#comn').textContent = n ? '(' + n + ')' : ''; comsMarkSeen(it.id);
}
document.addEventListener('click', e => { if (S.comPick && !e.target.closest?.('.rpop,.radd')) { S.comPick = null; S.comMore = false; refreshComments() } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.comPick) { const id = S.comPick; S.comPick = null; S.comMore = false; refreshComments(); $(`#coml [data-act=compick][data-id="${CSS.escape(id)}"]`)?.focus(); e.stopPropagation() } }, true);
document.addEventListener('input', e => { if (e.target?.id === 'comt' && S.cur?.it) { S.comDraft = S.comDraft || {}; S.comDraft[S.cur.it.id] = e.target.value } });
async function sendComment(f) {
  const it = S.cur?.it, t = String(new FormData(f).get('t') || '').trim(); if (!it || !t || !S.g) return;
  const btn = f.querySelector('[type=submit]'); btn.disabled = true;
  const resp = S.comReply && comsOf(it.id).some(c => c.id === S.comReply.id) ? S.comReply.id : null;
  const ok = await run(() => put(['grupos', S.g, 'comentarios'], nid(), { uid: S.uid, alias: String(S.perfil?.alias || 'Alguien').slice(0, 40), item: it.id, texto: t.slice(0, 1000), creado: Date.now(), ...(resp ? { resp } : {}) }), resp ? 'Respuesta enviada' : 'Comentario enviado');
  btn.disabled = false; if (ok) { f.reset(); if (S.comDraft) delete S.comDraft[it.id]; setReply(null) }
}
function setReply(r) {
  S.comReply = r; const b = $('#crbar'); if (b) { b.innerHTML = replyBar(); b.hidden = !r }
  if (r) { const t = $('#comt'); t?.focus(); t?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }
}
async function toggleReac(cid, e) {
  const id = cid + '_' + S.uid, cur = (S.reac || []).find(r => r.id === id)?.e || [];
  const next = cur.includes(e) ? cur.filter(x => x !== e) : [...cur, e].slice(0, 6);
  S.comPick = null; S.comMore = false;
  await run(() => next.length ? put(['grupos', S.g, 'reacciones'], id, { c: cid, uid: S.uid, e: next }) : del(['grupos', S.g, 'reacciones'], id));
}

/* ---------- cinta de novedades ---------- */
const FEEDBACK = 'https://recomendados.userjot.com';
const newsSeen = () => { try { return +localStorage.getItem('rec.news') || 0 } catch (e) { return 0 } };
let newsI = 0, newsT = null;
// ── Año nuevo: felicitación en la cabecera del 1 al 6 de enero, con una película que transcurre en Nochevieja ──
const FIESTA = { desde: [0, 1], hasta: [0, 6] }; // mes (0 = enero), día; además sale el 31 de diciembre
const NOCHEVIEJA = [
  { t: 'Cuando Harry encontró a Sally', q: 'When Harry Met Sally', y: 1989, w: 'su final, en Nochevieja' },
  { t: 'El apartamento', q: 'The Apartment', y: 1960, w: 'acaba en una fiesta de Nochevieja' },
  { t: 'Entre pillos anda el juego', q: 'Trading Places', y: 1983, w: 'con fiesta de Nochevieja en un tren' },
  { t: 'La aventura del Poseidón', q: 'The Poseidon Adventure', y: 1972, w: 'un crucero en plena Nochevieja' },
  { t: 'Días extraños', q: 'Strange Days', y: 1995, w: 'la última Nochevieja del siglo XX' }
];
const FESTA_PREVIEW = new URLSearchParams(location.search).has('anonuevo');
// Ficha y portada de cada película: se buscan en TMDB una vez y se guardan en el dispositivo
const FEST = { hit: (() => { try { const c = JSON.parse(localStorage.getItem('rec.festhit') || 'null'); return c?.v === 1 ? c.hit : {} } catch (e) { return {} } })(), busy: false };
async function festHits() {
  if (FEST.busy || FEST.tried || NOCHEVIEJA.every((_, i) => FEST.hit[i])) return; FEST.busy = FEST.tried = true;
  await Promise.all(NOCHEVIEJA.map(async (f, i) => {
    if (FEST.hit[i]) return;
    try { const r = await searchTitles('peli', f.q, f.y), h = r.find(x => +x.year === f.y) || r[0]; if (h) FEST.hit[i] = { ...h, poster: h.poster ? h.poster.replace('/w342/', '/w154/') : '' } } catch (e) { }
  }));
  FEST.busy = false;
  try { localStorage.setItem('rec.festhit', JSON.stringify({ v: 1, hit: FEST.hit })) } catch (e) { }
  const fw = $('#festw'); if (fw?.firstChild && NOCHEVIEJA.some((_, i) => FEST.hit[i]?.poster)) { fw.dataset.h = ''; render() } else if (IS_TV && NOCHEVIEJA.some((_, i) => FEST.hit[i])) render();
}
let festI = Math.floor(Math.random() * NOCHEVIEJA.length);
function festYear() { const d = new Date(), m = d.getMonth(), day = d.getDate(); if (m === 11 && day === 31) return d.getFullYear() + 1; const inRange = m === FIESTA.desde[0] && day >= FIESTA.desde[1] && day <= FIESTA.hasta[1]; return inRange ? d.getFullYear() : FESTA_PREVIEW ? d.getFullYear() + (m === 11 ? 1 : 0) : 0 }
function festBar() {
  const y = festYear(); if (!y || document.documentElement.classList.contains('tv')) return '';
  if (FESTA_PREVIEW && S.festHide) return '';
  try { if (!FESTA_PREVIEW && localStorage.getItem('rec.fiesta2.' + y)) return '' } catch (e) { }
  const al = S.perfil?.alias, n = NOCHEVIEJA.length; festHits();
  return `<div class="fiesta" role="region" aria-roledescription="carrusel" aria-label="Felicitación de año nuevo"><span class="fst">🥂 ¡Feliz ${y}${al ? ', ' + esc(al) : ''}!</span><div class="fvp"><div class="ftrack" style="transform:translateX(-${festI * 100}%)">${NOCHEVIEJA.map((f, i) => `<button class="fpk" data-act="festopen" data-v="${i}" tabindex="${i === festI ? 0 : -1}" aria-label="Película ${i + 1} de ${n}: ${esc(f.t)} (${f.y}), ${esc(f.w)}. Abrir la ficha"${i === festI ? '' : ' aria-hidden="true"'}>${FEST.hit[i]?.poster ? `<img class="fimg" src="${esc(FEST.hit[i].poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="fimg">🎬</span>'}<span class="ftx">Para empezar el año: <b>${esc(f.t)}</b> <span>(${f.y}) · ${esc(f.w)}</span></span></button>`).join('')}</div><span class="fdots">${NOCHEVIEJA.map((_, i) => `<button data-act="festgo" data-v="${i}" class="${i === festI ? 'on' : ''}" aria-label="Película ${i + 1} de ${n}"${i === festI ? ' aria-current="true"' : ''}></button>`).join('')}</span></div><button class="nclose" data-act="festclose" aria-label="Ocultar la felicitación">✕</button></div>`;
}
// Las películas de Nochevieja pasan solas cada 6 s (se para con el ratón o el foco encima, con una ficha abierta o si el sistema pide menos movimiento)
function festGo(i) {
  const n = NOCHEVIEJA.length; festI = (i + n) % n;
  const fw = $('#festw'), tr = fw?.querySelector('.ftrack'); if (!tr) return;
  tr.style.transform = `translateX(-${festI * 100}%)`;
  tr.querySelectorAll('.fpk').forEach((b, j) => { b.tabIndex = j === festI ? 0 : -1; j === festI ? b.removeAttribute('aria-hidden') : b.setAttribute('aria-hidden', 'true') });
  fw.querySelectorAll('.fdots button').forEach((b, j) => { b.classList.toggle('on', j === festI); j === festI ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current') });
  fw.dataset.h = festBar();
}
let festHold = false;
{ const fw = $('#festw');
  if (fw) {
    fw.addEventListener('pointerenter', () => { festHold = true }); fw.addEventListener('pointerleave', () => { festHold = false });
    fw.addEventListener('focusin', () => { festHold = true }); fw.addEventListener('focusout', () => { festHold = false });
    let x0 = null, sw = 0; fw.addEventListener('touchstart', e => { x0 = e.touches[0].clientX }, { passive: true });
    fw.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { sw = Date.now(); festGo(festI + (dx < 0 ? 1 : -1)) } }, { passive: true });
    fw.addEventListener('click', e => { if (Date.now() - sw < 400) { e.preventDefault(); e.stopPropagation() } }, true);
    setInterval(() => { if (!fw.firstChild || festHold || matchMedia('(prefers-reduced-motion: reduce)').matches || !$('#sheet').hidden || document.visibilityState !== 'visible') return; festGo(festI + 1) }, 6000);
  }
}
function newsBar() {
  const list = NOVEDADES.slice(0, 8); if (!list.length || newsSeen() >= list[0].id) return '';
  const fresh = list.filter(n => n.id > newsSeen()).length;
  return `<div class="news" role="region" aria-label="Novedades"><span class="ntag">Nuevo${fresh > 1 ? ` · ${fresh}` : ''}</span><div class="nvp" aria-live="polite"><div class="ntrack" style="transform:translateX(-${newsI * 100}%)">${list.map((n, i) => `<button class="nitem" data-act="newsopen" data-v="${i}" tabindex="${i === newsI ? 0 : -1}">${esc(n.t)}</button>`).join('')}</div></div><button class="nclose" data-act="newsclose" aria-label="Ocultar novedades">✕</button></div>`;
}
// Avanza de derecha a izquierda cada 5 s (sin movimiento si el sistema pide reducirlo)
function newsTick() {
  clearInterval(newsT); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  newsT = setInterval(() => {
    const tr = $('.news .ntrack'); if (!tr || document.hidden || S.newsHold) return;
    const n = tr.children.length; newsI = (newsI + 1) % n;
    tr.style.transition = newsI === 0 ? 'none' : ''; tr.style.transform = `translateX(-${newsI * 100}%)`;
    [...tr.children].forEach((b, i) => b.tabIndex = i === newsI ? 0 : -1);
  }, 5000);
}
newsTick();
// Deslizar con el dedo
document.addEventListener('touchstart', e => { const v = e.target.closest?.('.news .nvp'); if (v) { S.newsHold = true; S.newsX = e.touches[0].clientX } }, { passive: true });
document.addEventListener('touchend', e => {
  if (!S.newsHold) return; S.newsHold = false; const dx = (e.changedTouches[0]?.clientX || 0) - (S.newsX || 0), tr = $('.news .ntrack'); if (!tr || Math.abs(dx) < 30) return;
  const n = tr.children.length; newsI = (newsI + (dx < 0 ? 1 : n - 1)) % n; tr.style.transition = ''; tr.style.transform = `translateX(-${newsI * 100}%)`; newsTick();
}, { passive: true });
function openNews() {
  const seen = newsSeen();
  openSheet(`<h2 style="padding-right:40px">🎞️ Novedades</h2>
  <ol class="nlist">${NOVEDADES.map(n => `<li${n.id > seen ? ' class="nnew"' : ''}><span>${esc(n.t)}</span><em>${esc(fechaES(n.d))}${n.id > seen ? ' · nuevo' : ''}</em></li>`).join('')}</ol>
  <div class="acts"><a class="btnlink" href="${FEEDBACK}/" target="_blank" rel="noopener">💡 Pedir una mejora</a></div>
  <div class="acts"><button class="pri" data-act="newsdone">Entendido</button></div>`, 'news');
}
// Al final de la página: las últimas novedades, siempre a mano
function renderNewsFoot() {
  const el = $('#newsfoot'); if (!el || !NOVEDADES.length) return;
  el.innerHTML = `<h3>🎞️ Últimas novedades</h3><ul>${NOVEDADES.slice(0, 6).map(n => `<li><span>${esc(n.t)}</span><em>${esc(fechaES(n.d))}</em></li>`).join('')}</ul><div class="acts"><button class="sm" data-act="newsopen">Ver todas</button></div>`;
}
setTimeout(renderNewsFoot, 0);
// En el grupo: los últimos comentarios, junto a las novedades (al pulsar se abre la ficha)
const comLine = (c, byId) => `<button class="cfl" data-act="open" data-ctx="fam" data-com="1" data-id="${esc(c.item)}"><span>${c.resp ? '↪ ' : ''}<b>${esc(comName(c))}</b> en <b>${esc(byId.get(c.item).title)}</b></span><q>${esc(String(c.texto || '').slice(0, 160))}</q><em>${esc(ago(c.creado))}</em></button>`;
function groupComs() {
  const byId = new Map((S.fam || []).map(it => [it.id, it]));
  return { byId, l: S.g && !S.comsOff ? [...(S.coms || [])].filter(c => byId.has(c.item)).sort((a, b) => (b.creado || 0) - (a.creado || 0)) : [] };
}
function openAllComs() {
  const { byId, l } = groupComs();
  openSheet(`<h2 style="padding-right:40px">💬 Comentarios de «${esc(gName(S.g))}»</h2>${l.length ? `<ul class="allcoms">${l.map(c => `<li>${comLine(c, byId)}</li>`).join('')}</ul>` : '<p class="mut">Todavía no hay comentarios.</p>'}`, 'allcoms');
}
function openTvApp() {
  const url = location.origin + '/tv.apk';
  openSheet(`<h2 style="padding-right:40px">📺 Recomendados en la tele</h2>
  <p>Para teles con Android TV o Google TV, Nvidia Shield y Fire TV de Amazon.</p>
  <ol class="tvsteps"><li>En la tele, instala la app <b>Downloader</b> (de AFTVnews) desde la tienda de apps.</li><li>Ábrela, escribe el código <b class="tvcode">6913777</b> y pulsa <b>Go</b>.<br><span class="mut small">Si el código no funcionara, escribe la dirección completa: recomendados.github.io/tv.apk</span></li><li>Acepta instalar la app. Si la tele te lo pide, permite a Downloader instalar apps.</li><li>Abre «Recomendados» y entra con el móvil: te dará un código para google.com/device.</li></ol>
  <p class="mut small">La app avisa sola cuando hay una versión nueva, y también puedes actualizarla desde tu perfil, en la tele.</p>
  <div class="acts"><a class="btnlink" href="${esc(url)}" download>⬇️ Descargar el archivo (tv.apk)</a></div>`, 'tvapp');
}
function renderComFoot() {
  const el = $('#comfoot'), feet = $('#feet'); if (!el) return;
  const { byId, l: all } = S.tab === 'grupo' ? groupComs() : { byId: null, l: [] }, l = all.slice(0, 6);
  el.hidden = !l.length; feet?.classList.toggle('dos', !!l.length);
  if (!l.length) { el.innerHTML = ''; return }
  el.innerHTML = `<h3>💬 Últimos comentarios</h3><ul>${l.map(c => `<li>${comLine(c, byId)}</li>`).join('')}</ul><div class="acts"><button class="sm" data-act="comsall">Ver todos${all.length > 6 ? ' (' + all.length + ')' : ''}</button></div>`;
}
const newsDone = () => { try { localStorage.setItem('rec.news', String(NOVEDADES[0]?.id || 0)) } catch (e) { } newsI = 0 };

/* ---------- instalar en la pantalla de inicio ---------- */
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ua = navigator.userAgent, isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), isAndroid = /Android/.test(ua);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEvt = e; if (!$('#app').hidden) render() });
window.addEventListener('appinstalled', () => { S.installEvt = null; try { localStorage.setItem('rec.inst', 'ok') } catch (e) { } render(); toast('¡Instalada! Ya la tienes en tu pantalla de inicio') });
function installBar() {
  if (IS_TV || isStandalone() || !(S.installEvt || isIOS || isAndroid)) return '';
  try { const d = localStorage.getItem('rec.inst'); if (d === 'ok' || (d && Date.now() - +d < 14 * 864e5)) return '' } catch (e) { }
  return `<div class="instbar"><span>📲 Ten Recomendados en tu pantalla de inicio, como una app más.</span><span class="ib"><button class="pri sm" data-act="install">Añadir</button><button class="sm ghost" data-act="instno" aria-label="Ahora no">✕</button></span></div>`;
}
async function openInstall() {
  if (S.installEvt) { const e = S.installEvt; S.installEvt = null; try { e.prompt(); const r = await e.userChoice; if (r?.outcome !== 'accepted') { try { localStorage.setItem('rec.inst', String(Date.now())) } catch (x) { } } } catch (x) { } render(); return }
  const ios = isIOS, safari = ios && !/CriOS|FxiOS|EdgiOS/.test(ua);
  openSheet(`<h2 style="padding-right:40px">📲 Añádela a tu pantalla de inicio</h2><p class="mut">Así la abres con un toque, como cualquier app, y no se te olvida.</p>
  <ol class="steps">${ios ? `${safari ? '' : '<li>Si no estás en <b>Safari</b>, abre esta página en Safari (o en Chrome, que también vale).</li>'}<li>Toca el botón <b>Compartir</b> <span class="ic">⬆︎</span> (abajo en el iPhone, arriba en el iPad).</li><li>Baja y toca <b>«Añadir a pantalla de inicio»</b>.</li><li>Toca <b>«Añadir»</b>. Ya tienes el icono rojo de Recomendados.</li>` : `<li>Toca el menú <b>⋮</b> del navegador (arriba a la derecha).</li><li>Toca <b>«Añadir a pantalla de inicio»</b> o <b>«Instalar aplicación»</b>.</li><li>Confirma con <b>«Añadir»</b> o <b>«Instalar»</b>. Ya tienes el icono rojo de Recomendados.</li>`}</ol>
  <div class="acts"><button class="pri" data-act="instdone">Hecho</button><button class="ghost" data-act="instlater">Ahora no</button></div>`, 'install');
}
const instLater = () => { try { localStorage.setItem('rec.inst', String(Date.now())) } catch (e) { } closeSheet(); render() };
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));

/* ---------- foto del director, creador o autor ---------- */
const PH = {};
function creatorLinks(it, txt) {
  const names = txt.split(/\s*,\s*/).filter(Boolean), need = names.filter(n => PH[norm(n)] === undefined);
  if (need.length) loadCreatorPhotos(it, need);
  return names.map(n => { const u = PH[norm(n)]; return `<button class="plink" data-act="person" data-v="${esc(n)}">${u ? `<img class="pav" src="${esc(u)}" alt="" referrerpolicy="no-referrer">` : ''}${esc(n)}</button>` }).join(' ');
}
async function loadCreatorPhotos(it, names) {
  for (const n of names) PH[norm(n)] = PH[norm(n)] ?? null;
  try {
    if (it.kind === 'libro') {
      for (const n of names) {
        const j = await vcache('olau:' + norm(n), () => fetch(`https://openlibrary.org/search/authors.json?q=${enc(n)}&limit=1`).then(r => r.json())).catch(() => null);
        const d = j?.docs?.[0]; let u = '';
        if (d?.key && norm(d.name || '').split(' ').pop() === norm(n).split(' ').pop()) {
          const a = await vcache('olaj:' + d.key, () => fetch(`https://openlibrary.org/authors/${d.key}.json`).then(r => r.json())).catch(() => null);
          const pid = (a?.photos || []).find(x => x > 0); if (pid) u = `https://covers.openlibrary.org/a/id/${pid}-M.jpg`;
        }
        PH[norm(n)] = u;
      }
    } else {
      const r = tmdbRefOf(it), people = [];
      if (r?.type === 'tv') { const d = await vcache('tvd:' + r.id, () => tmdb(`/tv/${r.id}`)); people.push(...(d.created_by || [])) }
      else if (r) { const c = await vcache('cr:' + r.id, () => tmdb(`/movie/${r.id}/credits`)); people.push(...(c.crew || [])) }
      for (const n of names) { const p = people.find(x => norm(x.name) === norm(n) && x.profile_path); PH[norm(n)] = p ? img(p.profile_path, 'w185') : '' }
    }
  } catch (e) { for (const n of names) if (PH[norm(n)] === null) PH[norm(n)] = '' }
  if (S.sheet === 'item' && S.cur?.it && fkey(S.cur.it) === fkey(it)) refreshDetail();
}
// El servicio elegido queda como predeterminado para las próximas fichas
document.addEventListener('click', e => { const a = e.target.closest?.('.lmenu a[data-svc]'); if (!a) return; try { localStorage.setItem('rec.music', a.dataset.svc) } catch (x) { } S.listenOpen = false; setTimeout(refreshDetail, 150) });
// El menú «Escuchar en…» sigue abierto aunque la ficha se vuelva a pintar
document.addEventListener('toggle', e => { if (e.target?.classList?.contains('listen')) S.listenOpen = e.target.open }, true);
// Fotos que no existen (Open Library devuelve 404): se quitan sin dejar hueco
document.addEventListener('error', e => { const t = e.target; if (t?.classList?.contains('pav')) { PH[norm(t.parentElement?.dataset.v || '')] = ''; t.remove() } }, true);

/* ---------- reparto principal ---------- */
const CAST = {};
const tmdbRefOf = it => { const r = it.ref?.src === 'tmdb' ? it.ref : fichaOf(it)?.ref; return r?.src === 'tmdb' && /^\d+$/.test(String(r.id)) ? { type: r.type === 'tv' ? 'tv' : 'movie', id: +r.id } : null };
function castHTML(it) {
  if (it.kind === 'libro') return ''; const r = tmdbRefOf(it); if (!r) return '';
  const k = r.type + r.id, c = CAST[k];
  if (c === undefined) { CAST[k] = null; loadCast(r).then(v => { CAST[k] = v; const cr = S.cur?.it && tmdbRefOf(S.cur.it); if (S.sheet === 'item' && cr && cr.type + cr.id === k) refreshDetail() }).catch(() => { CAST[k] = [] }); }
  if (!c) return c === null ? '<div class="castw"><h4>Reparto principal</h4><p class="mut small">Cargando…</p></div>' : '';
  return musicHTML(it, c.music || []) + (!c.cast?.length ? '' : `<div class="castw"><h4>Reparto principal</h4><div class="cast">${c.cast.map(a => `<button class="actor" data-act="actor" data-id="${a.id}" data-v="${esc(a.name)}">${a.photo ? `<img src="${esc(img(a.photo, 'w185'))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="ini" aria-hidden="true">${esc(a.name.split(' ').map(x => x[0]).slice(0, 2).join(''))}</span>`}<b>${esc(a.name)}</b>${a.ch ? `<span>${esc(a.ch)}</span>` : ''}</button>`).join('')}</div></div>`);
}
// Tráiler de TMDB (YouTube): en castellano si lo hay; si no, en inglés. Tráiler antes que teaser; oficial antes que no oficial.
async function loadTrailer(r) {
  const j = await vcache('vid:' + r.type + r.id, () => tmdb(`/${r.type}/${r.id}/videos`, { include_video_language: 'es,en' }));
  const sc = v => (v.iso_639_1 === 'es' ? (v.iso_3166_1 === 'ES' ? 0 : 10) : 20) + (v.type === 'Trailer' ? 0 : 5) + (v.official ? 0 : 2);
  const v = (j.results || []).filter(v => v.site === 'YouTube' && /^[\w-]{6,20}$/.test(v.key || '') && ['Trailer', 'Teaser'].includes(v.type) && ['es', 'en'].includes(v.iso_639_1)).sort((a, b) => sc(a) - sc(b))[0];
  return v ? { key: v.key, name: v.name || '', es: v.iso_639_1 === 'es' } : null;
}
const trailerOf = it => { if (it.kind === 'libro') return null; const r = tmdbRefOf(it); return r ? CAST[r.type + r.id]?.trailer || null : null };
async function loadCast(r) {
  const [c, trailer] = await Promise.all([loadCast0(r), loadTrailer(r).catch(() => null)]);
  return { ...c, trailer };
}
async function loadCast0(r) {
  if (r.type === 'tv') {
    const j = await vcache('tvac:' + r.id, () => tmdb(`/tv/${r.id}/aggregate_credits`));
    const MJ = ['Original Music Composer', 'Main Title Theme Composer', 'Music'];
    const music = (j.crew || []).filter(c => (c.jobs || []).some(x => MJ.includes(x.job))).sort((a, b) => (b.total_episode_count || 0) - (a.total_episode_count || 0)).slice(0, 2).map(c => ({ id: c.id, name: c.name }));
    return { music, cast: (j.cast || []).sort((a, b) => (b.total_episode_count || 0) - (a.total_episode_count || 0) || a.order - b.order).slice(0, 10).map(a => ({ id: a.id, name: a.name, photo: a.profile_path || '', ch: (a.roles || [])[0]?.character || '' })) };
  }
  const j = await vcache('cr:' + r.id, () => tmdb(`/movie/${r.id}/credits`));
  const seen = new Set(), music = (j.crew || []).filter(c => ['Original Music Composer', 'Music'].includes(c.job) && !seen.has(c.id) && seen.add(c.id)).slice(0, 2).map(c => ({ id: c.id, name: c.name }));
  return { music, cast: (j.cast || []).sort((a, b) => a.order - b.order).slice(0, 10).map(a => ({ id: a.id, name: a.name, photo: a.profile_path || '', ch: a.character || '' })) };
}
// Banda sonora: quién la compuso y enlace a Spotify (búsqueda por el título original)
function musicHTML(it, music) {
  const f = fichaOf(it), t = f?.origTitle || it.title, q = encodeURIComponent(`${t} soundtrack`);
  const SV = [['Spotify', 'spotify.com', `https://open.spotify.com/search/${q}`], ['YouTube Music', 'music.youtube.com', `https://music.youtube.com/search?q=${q}`], ['YouTube', 'youtube.com', `https://www.youtube.com/results?search_query=${q}`], ['Apple Music', 'music.apple.com', `https://music.apple.com/es/search?term=${q}`], ['Amazon Music', 'music.amazon.com', `https://music.amazon.es/search/${q}`], ['Deezer', 'deezer.com', `https://www.deezer.com/es/search/${q}`], ['Tidal', 'tidal.com', `https://listen.tidal.com/search?q=${q}`]];
  // El icono de cada servicio se carga de su propia web (como hace el navegador con las pestañas)
  const ico = d => `<img class="sico" src="https://www.google.com/s2/favicons?domain=${d}&sz=64" alt="" referrerpolicy="no-referrer" loading="lazy">`;
  let pref = ''; try { pref = localStorage.getItem('rec.music') || '' } catch (e) { }
  const cur = SV.find(x => x[0] === pref);
  const menu = `<div class="lmenu">${SV.map(([n, d, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" data-svc="${esc(n)}"${n === pref ? ' aria-current="true"' : ''}>${ico(d)}${esc(n)}${n === pref ? '<b class="lck">✓</b>' : ''}</a>`).join('')}</div>`;
  const head = cur
    ? `<div class="lsplit"><a class="spot" href="${esc(cur[2])}" target="_blank" rel="noopener">${ico(cur[1])}Escuchar en ${esc(cur[0])}</a><details class="listen" ${S.listenOpen ? 'open' : ''}><summary class="spot more" aria-label="Elegir otro servicio">Cambiar</summary>${menu}</details></div>`
    : `<details class="listen" ${S.listenOpen ? 'open' : ''}><summary class="spot">🎧 Escuchar en…</summary>${menu}</details>`;
  return `<div class="bso"><h4>Banda sonora</h4><p>${music.length ? music.map(m => `<button class="plink" data-act="composer" data-id="${m.id}" data-v="${esc(m.name)}">${esc(m.name)}</button>`).join(', ') : '<span class="mut">No consta quién compuso la música.</span>'}</p>${head}</div>`;
}
async function musicWorks(pid) {
  const cr = await vcache('p:' + pid, () => tmdb(`/person/${pid}/combined_credits`)), m = new Map(), J = ['Original Music Composer', 'Music', 'Main Title Theme Composer', 'Songs'];
  for (const c of cr.crew || []) {
    if (!J.includes(c.job) || !(c.title || c.name)) continue;
    const type = c.media_type === 'tv' ? 'tv' : 'movie', k = type + c.id; if (m.has(k)) continue;
    m.set(k, { ...tmdbRec(c, type), date: c.release_date || c.first_air_date || '', roles: ['Música'], votes: c.vote_count || 0 });
  }
  return [...m.values()].filter(e => e.votes >= 3 || (e.date && e.date > new Date().toISOString().slice(0, 10))).sort((a, b) => (b.date || '9999').localeCompare(a.date || '9999'));
}
async function actorWorks(pid) {
  const cr = await vcache('p:' + pid, () => tmdb(`/person/${pid}/combined_credits`)), m = new Map();
  for (const c of cr.cast || []) {
    if (!(c.title || c.name) || (c.genre_ids || []).some(g => g === 10767 || g === 10763) || /^(himself|herself|self|él mismo|ella misma|narrador)/i.test(c.character || '')) continue;
    const type = c.media_type === 'tv' ? 'tv' : 'movie', k = type + c.id;
    if (m.has(k)) continue;
    m.set(k, { ...tmdbRec(c, type), date: c.release_date || c.first_air_date || '', roles: c.character ? [c.character] : [], votes: c.vote_count || 0 });
  }
  // Fuera lo muy residual (sin votos ni fecha) para que la lista sea útil
  return [...m.values()].filter(e => e.votes >= 3 || (e.date && e.date > new Date().toISOString().slice(0, 10))).sort((a, b) => (b.date || '9999').localeCompare(a.date || '9999'));
}

/* ---------- sugerencias parecidas a un título ---------- */
async function openSimilar() {
  const it = S.cur?.it; if (!it) return;
  S.person = { name: it.title, it, from: S.cur, list: null, all: null, off: 0, err: '', sim: true }; renderPerson();
  try {
    let all = it.kind === 'libro' ? await similarBooks(it) : await similarScreen(it);
    const k0 = fkey(it), c0 = core(it.title);
    all = all.filter(r => r.title && fkey(r) !== k0 && core(r.title) !== c0 && !S.hidden[fkey(r)]);
    // Primero lo que aún no tienes en tus listas
    all.sort((a, b) => !!inMyLists(a) - !!inMyLists(b));
    S.person.all = all; S.person.list = all.slice(0, 4);
  } catch (e) { console.warn(e); if (S.person) S.person.err = 'No se pudieron cargar sugerencias. Inténtalo más tarde.' }
  if (S.sheet === 'person' && S.person?.sim) renderPerson();
}
// Pelis y series: se puntúa cada candidata por lo que comparte de verdad con el título
const KW_ES = { 'time travel': 'viajes en el tiempo', 'based on novel or book': 'basada en un libro', 'friendship': 'amistad', 'love': 'amor', 'revenge': 'venganza', 'heist': 'atracos', 'coming of age': 'hacerse mayor', 'high school': 'instituto', 'dystopia': 'distopía', 'artificial intelligence (a.i.)': 'inteligencia artificial', 'serial killer': 'asesino en serie', 'superhero': 'superhéroes', 'magic': 'magia', 'space': 'espacio', 'alien': 'extraterrestres', 'zombie': 'zombis', 'vampire': 'vampiros', 'haunted house': 'casa encantada', 'world war ii': 'II Guerra Mundial', 'survival': 'supervivencia', 'road trip': 'viaje en carretera', 'small town': 'pueblo pequeño', 'family': 'familia', 'musician': 'músicos', 'music': 'música', 'sports': 'deporte', 'police': 'policía', 'detective': 'detectives', 'murder': 'asesinato', 'kidnapping': 'secuestro', 'robot': 'robots', 'dinosaur': 'dinosaurios', 'christmas': 'Navidad', 'father son relationship': 'padre e hijo', 'mother daughter relationship': 'madre e hija', 'teenager': 'adolescentes', 'prison': 'cárcel', 'conspiracy': 'conspiración', 'post-apocalyptic future': 'posapocalíptico', 'dark comedy': 'comedia negra', 'satire': 'sátira', 'biography': 'biográfica', 'based on true story': 'hechos reales', 'wizard': 'magos', 'dragon': 'dragones', 'mafia': 'mafia', 'drug dealer': 'narcotráfico', 'spy': 'espías', 'hacker': 'hackers', 'scientist': 'científicos', 'inventor': 'inventos', 'adventure': 'aventura', 'treasure hunt': 'búsqueda del tesoro', 'pirate': 'piratas', 'psychological thriller': 'thriller psicológico', 'mind-bending': 'te da que pensar', 'philosophy': 'filosofía', 'romantic comedy': 'comedia romántica', 'parenthood': 'paternidad', 'divorce': 'divorcio', 'grief': 'duelo', 'cancer': 'enfermedad', 'aging': 'envejecer', 'lawyer': 'abogados', 'courtroom': 'juicios', 'journalism': 'periodismo', 'politics': 'política', 'war': 'guerra', 'cold war': 'Guerra Fría', 'kids': 'niños', 'animals': 'animales', 'dog': 'perros', 'ghost': 'fantasmas', 'demon': 'demonios', 'possession': 'posesiones', 'exorcism': 'exorcismos', 'paranormal': 'paranormal', 'supernatural': 'sobrenatural', 'nostalgic': 'nostalgia', '1980s': 'años 80', '1970s': 'años 70', '1990s': 'años 90', 'mockumentary': 'falso documental', 'workplace comedy': 'comedia de oficina', 'sitcom': 'sitcom', 'anthology': 'antología', 'multiple timelines': 'varias líneas temporales', 'parallel world': 'mundos paralelos', 'virtual reality': 'realidad virtual', 'cyberpunk': 'cyberpunk', 'mystery': 'misterio', 'whodunit': 'quién lo hizo', 'twist ending': 'giro final' };
async function similarScreen(it) {
  const r = tmdbRefOf(it); if (!r) { const f = fichaOf(it); return (f?.recs || []).slice() }
  const T = r.type, det = await vcache('sdet:' + T + r.id, () => tmdb(`/${T}/${r.id}`, { append_to_response: 'keywords,credits' }));
  const kws = (det.keywords?.keywords || det.keywords?.results || []).map(k => ({ id: k.id, n: k.name }));
  const G = new Set((det.genres || []).map(g => g.id)), GN = new Map((det.genres || []).map(g => [g.id, g.name]));
  const dirs = new Set(T === 'movie' ? (det.credits?.crew || []).filter(c => c.job === 'Director').map(c => c.id) : (det.created_by || []).map(c => c.id));
  const cast = (det.credits?.cast || []).slice(0, 6), castIds = new Map(cast.map(c => [c.id, c.name]));
  const year = +(det.release_date || det.first_air_date || '').slice(0, 4) || 0, lang = det.original_language;
  const coll = det.belongs_to_collection?.id;
  // Candidatas: recomendaciones, similares y títulos con los mismos temas y género
  const get = (path, p = {}) => vcache('sc:' + path + JSON.stringify(p), () => tmdb(path, p)).then(j => j.results || []).catch(() => []);
  const [rc1, rc2, sm1, dk] = await Promise.all([get(`/${T}/${r.id}/recommendations`), get(`/${T}/${r.id}/recommendations`, { page: 2 }), get(`/${T}/${r.id}/similar`),
    kws.length && G.size ? get(`/discover/${T}`, { with_keywords: kws.slice(0, 6).map(k => k.id).join('|'), with_genres: [...G][0], sort_by: 'vote_count.desc', 'vote_count.gte': 100 }) : Promise.resolve([])]);
  const C = new Map();
  const put = (x, src) => { if (!x.id || x.id === r.id || x.adult) return; const e = C.get(x.id) || { x, src: new Set() }; e.src.add(src); C.set(x.id, e) };
  rc1.concat(rc2).forEach(x => put(x, 'rec')); sm1.forEach(x => put(x, 'sim')); dk.forEach(x => put(x, 'kw'));
  const pre = e => { const g = (e.x.genre_ids || []).filter(id => G.has(id)).length; return g * 2 + (e.src.has('rec') ? 1.5 : 0) + (e.src.has('kw') ? 1 : 0) + Math.min(1, (e.x.vote_count || 0) / 2000) };
  const top = [...C.values()].filter(e => (e.x.vote_count || 0) >= 30 && e.x.poster_path).sort((a, b) => pre(b) - pre(a)).slice(0, 28);
  // Detalle de las mejores: temas, director y reparto
  await Promise.all(top.map(async e => { try { e.d = await vcache('sdet:' + T + e.x.id, () => tmdb(`/${T}/${e.x.id}`, { append_to_response: 'keywords,credits' })) } catch (x) { e.d = null } }));
  const KS = new Map(kws.map(k => [k.id, k.n]));
  // Un tema que comparten casi todas las candidatas (p. ej. «viajes en el tiempo» si se buscó por él) dice poco: pesa menos
  const kf = new Map(); for (const e of top) for (const k of (e.d?.keywords?.keywords || e.d?.keywords?.results || [])) if (KS.has(k.id)) kf.set(k.id, (kf.get(k.id) || 0) + 1);
  const kw = id => Math.min(1.6, 0.5 + Math.log(1 + top.length / (kf.get(id) || 1)) * 0.6);
  const out = [];
  for (const e of top) {
    const d = e.d || {}, gids = (d.genres || []).map(g => g.id).concat(e.x.genre_ids || []);
    const gShared = [...new Set(gids.filter(id => G.has(id)))]; if (G.size && !gShared.length) continue;
    // Animación, documental o infantil solo si el original también lo es
    const mism = [16, 99, 10751, 10762].some(id => G.has(id) !== gids.includes(id) && (id !== 10751 || !G.has(16)));
    if ([99].some(id => G.has(id) !== gids.includes(id))) continue;
    const kObj = (d.keywords?.keywords || d.keywords?.results || []).filter(k => KS.has(k.id)), kShared = kObj.map(k => k.name), kScore = kObj.reduce((a, k) => a + kw(k.id), 0);
    const dShared = (T === 'movie' ? (d.credits?.crew || []).filter(c => c.job === 'Director') : (d.created_by || [])).some(c => dirs.has(c.id));
    const cShared = (d.credits?.cast || []).slice(0, 10).filter(c => castIds.has(c.id)).map(c => c.name);
    const y = +(d.release_date || d.first_air_date || e.x.release_date || e.x.first_air_date || '').slice(0, 4) || 0;
    if (coll && d.belongs_to_collection?.id === coll) continue; // las de la misma saga ya están en la saga
    const votes = d.vote_count || e.x.vote_count || 0;
    let sc = 3 * gShared.length / Math.max(1, G.size) + Math.min(6, kScore) + (dShared ? 2 : 0) + 0.7 * Math.min(3, cShared.length)
      + (year && y ? (Math.abs(y - year) <= 8 ? 1 : Math.abs(y - year) <= 15 ? 0.5 : 0) : 0) + (lang && (d.original_language || e.x.original_language) === lang ? 0.4 : 0)
      + (e.src.has('rec') ? 1.5 : 0) + (e.src.has('sim') ? 0.3 : 0) + Math.max(-1, Math.min(1, ((d.vote_average || e.x.vote_average || 6) - 6.3) * 0.5))
      + Math.min(2.2, Math.log10(1 + votes) * 0.6) - (mism ? 2.5 : 0);
    if (!kShared.length && !dShared && !cShared.length && !e.src.has('rec')) sc -= 1.5;
    const why = [];
    if (dShared) why.push(T === 'movie' ? 'Mismo director' : 'Mismos creadores');
    const kEs = kShared.map(k => KW_ES[k.toLowerCase()]).filter(Boolean);
    const more = kShared.length - Math.min(2, kEs.length);
    if (kEs.length) why.push(kEs.slice(0, 2).join(', ') + (more > 0 ? ` y ${more} ${more === 1 ? 'tema' : 'temas'} más` : ''));
    else if (kShared.length) why.push(gShared.map(id => GN.get(id)).filter(Boolean).slice(0, 2).join(' y ').toLowerCase() + ` · ${kShared.length} ${kShared.length === 1 ? 'tema' : 'temas'} en común`);
    if (cShared.length) why.push('Con ' + cShared.slice(0, 2).join(' y '));
    if (year && y && Math.abs(y - year) <= 8 && why.length < 2) why.push('misma época');
    if (!why.length && gShared.length) why.push(gShared.map(id => GN.get(id)).filter(Boolean).slice(0, 2).join(' y ').toLowerCase());
    out.push({ ...tmdbRec(d.id ? d : e.x, T), poster: img((d.poster_path || e.x.poster_path)), why: why.join(' · '), sc });
  }
  return out.sort((a, b) => b.sc - a.sc);
}
// Libros: temas concretos en común (Open Library), dando más peso a los temas poco frecuentes
const SUBJ_ES = { magic: 'magia', witches: 'brujas', wizards: 'magos', witchcraft: 'brujería', monsters: 'monstruos', ghosts: 'fantasmas', dragons: 'dragones', fantasy: 'fantasía', 'fantasy fiction': 'fantasía', dystopia: 'distopía', dystopias: 'distopía', survival: 'supervivencia', 'survival skills': 'supervivencia', adventure: 'aventura', 'adventure and adventurers': 'aventuras', assassins: 'asesinos', quests: 'misiones', 'quests (expeditions)': 'misiones', rulers: 'reyes y reinos', kings: 'reyes', 'kings and rulers': 'reyes y reinos', 'fathers and sons': 'padres e hijos', 'mothers and daughters': 'madres e hijas', 'horror tales': 'terror', horror: 'terror', prisoners: 'prisioneros', apocalypse: 'apocalipsis', 'heroes and heroines': 'héroes', heroes: 'héroes', 'gods and goddesses': 'dioses', friendship: 'amistad', schools: 'escuelas', 'boarding schools': 'internados', 'school stories': 'colegios', orphans: 'huérfanos', 'time travel': 'viajes en el tiempo', space: 'espacio', 'outer space': 'espacio', 'interplanetary voyages': 'viajes espaciales', 'life on other planets': 'vida extraterrestre', 'science fiction': 'ciencia ficción', robots: 'robots', 'artificial intelligence': 'inteligencia artificial', 'serial murderers': 'asesinos en serie', murder: 'asesinatos', detectives: 'detectives', 'private investigators': 'detectives privados', police: 'policía', 'missing persons': 'desapariciones', revenge: 'venganza', love: 'amor', 'man-woman relationships': 'relaciones de pareja', families: 'familias', family: 'familia', marriage: 'matrimonio', war: 'guerra', 'world war, 1939-1945': 'II Guerra Mundial', history: 'historia', vampires: 'vampiros', werewolves: 'hombres lobo', zombies: 'zombis', 'supernatural': 'sobrenatural', mystery: 'misterio', suspense: 'suspense', 'coming of age': 'hacerse mayor', teenagers: 'adolescentes', 'voyages and travels': 'viajes', 'description and travel': 'viajes', islands: 'islas', 'shipwrecks': 'naufragios', pirates: 'piratas', 'imaginary places': 'mundos imaginarios', 'good and evil': 'el bien y el mal', 'magicians': 'magos', 'princesses': 'princesas', 'animals': 'animales', 'dogs': 'perros', 'cats': 'gatos', 'humorous stories': 'humor', 'humor': 'humor', 'spies': 'espías', 'espionage': 'espionaje', 'conspiracies': 'conspiraciones', 'politics': 'política', 'social classes': 'clases sociales', 'religion': 'religión', 'death': 'muerte', 'grief': 'duelo', 'writers': 'escritores', 'authors': 'escritores', 'books and reading': 'libros y lectura' };
const GENERIC_SUBJ = /award|winner|prize|^(fiction|ficción|novela|novels?|literature|literatura|english|american|british|spanish|juvenile|young adult|accessible book|protected daisy|in library|large type|lending library|open library|reading level|nyt|new york times|bestseller|translations?|fiction in english|general|long now|internet archive|award|staff picks|ficción juvenil|literatura juvenil)/i;
async function similarBooks(it) {
  const f = fichaOf(it), title = String(it.title || '').split(/[:(]/)[0].trim(), author = it.creator || f?.creator || '';
  let subj = [], workKey = '';
  try {
    const j = await vcache('olsrc:' + norm(title + author), () => fetch(`https://openlibrary.org/search.json?q=${enc(title + ' ' + (norm(author).split(' ').filter(Boolean).pop() || ''))}&fields=key,title,subject,author_name&limit=3`).then(r => r.json()));
    const d = (j.docs || [])[0]; workKey = d?.key || ''; subj = (d?.subject || []).filter(x => x.length < 40 && !GENERIC_SUBJ.test(x) && !/fiction|--|\(|\d|:|language|materials|translat|romans|audience|works|stories|novelas|literatura|ficci/i.test(x) && !/[A-ZÁÉÍÓÚ]{4,}/.test(x)).slice(0, 10);
  } catch (e) { }
  const res = [];
  if (subj.length) {
    const qs = subj.slice(0, 8).map(x => `subject:"${x.replace(/"/g, '')}"`).join(' OR ');
    try {
      const j = await vcache('olsim:' + qs, () => fetch(`https://openlibrary.org/search.json?q=${enc(qs)}&fields=key,title,author_name,first_publish_year,cover_i,subject,ratings_count,ratings_average,language&limit=80`).then(r => r.json()));
      const docs = (j.docs || []).filter(d => d.key !== workKey && d.cover_i && d.title && /^[\p{Script=Latin}\d\s\p{P}\p{S}]+$/u.test(d.title));
      const S0 = new Set(subj.map(x => x.toLowerCase())), freq = new Map();
      for (const d of docs) for (const x of new Set((d.subject || []).map(x => x.toLowerCase()))) if (S0.has(x)) freq.set(x, (freq.get(x) || 0) + 1);
      const me = norm(author).split(' ').pop(), perAuthor = new Map();
      for (const d of docs) {
        const sh = [...new Set((d.subject || []).map(x => x.toLowerCase()))].filter(x => S0.has(x)); if (sh.length < 2) continue;
        const au = (d.author_name || [])[0] || '', sameAu = me && norm(au).includes(me);
        let sc = sh.reduce((a, x) => a + Math.log(1 + docs.length / (freq.get(x) || 1)), 0) + Math.log10(1 + (d.ratings_count || 0)) * 0.8 + ((d.ratings_average || 0) >= 4 ? 0.5 : 0) + ((d.language || []).includes('spa') ? 0.6 : 0) - (sameAu ? 3 : 0);
        const why = sh.sort((a, b) => (!!SUBJ_ES[b] - !!SUBJ_ES[a]) || (freq.get(a) || 0) - (freq.get(b) || 0)).slice(0, 3).map(x => SUBJ_ES[x] || SUBJ[x] || x);
        res.push({ kind: 'libro', ref: { src: 'ol', id: String(d.key).split('/').pop() }, title: d.title, creator: (d.author_name || []).slice(0, 2).join(', '), year: d.first_publish_year ? String(d.first_publish_year) : '', poster: olCover(d.cover_i), why: 'Temas en común: ' + why.join(', '), sc, au: norm(au) });
      }
      res.sort((a, b) => b.sc - a.sc);
      // Como mucho uno del mismo autor en la primera tanda
      const out = []; for (const r of res) { const n = perAuthor.get(r.au) || 0; if (n >= 1) continue; perAuthor.set(r.au, n + 1); out.push(r) }
      if (out.length >= 4) return out;
      res.length = 0; res.push(...out);
    } catch (e) { }
  }
  // Si no hay temas en Open Library, otros libros del mismo autor
  if (res.length < 4 && author) { try { res.push(...(await authorBooks(author)).map(b => ({ ...b, why: 'Del mismo autor' }))) } catch (e) { } }
  const seen = new Set(); return res.filter(r => { const k = core(r.title); if (seen.has(k)) return false; seen.add(k); return true });
}

/* ---------- obras de un director, creador o autor ---------- */
async function openPerson(name, pid, mode) {
  const it = S.cur?.it; if (!it || !name) return;
  const act = mode === 'act', music = mode === 'music';
  S.person = { name, it, from: S.cur, list: null, err: '', act, music, pid: pid || null, photo: '' }; renderPerson();
  try {
    S.person.list = act ? await actorWorks(pid) : music ? await musicWorks(pid) : it.kind === 'libro' ? await authorBooks(name) : await personWorks(name, it);
    if (it.kind === 'libro' && PH[norm(name)]) S.person.photoUrl = PH[norm(name)];
    if (it.kind !== 'libro' && S.person.pid) { const d = await vcache('pd:' + S.person.pid, () => tmdb(`/person/${S.person.pid}`)).catch(() => null); S.person.photo = d?.profile_path || '' }
  } catch (e) { console.warn(e); if (S.person) S.person.err = 'No se pudo cargar. Inténtalo más tarde.' }
  if (S.sheet === 'person' && S.person?.name === name) renderPerson();
}
async function personWorks(name, it) {
  const ref = it.ref?.src === 'tmdb' ? it.ref : fichaOf(it)?.ref?.src === 'tmdb' ? fichaOf(it).ref : null; let pid = null;
  if (ref && /^\d+$/.test(String(ref.id))) {
    if (ref.type === 'tv') { const d = await vcache('tvd:' + ref.id, () => tmdb(`/tv/${ref.id}`)); pid = (d.created_by || []).find(x => norm(x.name) === norm(name))?.id }
    else { const c = await vcache('cr:' + ref.id, () => tmdb(`/movie/${ref.id}/credits`)); pid = (c.crew || []).find(x => norm(x.name) === norm(name))?.id }
  }
  if (!pid) { const r = await tmdb('/search/person', { query: name }); pid = (r.results || []).find(x => norm(x.name) === norm(name))?.id }
  if (!pid) return [];
  if (S.person) S.person.pid = pid;
  const cr = await vcache('p:' + pid, () => tmdb(`/person/${pid}/combined_credits`));
  const ROLE = { Director: 'Dirección', Creator: 'Creación', Screenplay: 'Guion', Writer: 'Guion', Novel: 'Novela', Story: 'Historia', Characters: 'Personajes' };
  const m = new Map();
  for (const c of cr.crew || []) {
    if (!ROLE[c.job] || !(c.title || c.name)) continue;
    const type = c.media_type === 'tv' ? 'tv' : 'movie', k = type + c.id, e = m.get(k) || { ...tmdbRec(c, type), date: c.release_date || c.first_air_date || '', roles: [], votes: c.vote_count || 0 };
    if (!e.roles.includes(ROLE[c.job])) e.roles.push(ROLE[c.job]); m.set(k, e);
  }
  const main = it.kind === 'serie' ? ['Creación', 'Dirección'] : ['Dirección', 'Creación'];
  return [...m.values()].sort((a, b) => (main.some(r => b.roles.includes(r)) - main.some(r => a.roles.includes(r))) || (b.date || '9999').localeCompare(a.date || '9999'));
}
async function authorBooks(name) {
  let res = [];
  const gbMap = j => (j.items || []).map(v => { const i = v.volumeInfo || {}; return { kind: 'libro', ref: { src: 'gb', id: v.id }, title: i.title || '', creator: (i.authors || []).slice(0, 2).join(', '), year: (i.publishedDate || '').slice(0, 4), poster: gbImg(i.imageLinks) } });
  if (!S.gbDown) {
    // Primero en español; si hay pocos, también en otros idiomas
    try { res = gbMap(await gbooks('/volumes', { q: `inauthor:"${name}"`, maxResults: '40', printType: 'books', orderBy: 'relevance', langRestrict: 'es' })) } catch (e) { }
    if (res.length < 8) { try { res = res.concat(gbMap(await gbooks('/volumes', { q: `inauthor:"${name}"`, maxResults: '40', printType: 'books', orderBy: 'relevance' }))) } catch (e) { } }
  }
  if (res.length < 5) { try { res = res.concat(await olSearch('', name, 40)) } catch (e) { } }
  const n = norm(name).split(' ').pop(), seen = new Set();
  return res.filter(r => r.title && norm(r.creator).includes(n)).filter(r => { const k = core(r.title); if (seen.has(k)) return false; seen.add(k); return true });
}
function inMyLists(r) {
  const k = fkey(r), c = core(r.title);
  return S.mine.find(x => fkey(x) === k || (x.kind === r.kind && core(x.title) === c)) || null;
}
function renderPerson() {
  const P2 = S.person; if (!P2) return; const lib = P2.it.kind === 'libro', hoy = new Date().toISOString().slice(0, 10);
  const rows = (P2.list || []).map((r, i) => {
    const mine = inMyLists(r), fut = r.date && r.date > hoy;
    const st = mine ? `<button class="sm" data-act="personopen" data-v="${esc(mine.id)}">${mine.status === 'terminado' ? '✓ ' + (lib ? 'Leído' : 'Vista') : 'En tu lista'}</button>` : `<span class="pbtns"><button class="sm ghost" data-act="personadd" data-v="${i}" aria-label="Añadir ${esc(r.title)} a tu lista">＋ Mi lista</button><button class="sm" data-act="personview" data-v="${i}" aria-label="Ver ${esc(r.title)}">Ver</button></span>`;
    return `<li>${r.poster ? `<img src="${esc(r.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="ph"></span>'}<span class="st"><b>${esc(r.title)}</b><span>${esc(fut ? 'Próximamente · ' + fechaES(r.date) : (r.year || ''))}${r.kind === 'serie' ? ' · Serie' : ''}${r.roles?.length ? ' · ' + esc(P2.act ? r.roles[0] : r.roles.join(', ')) : ''}</span>${P2.sim && r.why ? `<em class="swhy">${esc(r.why)}</em>` : ''}</span>${st}</li>`;
  }).join('');
  const ph = P2.photo ? img(P2.photo, 'w185') : P2.photoUrl || '';
  openSheet(`<div class="phead">${ph ? `<img class="pav" src="${esc(ph)}" alt="" referrerpolicy="no-referrer">` : ''}<div><h2 style="padding-right:40px">${P2.sim ? '✨ Similares' : esc(P2.name)}</h2>
  <p class="mut">${P2.sim ? (P2.list ? `${lib ? 'Libros' : 'Títulos'} parecidos a «${esc(P2.name)}»` : 'Buscando…') : P2.list ? `${P2.list.length} ${lib ? (P2.list.length === 1 ? 'libro' : 'libros') : 'títulos'}${lib ? '' : P2.act ? ' en los que actúa' : P2.music ? ' con su música' : ' en los que ha dirigido, creado o escrito'}` : P2.err ? '' : 'Buscando…'}</p></div></div>
  ${P2.err ? `<p class="err">${esc(P2.err)}</p>` : ''}
  ${P2.list && !P2.list.length ? `<p class="mut">${P2.sim ? 'No he encontrado sugerencias para este título.' : `No he encontrado ${lib ? 'más libros de este autor' : 'a esta persona en TMDB'}.`}</p>` : ''}
  <ol class="slist">${rows}</ol>
  ${P2.sim && P2.all?.length > 4 ? `<div class="acts"><button class="sm" data-act="simmore">🔄 Otras ${Math.min(4, P2.all.length - 4)}</button></div>` : ''}
  <div class="acts"><button class="sm ghost" data-act="personback">‹ Volver a «${esc(P2.it.title)}»</button></div>`, 'person', true);
}
async function personAdd(i) {
  const r = S.person?.list?.[+i]; if (!r) return;
  if (await addNew(P.mine(), { kind: r.kind, title: r.title, creator: r.creator || (r.kind === 'libro' ? '' : ''), year: r.year || '', note: '', ref: r.ref || null, poster: r.poster || '', by: S.person.sim ? '' : S.person.name, status: 'pendiente', rating: 0, created: Date.now() }, 'Añadido a tu lista') === true) { enrich(r, false); setTimeout(renderPerson, 400) }
}

const HID = () => ['usuarios', S.uid, 'ocultas'];
async function hideSugg(it) {
  if (!it) return; const key = it.key || fkey(it);
  S.sugg = S.sugg.filter(x => x.key !== key); if (S.sheet) closeSheet(); render();
  await run(() => put(HID(), key, { title: it.title, kind: it.kind, motivo: 'descartada', at: Date.now() }), 'Descartada: no volverá a salir');
}
function openSeen(it) {
  if (!it) return; S.seenIt = it; const lib = it.kind === 'libro';
  openSheet(`<h2 style="padding-right:40px">${esc(it.title)}</h2><p class="mut">¿Qué te pareció? Se guardará en tu lista como ${lib ? 'leído' : 'vista'} y tu nota servirá para afinar las sugerencias.</p>
  <div style="margin:14px 0">${halfStars('sgrate', 0)}</div>
  <button class="ghost" data-act="sgrate" data-v="0">Guardar sin puntuar</button>`, 'seen', !!S.sheet);
}
async function saveSeen(n) {
  const it = S.seenIt; if (!it) return;
  const ex = dupOf(P.mine(), it), msg0 = it.kind === 'libro' ? 'Guardado en tu lista como leído' : 'Guardada en tu lista como vista';
  const ok = ex ? await run(() => patch(P.mine(), ex.id, { status: 'terminado', nota: n, rating: Math.round(n / 2) }), msg0) : await run(() => put(P.mine(), nid(), { ...pick(it), note: '', by: 'Sugerencias', status: 'terminado', nota: n, rating: Math.round(n / 2), created: Date.now() }), it.kind === 'libro' ? 'Guardado en tu lista como leído' : 'Guardada en tu lista como vista');
  if (!ok) return; if (n) vote(it, n);
  S.sugg = S.sugg.filter(x => x.key !== it.key); S.seenIt = null; closeSheet(); render();
}
function openHidden() {
  const h = Object.entries(S.hidden).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  openSheet(`<h2 style="padding-right:40px">Descartadas</h2><p class="mut">No vuelven a salir en Descubrir. Recupera las que quieras.</p>
  ${h.length ? `<ul class="hidl">${h.map(([id, x]) => `<li><span><b>${esc(x.title || '')}</b> <span class="mut small">${esc((K[x.kind] || K.peli).n)}</span></span><button class="sm" data-act="unhide" data-v="${esc(id)}">Recuperar</button></li>`).join('')}</ul>` : '<p class="mut">No hay ninguna.</p>'}`, 'hidden', !!S.sheet);
}

/* ---------- formulario ---------- */
function openForm(it, ctx) {
  const kind = it?.kind || (['libro', 'serie', 'peli'].includes(S.kind) ? S.kind : 'libro');
  S.form = { ctx: it ? ctx : null, id: it?.id || null, kind, ref: it?.ref || null, poster: it?.poster || '', results: [] };
  const v = f => esc(it?.[f] || '');
  openSheet(`<h2>${it ? 'Editar' : 'Añadir recomendación'}</h2>${it ? '' : '<button type="button" class="sm" data-act="import" style="justify-self:start">Importar una lista entera</button>'}
  <form data-form="item" autocomplete="off">
   <div class="seg" role="radiogroup" aria-label="Tipo">${Object.entries(K).map(([x, k]) => `<label><input type="radio" name="kind" value="${x}" ${kind === x ? 'checked' : ''}><span>${k.n}</span></label>`).join('')}</div>
   <label>Título<input name="title" required maxlength="120" value="${v('title')}" placeholder="Escribe y elige de la lista"></label>
   <div id="sugs" class="sugs"></div><p id="linked" class="linked">${it?.ref ? '✓ Vinculado: carátula, notas y plataformas automáticas' : ''}</p>
   <div class="two"><label><span id="clab">${K[kind].c}</span><input name="creator" maxlength="80" value="${v('creator')}"></label><label>Año<input name="year" inputmode="numeric" maxlength="4" value="${v('year')}"></label></div>
   ${S.form.ctx === 'inbox' ? '' : `<label>¿Quién te lo recomendó?<input name="by" maxlength="60" placeholder="Ej.: mi hermana, un compañero, un podcast…" value="${v('by')}"></label>`}
   <label>Tu comentario<textarea name="note" rows="2" maxlength="400" placeholder="Por qué te lo recomendaron, qué te gustó, dónde verlo…">${v('note')}</textarea></label>
   <label id="clipsl" ${kind === 'libro' ? 'hidden' : ''}>Clips de YouTube <span class="mut small">(opcional, hasta 5; el tráiler sale solo)</span><textarea name="clips" rows="2" maxlength="1200" placeholder="Pega uno o varios enlaces de YouTube, uno por línea">${esc(clipsOf(it).map(x => 'https://youtu.be/' + x).join('\n'))}</textarea></label>
   ${it ? '' : `<div class="fnota"><span class="lbl">Tu nota <span class="mut small">(opcional: si ya lo has visto o leído, puntúalo ya)</span></span>${halfStars('fnota', 0)}<input type="hidden" name="nota" value="0"></div>`}
   ${it ? '' : `<div class="destw"><span class="lbl">Guardar en</span><div class="seg" role="radiogroup" aria-label="Guardar en"><label><input type="radio" name="dest" value="mine" ${S.tab !== 'grupo' ? 'checked' : ''}><span>Mi lista</span></label><label><input type="radio" name="dest" value="fam" ${S.tab === 'grupo' ? 'checked' : ''}><span>Grupo</span></label></div></div>`}
   <button class="pri wide" type="submit">${it ? 'Guardar cambios' : 'Añadir'}</button>
  </form>`, 'form');
}
let st = 0;
function liveSearch() {
  clearTimeout(st); const f = $('form[data-form=item]'); if (!f || !S.form) return;
  const q = f.elements.title.value.trim(), box = $('#sugs');
  if (q.length < 2) { box.innerHTML = ''; return }
  st = setTimeout(async () => {
    if (!S.form) return; const kind = S.form.kind, mine = ++S.form.seq || (S.form.seq = 1);
    try {
      let res = await searchTitles(kind, q); if (!S.form || S.form.seq !== mine || S.form.kind !== kind) return;
      // Pocas coincidencias como película (o como serie): se mira también en el otro tipo («Es una serie»)
      if ((kind === 'peli' || kind === 'serie') && res.length < 3) {
        const other = kind === 'peli' ? 'serie' : 'peli';
        const more = await searchTitles(other, q).catch(() => []); if (!S.form || S.form.seq !== mine || S.form.kind !== kind) return;
        res = [...res, ...more.slice(0, 5 - Math.min(res.length, 2)).map(r => ({ ...r, otro: true }))];
      }
      S.form.results = res;
      box.innerHTML = res.length ? res.map((r, i) => `<button type="button" class="sug" data-act="pick" data-v="${i}">${coverHTML(r)}<span><b>${esc(r.title)}</b><span>${esc([r.year, r.creator, r.orig && norm(r.orig) !== norm(r.title) ? r.orig : '', r.otro ? (r.kind === 'serie' ? 'Es una serie' : 'Es una película') : ''].filter(Boolean).join(' · '))}</span></span></button>`).join('') : '<p class="mut small">Sin resultados. Puedes guardarlo igualmente a mano.</p>';
    } catch (e) { box.innerHTML = `<p class="mut small">${esc(/clave/.test(e?.message) ? e.message : 'No se pudo buscar ahora.')} Puedes guardarlo a mano.</p>` }
  }, 350);
}
async function saveItem(f) {
  const d = new FormData(f), g = n => String(d.get(n) || '').trim(), title = g('title'); if (!title) return;
  const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Guardando…';
  const base = { kind: K[g('kind')] ? g('kind') : 'libro', title, creator: g('creator'), year: g('year').replace(/\D/g, ''), note: g('note'), ref: S.form.ref || null, poster: S.form.poster || '' };
  if (d.has('by')) base.by = g('by');
  // Clips: se guardan solo los identificadores de YouTube, sin repetir, como mucho 5
  const raw = g('clips'), clips = base.kind === 'libro' ? [] : [...new Set(raw.split(/[\s,]+/).map(ytId).filter(Boolean))].slice(0, 5);
  if (raw && base.kind !== 'libro' && !clips.length) { toast('No reconozco esos enlaces de YouTube'); btn.disabled = false; btn.textContent = S.form.id ? 'Guardar cambios' : 'Añadir'; return }
  if (S.form.id || clips.length) base.clips = clips;
  let ok;
  if (S.form.id) ok = await run(() => patch(S.form.ctx === 'fam' ? FAM() : P.mine(), S.form.id, base), 'Guardado');
  else {
    // Con nota: se guarda como visto/leído y la nota cuenta ya en el grupo (medias y sintonía)
    const now = Date.now(), nota = Math.max(0, Math.min(10, Math.round(+g('nota') || 0)));
    ok = g('dest') === 'fam' ? await addNew(FAM(), { ...base, addedBy: S.uid, seenBy: nota ? [S.uid] : [], created: now }, nota ? `Añadido al grupo con tu nota (${nota}/10)` : 'Añadido al grupo')
      : await addNew(P.mine(), { ...base, status: nota ? 'terminado' : 'pendiente', rating: Math.round(nota / 2), ...(nota ? { nota } : {}), created: now }, nota ? `Añadido a tu lista como ${base.kind === 'libro' ? 'leído' : 'visto'} (${nota}/10)` : 'Añadido a tu lista');
    if (ok === 'dup') { btn.disabled = false; btn.textContent = 'Añadir'; return }
    if (ok === true && nota) vote(base, nota);
  }
  closeSheet(); if (ok) enrich(base, false);
}
// Directorio para encontrar a alguien por su correo: solo se guarda un resumen (hash) del correo, nunca el correo.
async function emailHash(e) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(e || '').trim().toLowerCase())); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') }
async function syncDirectory() {
  const em = auth.currentUser?.email; if (!em || !S.perfil) return;
  try {
    const h = await emailHash(em), ref = D('directorio', h);
    if (S.perfil.buscable === false) { await F.deleteDoc(ref).catch(() => { }); return }
    const cur = await F.getDoc(ref).catch(() => null);
    if (!cur?.exists() || cur.data().alias !== S.perfil.alias || cur.data().uid !== S.uid) await F.setDoc(ref, { uid: S.uid, alias: S.perfil.alias });
  } catch (e) { console.warn(e) }
}
// Personas con las que ya me he cruzado fuera de mis grupos (me enviaron o les envié)
function contacts() {
  const m = new Map();
  for (const x of S.inbox) if (x.from && x.from !== S.uid) m.set(x.from, x.fromAlias || who(x.from));
  for (const x of S.sent) if (x.to && x.to !== S.uid) m.set(x.to, x.toAlias || who(x.to));
  return m;
}
async function findUser(f) {
  const em = String(new FormData(f).get('email') || '').trim(), out = $('#fuout'); if (!em.includes('@')) { out.innerHTML = '<p class="err">Escribe un correo.</p>'; return }
  out.innerHTML = '<p class="mut small">Buscando…</p>';
  try {
    const s = await F.getDoc(D('directorio', await emailHash(em)));
    if (!s.exists() || s.data().uid === S.uid) { out.innerHTML = `<p class="mut small">${s.exists() ? 'Ese correo es el tuyo.' : 'No hay nadie en la app con ese correo (o prefiere que no le encuentren). Puedes invitarle a uno de tus grupos.'}</p>`; return }
    const { uid, alias } = s.data();
    if ($(`.ppl input[value^="${uid}|"]`)) { $(`.ppl input[value^="${uid}|"]`).checked = true; out.innerHTML = `<p class="mut small">${esc(alias)} ya estaba en la lista: marcado.</p>`; return }
    $('.ppl').insertAdjacentHTML('beforeend', `<label class="pp"><input type="checkbox" name="to" value="${esc(uid)}|" data-alias="${esc(alias)}" checked><span>${esc(alias)} · por correo</span></label>`);
    $('.ppl').hidden = false; $('#sendbtn').hidden = false; out.innerHTML = '';
  } catch (e) { console.warn(e); out.innerHTML = '<p class="err">No se pudo buscar.</p>' }
}
function openSend(obj) {
  const it = obj?.kind === 'saga' ? obj : S.cur.it; S.sendObj = it; const seen = new Map(), gs = [S.g, ...(S.perfil?.grupos || []).filter(g => g !== S.g)];
  for (const g of gs) for (const [id, m] of Object.entries(S.groups[g]?.mem || {})) if (id !== S.uid && m?.alias && !seen.has(id)) seen.set(id, { alias: m.alias, g });
  const multi = gs.length > 1, ppl = [...seen.entries()].map(([id, m]) => [id + '|' + m.g, { alias: m.alias + (multi ? ` · ${gName(m.g)}` : '') }]).sort((a, b) => a[1].alias.localeCompare(b[1].alias));
  for (const [id, alias] of contacts()) if (!seen.has(id)) ppl.push([id + '|', { alias: alias + ' · fuera de tus grupos', raw: alias }]);
  const L = it.kind === 'saga' || IS_TV ? null : shareLinkOf(it); S.shareL = L;
  const ext = L ? `<div class="shext"><span class="lbl">Fuera de la app</span><div class="shrow"><button class="pri" data-act="copyshare">🔗 Copiar enlace</button><a class="shico wa" href="https://wa.me/?text=${encodeURIComponent(L.url)}" target="_blank" rel="noopener" aria-label="Compartir por WhatsApp" title="WhatsApp">${ICO_WA}</a><a class="shico tg" href="https://t.me/share/url?url=${encodeURIComponent(L.url)}" target="_blank" rel="noopener" aria-label="Compartir por Telegram" title="Telegram">${ICO_TG}</a>${CAN_SYS_SHARE ? `<button class="shico" data-act="sysshare" aria-label="Más opciones para compartir" title="Más…">${ICO_MORE}</button>` : ''}</div><p class="mut small">Cualquiera puede abrirlo: verá el título y, si no tiene cuenta, podrá crearla para guardarlo.</p></div><span class="lbl shin">Con alguien de la app</span>` : '';
  openSheet(`<h2 style="padding-right:40px">Compartir ${it.kind === 'saga' ? 'la saga ' : ''}«${esc(it.title)}»</h2>${ext}${it.kind === 'saga' ? `<p class="mut small">Le llegan los ${it.items.length} títulos con tu orden; el de estreno lo verá también. Si la guarda, se queda una copia suya.</p>` : ''}<form data-form="send"><div class="ppl" role="group" aria-label="Para" ${ppl.length ? '' : 'hidden'}>${ppl.map(([id, m]) => `<label class="pp"><input type="checkbox" name="to" value="${esc(id)}" data-alias="${esc(m.raw || '')}"><span>${esc(m.alias)}</span></label>`).join('')}</div>
  ${ppl.length ? '' : '<p class="mut">Todavía no hay nadie más en tus grupos. Busca a alguien de la app por su correo:</p>'}
  <label>Mensaje (opcional)<textarea name="msg" rows="3" maxlength="300" placeholder="Te va a gustar porque…"></textarea></label><button class="pri wide" type="submit" id="sendbtn" ${ppl.length ? '' : 'hidden'}>Enviar</button></form>
  <details class="fu" ${ppl.length ? '' : 'open'}><summary>Enviar a otra persona de la app</summary><form data-form="finduser" class="furow"><input name="email" type="email" placeholder="Su correo" autocomplete="off" required><button class="sm" type="submit">Buscar</button></form><div id="fuout"></div><p class="mut small">Solo encuentras a quien ya usa la app y no ha desactivado que le encuentren por correo.</p></details>`, 'send');
}
const pick = it => ({ kind: it.kind, title: it.title, creator: it.creator || '', year: it.year || '', note: it.note || '', ref: it.ref || null, poster: it.poster || '' });
// Para pasar un título de una lista a otra (mi lista ⇄ grupo): lo mismo y además sus clips
const pickL = it => { const c = clipsOf(it); return c.length ? { ...pick(it), clips: c } : pick(it) };
async function sendItem(f) {
  const d = new FormData(f), boxes = [...f.querySelectorAll('input[name=to]:checked')], tos = boxes.map(b => [...String(b.value).split('|'), b.dataset.alias || '']); if (!tos.length) { toast('Elige al menos una persona'); return }
  const it = S.sendObj || S.cur.it, msg = String(d.get('msg') || '').trim(), btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Enviando…';
  let ok = true; for (const [to, g, alias] of tos) ok = await run(() => put('envios', nid(), { ...pick(it), ...(it.kind === 'saga' ? { items: it.items } : {}), from: S.uid, to, ...(g ? { g } : { via: 'directo' }), fromAlias: S.perfil?.alias || '', toAlias: alias || who(to), note: msg, state: 'nueva', created: Date.now() })) && ok;
  if (ok) toast(tos.length > 1 ? `Enviado a ${tos.length} personas` : 'Enviado a ' + (tos[0][2] || who(tos[0][0]))); closeSheet();
}
const linkFor = code => location.origin + location.pathname + '?c=' + enc(code || '');
function openShareList() {
  const on = !!S.mem[S.uid]?.publico, n = S.mine.length + (S.mine.length === 1 ? " título" : " títulos"), gn = esc(gName(S.g));
  openSheet(on
    ? `<h2 style="padding-right:40px">Tu lista está compartida en «${gn}»</h2><p class="mut">El resto de «${gn}» puede ver tus ${n} en Grupo → «Listas de cada uno». Solo pueden mirarla: no pueden cambiar nada. En tus otros grupos decides aparte.</p>
    <div class="acts"><button class="pri" data-act="sharelist" data-v="off">Dejar de compartir</button><button data-act="close">Seguir compartiendo</button></div>`
    : `<h2 style="padding-right:40px">Compartir tu lista en «${gn}»</h2><p class="mut">Las personas de «${gn}» podrán ver tus ${n} en Grupo → «Listas de cada uno»: título, estado, estrellas, tus notas y quién te los recomendó. Solo podrán mirarla y guardarse lo que les guste; no podrán cambiar nada.</p><p class="mut small">Solo afecta a este grupo. Puedes dejar de compartirla cuando quieras con este mismo botón.</p>
    <div class="acts"><button class="pri" data-act="sharelist" data-v="on">Compartir mi lista</button><button data-act="close">Ahora no</button></div>`, 'sharelist');
}
async function setShare(on) {
  const g = S.g, vis = new Set(S.perfil?.visibleEn || []);
  if (on) { if (!vis.has(g) && vis.size >= 5) { toast('Puedes enseñar tu lista en 5 grupos como máximo.'); return } vis.add(g) } else vis.delete(g);
  const ok = await run(async () => {
    await F.setDoc(D('perfiles', S.uid), { visibleEn: [...vis] }, { merge: true });
    await patch(['grupos', g, 'miembros'], S.uid, { publico: on });
    if (isLegacy(g)) await patch('miembros', S.uid, { publico: on }).catch(() => { });
  }, on ? 'Tu lista ya la ve el grupo' : 'Tu lista vuelve a ser privada en este grupo');
  if (ok) { S.perfil.visibleEn = [...vis]; closeSheet() }
}
/* ---------- fotos de perfil y del grupo ---------- */
const gAvatar = (g, big) => { const f = gFoto(g); return f ? `<span class="av foto${big ? ' big' : ''}" aria-hidden="true"><img src="${esc(f)}" alt="" width="${big ? 56 : 40}" height="${big ? 56 : 40}"></span>` : `<span class="av${big ? ' big' : ''}" aria-hidden="true" style="--h:${avHue(g)}">👥</span>` };
// Sin Firebase Storage (pide plan de pago): la foto se recorta en cuadrado y se reduce a 160 px en el propio
// dispositivo, y se guarda como texto (JPEG, como mucho unos 40 KB) en la ficha de miembro de cada grupo y en la del grupo.
const FOTO_MAX = 40000;
const fotoOk = f => typeof f === 'string' && f.startsWith('data:image/jpeg;base64,') && f.length <= FOTO_MAX;
function fotoDe(id) { const m = S.mem?.[id]; const f = m && 'foto' in m ? m.foto : id === S.uid ? S.perfil?.foto : Object.values(S.groups).map(x => x.mem?.[id]?.foto).find(Boolean); return fotoOk(f) ? f : '' }
const gFoto = g => { const f = S.groups[g]?.doc?.foto; return fotoOk(f) ? f : '' };
async function fotoDesdeArchivo(file) {
  if (!/^image\//.test(file.type || 'image/')) throw new Error('tipo');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url });
    const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h); if (!s) throw new Error('vacía');
    const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 160, 160); x.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 160, 160);
    for (const q of [0.85, 0.72, 0.6, 0.45]) { const d = c.toDataURL('image/jpeg', q); if (fotoOk(d)) return d }
    throw new Error('grande');
  } finally { URL.revokeObjectURL(url) }
}
async function guardarMiFoto(foto) {
  const ok = await run(async () => {
    await F.setDoc(D('perfiles', S.uid), { foto }, { merge: true });
    await Promise.all((S.perfil?.grupos || []).filter(g => S.groups[g]?.mem?.[S.uid]).map(g => patch(['grupos', g, 'miembros'], S.uid, { foto }).catch(e => console.warn(e))));
  }, foto ? 'Foto guardada' : 'Foto quitada');
  if (ok) { S.perfil.foto = foto; for (const g of Object.keys(S.groups)) { if (S.groups[g].mem?.[S.uid]) S.groups[g].mem[S.uid] = { ...S.groups[g].mem[S.uid], foto }; S.groups[g].fotoOk = true } S.mem = S.groups[S.g]?.mem || S.mem; SC = null; render() }
  return ok;
}
async function guardarFotoGrupo(foto) {
  const g = S.g, d = S.groups[g]?.doc; if (!d || d.admin !== S.uid) return false;
  const ok = await run(() => F.updateDoc(D('grupos', g), { foto }), foto ? 'Foto del grupo guardada' : 'Foto del grupo quitada');
  if (ok) { S.groups[g].doc = { ...d, foto }; render() }
  return ok;
}
// Si cambias de foto en un dispositivo o entras en un grupo nuevo, tu ficha de miembro se pone al día
function fotoSync(g) {
  const G = S.groups[g], m = G?.mem?.[S.uid]; if (!m || G.fotoOk || !S.perfil) return; G.fotoOk = true;
  const mia = fotoOk(S.perfil.foto) ? S.perfil.foto : '';
  if ((m.foto || '') !== mia) patch(['grupos', g, 'miembros'], S.uid, { foto: mia }).catch(e => console.warn(e));
}
document.addEventListener('change', async e => {
  const i = e.target.closest?.('input[data-fotoin]'); if (!i) return; const file = i.files?.[0]; i.value = ''; if (!file) return;
  let foto; try { foto = await fotoDesdeArchivo(file) } catch (x) { toast(x.message === 'tipo' ? 'Elige una imagen (JPG, PNG…).' : 'No se pudo usar esa imagen. Prueba con otra.'); return }
  if (i.dataset.fotoin === 'grupo') { if (await guardarFotoGrupo(foto)) openManage() } else if (await guardarMiFoto(foto)) openMe();
});
// La etiqueta «Poner foto» también se abre con el teclado
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('label.btn') && e.target.querySelector('input[data-fotoin]')) { e.preventDefault(); e.target.querySelector('input').click() } });
const fotoEd = (quien, foto, cara, txt) => `<div class="fotoed">${cara}<div class="fotoacts"><label class="btn sm" tabindex="0">📷 ${foto ? 'Cambiar foto' : 'Poner foto'}<input type="file" accept="image/*" data-fotoin="${quien}" hidden></label>${foto ? `<button class="sm ghost" data-act="fotoquita" data-v="${quien}">Quitar</button>` : ''}${txt ? `<p class="mut small">${txt}</p>` : ''}</div></div>`;
function openMe() {
  openSheet(`<h2 style="padding-right:40px">Tu perfil</h2>
  ${window.RecTV ? '' : fotoEd('yo', fotoOk(S.perfil?.foto), avatar(S.uid, S.perfil?.alias, true), '')}
  <form data-form="name"><label>Tu nombre (lo ven tus grupos)<input name="alias" maxlength="40" required value="${esc(S.perfil?.alias || '')}"></label><button class="pri" type="submit">Guardar nombre</button></form>
  <label class="toggle sml"><input type="checkbox" data-act="buscable" ${S.perfil?.buscable === false ? '' : 'checked'}> Que otras personas de la app puedan encontrarme por mi correo para enviarme recomendaciones</label>
  <div class="acts"><button data-act="groups">Tus grupos</button><button data-act="plats">▶ Mis plataformas</button><button data-act="newsopen">🎞️ Novedades</button><button data-act="sagalist">📚 Tus sagas</button>${window.RecTV ? '<button data-act="tvupd">📲 Actualizar la app de la tele</button>' : ''}${isOwner() ? '<button data-act="usage">📊 Uso de toda la app</button><button data-act="admin">🛠️ Grupos y usuarios</button>' : ''}<a class="btnlink" href="${FEEDBACK}/" target="_blank" rel="noopener">💡 Pedir mejoras o avisar de fallos</a></div>
  <p class="mut small">Has entrado como ${esc(auth.currentUser?.email || '')}</p><button class="ghost sm" data-act="onbopen">Ver la bienvenida de los nuevos usuarios</button><button class="ghost sm" data-act="logout">Cerrar sesión</button>${window.RecTV ? '' : '<button class="ghost sm danger delacct" data-act="delacct">Eliminar mi cuenta…</button>'}`, 'me');
}
// ---------- eliminar la cuenta ----------
const isPwd = () => (auth.currentUser?.providerData || []).some(p => p.providerId === 'password');
const recentLogin = () => { const t = Date.parse(auth.currentUser?.metadata?.lastSignInTime || ''); return t && Date.now() - t < 4 * 60e3 };
function openDeleteAccount(err) {
  const gs = S.perfil?.grupos || [];
  const adm = gs.filter(g => S.groups[g]?.doc?.admin === S.uid && Object.keys(S.groups[g]?.mem || {}).filter(id => id !== S.uid).length);
  const head = '<h2 style="padding-right:40px">Eliminar tu cuenta</h2>';
  if (adm.length) { openSheet(head + `<p>Administras ${adm.map(g => '«' + esc(gName(g)) + '»').join(', ')}. Antes de eliminar tu cuenta, pasa la administración a otra persona: en «Tus grupos», abre el grupo y pulsa «Hacer administrador» junto a su nombre.</p><div class="acts"><button class="pri" data-act="groups">Tus grupos</button><button data-act="close">Cancelar</button></div>`, 'delacct'); return }
  openSheet(head + `<p>Se borrará para siempre:</p>
  <ul class="dl"><li>Tu cuenta de acceso y tu perfil (nombre, plataformas…)</li><li>Tu lista personal, tus notas, tus sagas y tus sugerencias descartadas</li><li>Tu sitio en ${gs.length ? gs.map(g => '«' + esc(gName(g)) + '»').join(', ') : 'tus grupos'}</li></ul>
  <p>Se queda en los grupos, como <b>«antiguo miembro»</b>: lo que añadiste a sus listas comunes, tus comentarios y las sagas que compartiste. Las recomendaciones que enviaste siguen en la lista de quien las recibió.</p>
  <form data-form="delacct">${!recentLogin() && isPwd() ? '<label>Tu contraseña (por seguridad)<input name="pwd" type="password" autocomplete="current-password" required></label>' : ''}
  <label><span>Escribe <b>BORRAR</b> para confirmar</span><input name="ok" autocomplete="off" required></label>
  ${!recentLogin() && !isPwd() ? '<p class="mut small">Por seguridad, Google te pedirá que vuelvas a elegir tu cuenta antes de borrarla.</p>' : ''}
  <div class="acts"><button class="pri danger-pri" type="submit">Eliminar mi cuenta para siempre</button><button type="button" data-act="close">Cancelar</button></div></form>${err ? `<p class="err">${esc(err)}</p>` : ''}`, 'delacct');
}
async function deleteAccount(f) {
  const d = new FormData(f), u = auth.currentUser, uid = S.uid; if (!u || !uid) return;
  if (String(d.get('ok') || '').trim().toUpperCase() !== 'BORRAR') { openDeleteAccount('Escribe BORRAR para confirmar.'); return }
  f.querySelectorAll('button,input').forEach(b => b.disabled = true);
  // 1) Volver a identificarse si hace rato que entró (Google lo exige para borrar la cuenta)
  if (!recentLogin()) {
    try {
      if (isPwd()) await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, String(d.get('pwd') || '')));
      else await F.reauthenticateWithPopup(u, new F.GoogleAuthProvider());
    } catch (e) { console.warn(e); openDeleteAccount(/wrong-password|invalid-credential/.test(e?.code || '') ? 'La contraseña no es correcta.' : 'No se pudo comprobar que eres tú. Cierra sesión, vuelve a entrar y repite.'); return }
  }
  openSheet('<h2>Eliminando tu cuenta…</h2><p class="mut">Un momento, no cierres la app.</p>', 'delacct');
  const gs = [...(S.perfil?.grupos || [])], fichas = Object.entries(S.fichas || {}), email = u.email || '', legacy = gs.some(isLegacy);
  stopSubs(); S.deleting = true;
  const quiet = p => p.catch(e => console.warn(e));
  try {
    // 2) Grupos: sus notas y cifras fuera; luego sale del grupo (lo aportado se queda)
    for (const g of gs) {
      await quiet(F.deleteDoc(D('grupos', g, 'votos', uid)));
      await quiet(F.deleteDoc(D('grupos', g, 'estad', uid)));
      await quiet(F.deleteDoc(D('grupos', g, 'miembros', uid)));
    }
    if (legacy) await quiet(F.updateDoc(D('miembros', uid), { alias: 'Antiguo miembro', publico: false }));
    // 3) Datos personales
    for (const c of ['items', 'sagas', 'ocultas']) {
      const snap = await F.getDocs(F.collection(db, 'usuarios', uid, c)).catch(() => ({ docs: [] }));
      for (let i = 0; i < snap.docs.length; i += 400) { const b = F.writeBatch(db); snap.docs.slice(i, i + 400).forEach(x => b.delete(x.ref || D('usuarios', uid, c, x.id))); await quiet(b.commit()) }
    }
    // Sus notas en las fichas compartidas
    for (const [k, fi] of fichas) if (fi?.notas?.[uid] != null || fi?.votos?.[uid] != null) await quiet(F.updateDoc(D('fichas', k), { ['notas.' + uid]: F.deleteField(), ['votos.' + uid]: F.deleteField() }));
    if (email) await quiet(emailHash(email).then(h => F.deleteDoc(D('directorio', h))));
    await quiet(F.deleteDoc(D('uso', uid)));
    await quiet(F.deleteDoc(D('pendientes', uid)));
    await F.deleteDoc(D('perfiles', uid));
    // 4) La cuenta de acceso
    try { Object.keys(localStorage).filter(k => k.startsWith('rec.')).forEach(k => localStorage.removeItem(k)) } catch (e) { }
    S.acctDeleted = true;
    await F.deleteUser(u);
  } catch (e) {
    console.warn(e); S.deleting = false; S.acctDeleted = false;
    openSheet(`<h2>No se pudo terminar</h2><p>Parte de tus datos se han borrado, pero algo falló (${esc(e?.code || 'error')}). Cierra sesión, vuelve a entrar y repite «Eliminar mi cuenta».</p><div class="acts"><button data-act="logout">Cerrar sesión</button></div>`, 'delacct');
  }
}
async function saveName(f) {
  const a = String(new FormData(f).get('alias') || '').trim(); if (!a) return;
  const ok = await run(async () => {
    await F.setDoc(D('perfiles', S.uid), { alias: a }, { merge: true });
    await Promise.all((S.perfil?.grupos || []).map(g => patch(['grupos', g, 'miembros'], S.uid, { alias: a }).catch(e => console.warn(e))));
    if ((S.perfil?.grupos || []).some(isLegacy)) await patch('miembros', S.uid, { alias: a }).catch(() => { });
  }, 'Nombre guardado');
  if (ok) { S.perfil.alias = a; closeSheet() }
}
async function keepEnv(id, dest) {
  const it = S.inbox.find(x => x.id === id); if (!it) return; const now = Date.now(), by = whoEnv(it, it.from);
  const ok = dest === 'fam' ? await addNew(FAM(), { ...pick(it), note: it.note || '', by, addedBy: S.uid, seenBy: [], created: now }, 'Añadido al grupo')
    : await addNew(P.mine(), { ...pick(it), by, status: 'pendiente', rating: 0, created: now }, 'Guardado en tu lista');
  if (ok) await run(() => patch('envios', id, { state: 'guardada' }));
  if (!$('#sheet').hidden) closeSheet();
}


/* ---------- importar lista ---------- */
const KW = { libro: /^(libros?|novelas?|books?|lecturas?)$/i, serie: /^(series?|tv|miniseries?|series de tv)$/i, peli: /^(pel[ií]culas?|pelis?|films?|movies?|cine)$/i };
const kindOfWord = w => Object.keys(KW).find(k => KW[k].test(String(w).trim())) || null;
function parseCSV(text) {
  const rows = [], re = /("([^"]|"")*"|[^,;\t]*)([,;\t]|$)/g;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue; const cells = []; let m; re.lastIndex = 0;
    while ((m = re.exec(line)) && m[0] !== '') { cells.push(m[1].replace(/^"|"$/g, '').replace(/""/g, '"').trim()); if (!m[3]) break }
    rows.push(cells);
  }
  return rows;
}
function parseList(text) {
  const lines = text.split(/\r?\n/), first = norm(lines[0] || '');
  if (/(titulo|title)/.test(first) && /[,;\t]/.test(lines[0])) {
    const rows = parseCSV(text), h = rows.shift().map(norm), col = rx => h.findIndex(x => rx.test(x));
    const ct = col(/titulo|title|nombre/), ca = col(/autor|author|director|creador/), cy = col(/^(ano|year|fecha)/), ck = col(/tipo|type|clase|formato/), cb = col(/recomend|by|quien/);
    return rows.map(r => ({ raw: r.join(', '), title: (r[ct] || '').trim(), creator: ca >= 0 ? r[ca] || '' : '', year: cy >= 0 ? ((r[cy] || '').match(/\d{4}/) || [''])[0] : '', kind: ck >= 0 ? kindOfWord(r[ck] || '') : null, by: cb >= 0 ? r[cb] || '' : '' })).filter(p => p.title);
  }
  const out = []; let section = null;
  for (const raw of lines) {
    let t = raw.replace(/^\s*([-*•·▪►✓✔→]|\d{1,3}\s*[.)]|\[[ xX]?\]|☐|☑)\s*/, '').trim();
    if (!t) continue;
    const head = t.replace(/[:#*_]+$/g, '').replace(/^#+\s*/, '').trim();
    if (kindOfWord(head)) { section = kindOfWord(head); continue }
    let kind = section;
    const tag = t.match(/[(\[]\s*([a-záéíóú ]+)\s*[)\]]/i) || t.match(/^([a-záéíóú]+)\s*[:\-–]\s+/i);
    if (tag && kindOfWord(tag[1])) { kind = kindOfWord(tag[1]); t = t.replace(tag[0], ' ').trim() }
    let year = ''; const y = t.match(/\s*[(\[]\s*((?:1[89]|20)\d{2})\s*[)\]]/) || t.match(/(?:,|\s)\s*((?:1[89]|20)\d{2})\s*$/);
    if (y && +y[1] <= new Date().getFullYear() + 2 && t.replace(y[0], '').trim().length > 1) { year = y[1]; t = t.replace(y[0], ' ').trim() }
    const parts = t.split(/\s+[-–—|/]\s+|\s+by\s+|\t/i);
    const title = parts[0].replace(/["“”«»]/g, '').replace(/[,.;:]+$/, '').trim();
    if (title.length < 2) continue;
    out.push({ raw: raw.trim(), title, creator: parts.slice(1).join(' ').replace(/^(de|by)\s+/i, '').trim(), year, kind, by: '' });
  }
  return out.slice(0, 150);
}
const toks = s => norm(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
function sim(a, b) {
  const A = norm(a).replace(/[^a-z0-9]/g, ''), B = norm(b).replace(/[^a-z0-9]/g, ''); if (!A || !B) return 0;
  if (A === B) return 1; if (B.startsWith(A) || A.startsWith(B)) return .75;
  const x = new Set(toks(a)), y = new Set(toks(b)), i = [...x].filter(t => y.has(t)).length; return i / Math.max(x.size, y.size) * .7;
}
async function candidates(p, only) {
  const want = k => !(only || p.kind) || (only || p.kind) === k, out = [], jobs = [];
  if (CONFIG.tmdbKey && (want('peli') || want('serie'))) jobs.push(tmdb('/search/multi', { query: p.title, include_adult: 'false' }).then(j => {
    for (const r of (j.results || []).slice(0, 10)) {
      if (r.media_type !== 'movie' && r.media_type !== 'tv') continue;
      const kind = r.media_type === 'tv' ? 'serie' : 'peli'; if (!want(kind)) continue;
      const yr = (r.release_date || r.first_air_date || '').slice(0, 4);
      let s = Math.max(sim(p.title, r.title || r.name || ''), sim(p.title, r.original_title || r.original_name || ''));
      s += Math.min(.25, Math.log10((r.vote_count || 0) + 1) / 16) + Math.min(.1, Math.log10((r.popularity || 0) + 1) / 30);
      if (p.year && yr) s += yr === p.year ? .35 : Math.abs(+yr - +p.year) <= 1 ? .1 : -.25;
      out.push({ kind, ref: { src: 'tmdb', type: r.media_type, id: r.id }, title: r.title || r.name, year: yr, creator: '', poster: img(r.poster_path), score: s });
    }
  }).catch(() => { }));
  if (want('libro')) jobs.push(bookSearch(p.title, p.creator, 6).then(list => {
    for (const c of list) {
      let s = sim(p.title, c.title) + Math.min(.2, Math.log10((c.rc || 0) + 1) / 10) + (c.poster ? .03 : 0);
      if (p.creator) s += norm(c.creator).includes(norm(p.creator).split(/\s+/).pop()) ? .5 : -.05;
      if (p.year && c.year && c.year === p.year) s += .15;
      out.push({ ...c, score: s });
    }
  }).catch(() => { }));
  await Promise.all(jobs);
  if (p.creator && !p.kind && !only) out.forEach(c => { if (c.kind === 'libro') c.score += .1 });
  return out.filter(c => c.title).sort((a, b) => b.score - a.score);
}
function warnOf(r) {
  const c = r.cands, best = c[r.pick]; if (!best) return 'Sin coincidencias';
  if (best.score < .75) return 'Revisar';
  const other = c.find(x => x.kind !== best.kind); if (!r.p.kind && other && best.score - other.score < .2) return 'Revisar tipo';
  return '';
}
function openImport() {
  S.imp = { step: 1, rows: [] };
  openSheet(`<h2 style="padding-right:40px">Importar una lista</h2>
  <p class="mut small">Pega tu lista, un título por línea, o elige un archivo .txt o .csv. La app reconoce sola si cada título es película, serie o libro, y antes de guardar podrás revisarlo. Pistas que ayudan: el año («Dune 2021»), el autor («Patria - Fernando Aramburu»), una etiqueta («(serie)») o encabezados «Libros:», «Series:» y «Películas:».</p>
  <form data-form="import"><textarea name="txt" rows="9" placeholder="Los Goonies (1985)\nThe Bear (serie)\nPatria - Fernando Aramburu\n\nLibros:\nEl infinito en un junco"></textarea>
  <label class="btn sm" style="justify-self:start">Elegir archivo<input type="file" name="file" accept=".txt,.csv,.tsv,text/plain,text/csv" hidden></label>
  <button class="pri wide" type="submit">Analizar lista</button></form>`, 'import');
}
async function analyzeImport(f) {
  const txt = String(new FormData(f).get('txt') || '');
  const items = parseList(txt); if (!items.length) { toast('No encuentro títulos en la lista'); return }
  const have = new Set([...S.mine, ...S.fam].map(x => norm(x.title)));
  S.imp = { step: 2, rows: items.map(p => ({ p, cands: [], pick: 0, inc: true, dup: false })), done: 0 };
  renderImport();
  let i = 0;
  const worker = async () => { while (i < S.imp.rows.length) { const r = S.imp.rows[i++]; try { r.cands = await candidates(r.p) } catch (e) { r.cands = [] } const c = r.cands[0]; r.dup = have.has(norm(c?.title || r.p.title)) || have.has(norm(r.p.title)); if (r.dup) r.inc = false; S.imp.done++; if (S.sheet === 'import') renderImport() } };
  await Promise.all([worker(), worker(), worker()]);
}
function renderImport() {
  const pf = $('form[data-form=doimport]'), keepBy = pf?.elements.by.value || '', keepDest = pf ? new FormData(pf).get('dest') : null;
  const I = S.imp, total = I.rows.length, busy = I.done < total, n = I.rows.filter(r => r.inc).length;
  const row = (r, i) => {
    const c = r.cands[r.pick], kind = c?.kind || r.p.kind || 'peli', w = busy && !r.cands.length ? '' : r.dup ? 'Ya está en tus listas' : warnOf(r);
    const shown = c || { title: r.p.title, kind, year: r.p.year, creator: r.p.creator };
    return `<div class="imp-row${r.inc ? '' : ' off'}"><input type="checkbox" data-imp="inc" data-i="${i}" ${r.inc ? 'checked' : ''} aria-label="Importar ${esc(shown.title)}">
     ${coverHTML(shown)}<div><b>${esc(shown.title)}</b><span class="m">${esc([shown.year, shown.creator].filter(Boolean).join(' · '))}</span>${norm(r.p.title) !== norm(shown.title) ? `<span class="m">Escrito: ${esc(r.p.raw)}</span>` : ''}${w ? `<em class="tag warn">${esc(w)}</em>` : ''}</div>
     <div class="imp-ctl"><select data-imp="kind" data-i="${i}" aria-label="Tipo">${Object.entries(K).map(([k, v]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${v.n}</option>`).join('')}</select>${r.cands.filter(x => x.kind === kind).length > 1 ? `<button type="button" class="ghost sm" data-act="impalt" data-v="${i}">Otra</button>` : ''}</div></div>`;
  };
  openSheet(`<h2 style="padding-right:40px">Revisa la importación</h2>
   <p class="mut small">${busy ? `Reconociendo títulos… ${I.done} de ${total}` : `${total} títulos reconocidos. Corrige el tipo si hace falta, pulsa «Otra» si no es la versión que querías o desmarca lo que no quieras importar.`}</p>
   <div class="imp">${I.rows.map(row).join('')}</div>
   <form data-form="doimport"><div class="destw"><span class="lbl">Guardar en</span><div class="seg" role="radiogroup" aria-label="Guardar en"><label><input type="radio" name="dest" value="mine" ${S.tab !== 'grupo' ? 'checked' : ''}><span>Mi lista</span></label><label><input type="radio" name="dest" value="fam" ${S.tab === 'grupo' ? 'checked' : ''}><span>Grupo</span></label></div></div>
   <label>¿Quién os lo recomendó? (opcional, para todos)<input name="by" maxlength="60"></label>
   <button class="pri wide" type="submit" ${busy || !n ? 'disabled' : ''}>${busy ? 'Espera un momento…' : `Importar ${n} título${n === 1 ? '' : 's'}`}</button></form>`, 'import', true);
  const nf = $('form[data-form=doimport]'); if (nf) { nf.elements.by.value = keepBy; if (keepDest) nf.querySelector(`[name=dest][value=${keepDest}]`).checked = true }
}
async function impKind(i, kind) {
  const r = S.imp.rows[i]; r.p.kind = kind; let j = r.cands.findIndex(c => c.kind === kind);
  if (j < 0) { r.cands = [...r.cands, ...(await candidates(r.p, kind))]; j = r.cands.findIndex(c => c.kind === kind) }
  if (j >= 0) r.pick = j; else { r.cands.push({ kind, title: r.p.title, year: r.p.year, creator: r.p.creator, ref: null, poster: '', score: 0 }); r.pick = r.cands.length - 1 }
  renderImport();
}
async function doImport(f) {
  const d = new FormData(f), dest = d.get('dest'), by = String(d.get('by') || '').trim(), rows = S.imp.rows.filter(r => r.inc);
  const b = f.querySelector('[type=submit]'); b.disabled = true;
  const made = []; let n = 0, dups = 0;
  for (const r of rows) {
    const c = r.cands[r.pick] || {}, base = { kind: c.kind || r.p.kind || 'peli', title: c.title || r.p.title, creator: c.creator || r.p.creator || '', year: c.year || r.p.year || '', note: '', ref: c.ref || null, poster: c.poster || '', by: r.p.by || by, created: Date.now() - n };
    b.textContent = `Importando ${++n} de ${rows.length}…`;
    const path = dest === 'fam' ? FAM() : P.mine();
    if (dupOf(path, base)) { dups++; continue }
    const ok = await addNew(path, dest === 'fam' ? { ...base, addedBy: S.uid, seenBy: [] } : { ...base, status: 'pendiente', rating: 0 });
    if (ok === true) made.push(base);
  }
  closeSheet(); toast(`${made.length} título${made.length === 1 ? '' : 's'} importado${made.length === 1 ? '' : 's'}` + (dups ? ` · ${dups} ya estaba${dups === 1 ? '' : 'n'}` : ''));
  setTimeout(() => { location.hash = dest === 'fam' ? 'grupo' : 'mi-lista' }, 200);
  for (const it of made.slice(0, 60)) await enrich(it, false);
}

/* ---------- acciones ---------- */
const A = {
  tvlogin: () => tvLogin(), tvcancel: () => { clearTimeout(tvPoll); showLogin() },
  login: async () => { try { await F.signInWithPopup(auth, new F.GoogleAuthProvider()) } catch (e) { if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') F.signInWithRedirect(auth, new F.GoogleAuthProvider()); else if (e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request') showLogin('No se pudo entrar: ' + (e?.code || 'error')) } },
  logout: async () => { closeSheet(); await F.signOut(auth) },
  mode: b => { const em = $('form[data-form=email]')?.elements.email.value || ''; showLogin('', b.dataset.v, em) },
  reset: async () => {
    const em = ($('form[data-form=email]')?.elements.email.value || '').trim();
    if (!em) { showLogin('Escribe tu email arriba y vuelve a pulsar «He olvidado la contraseña».'); return }
    try { await F.sendPasswordResetEmail(auth, em); showLogin('Si hay una cuenta con ese email, te hemos enviado un enlace para crear una contraseña nueva. Mira también en spam.', 'in', em, true) }
    catch (e) { showLogin(AUTH_ERR[e?.code] || 'No se pudo enviar el email.', 'in', em) }
  },
  open: b => { openItem(b.dataset.ctx, b.dataset.id); if (b.dataset.com) setTimeout(() => $('#sheet .coms')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 350) },
  kind: b => { S.kind = b.dataset.v; savePrefs(); render(); if (S.kind === 'saga') { loadCols(); loadBookSeries() } },
  box: b => { S.box = b.dataset.v; render() },
  synmore: () => { S.synOpen = true; refreshDetail() },
  add: () => openForm(), close: requestClose, discardok: () => { S.dirty = false; closeSheet() }, keepedit: () => $('#discard')?.remove(), import: openImport,
  impalt: b => { const r = S.imp.rows[+b.dataset.v], k = r.cands[r.pick]?.kind, idx = r.cands.map((c, j) => c.kind === k ? j : -1).filter(j => j >= 0); r.pick = idx[(idx.indexOf(r.pick) + 1) % idx.length]; renderImport() }, me: openMe, discover, lookup: () => { if (S.cur) enrich(S.cur.it, true) },
  pick: b => {
    const r = S.form?.results?.[+b.dataset.v], f = $('form[data-form=item]'); if (!r || !f) return;
    // Si es del otro tipo (una serie buscada como película), se cambia el tipo del formulario antes de vincularla
    if (r.kind !== S.form.kind) { const k = f.querySelector(`input[name=kind][value="${r.kind}"]`); if (k) { k.checked = true; S.form.kind = r.kind; S.form.seq = (S.form.seq || 0) + 1; $('#clab').textContent = K[r.kind].c; $('#clipsl').hidden = r.kind === 'libro' } }
    // Si el título solo existe en otro alfabeto (cirílico, griego, japonés…) y tú lo escribiste en el nuestro, se queda el tuyo
    const otroAlf = t => /[\u0370-\u1FFF\u3000-\uFFFF]/.test(t), typed = f.elements.title.value.trim();
    f.elements.title.value = otroAlf(r.title) && typed && !otroAlf(typed) ? typed : r.title; f.elements.year.value = r.year || ''; if (r.creator) f.elements.creator.value = r.creator;
    S.form.ref = r.ref; S.form.poster = r.poster || ''; S.form.picked = r.title; $('#sugs').innerHTML = ''; $('#linked').textContent = '✓ Vinculado: carátula, notas y plataformas automáticas';
    // La búsqueda de TMDB no trae el director (ni el creador de una serie): se pide aparte y se rellena si el campo sigue vacío
    if (!r.creator && r.ref?.src === 'tmdb') fillCreator(r, f);
  },
  copy: async b => { try { await navigator.clipboard.writeText(b.dataset.v); toast('Enlace copiado') } catch (e) { toast('No se pudo copiar') } },
  share: b => sysShare({ title: 'Recomendados', text: inviteText(gName(S.g)), url: b.dataset.v }),
  shareinv: b => sysShare({ title: 'Recomendados', text: inviteText(gName(S.g)), url: b.dataset.v }),
  invite: () => openInvite(false),
  keep: b => keepEnv(b.dataset.id, 'mine'), tofam: b => keepEnv(b.dataset.id, 'fam'),
  envhide: async b => { const id = b.dataset.id, inc = S.inbox.some(x => x.id === id && x.to === S.uid); await run(() => patch('envios', id, inc ? { hidTo: true } : { hidFrom: true }), inc ? 'Quitada de Recibidas' : 'Quitada de Enviadas'); if (!$('#sheet').hidden) closeSheet() },
  discard: async b => { await run(() => patch('envios', b.dataset.id, { state: 'descartada' }), 'Descartada'); if (!$('#sheet').hidden) closeSheet() },
  status: async b => { const { id, it } = S.cur, v = b.dataset.v; if (await run(() => patch(P.mine(), id, { status: v }))) { openItem('mine', id, true); if (S.status === 'pendiente' && v === 'terminado') toast(`Marcado como ${(K[it.kind] || K.peli).s[2].toLowerCase()}: lo tienes en «Vistos / leídos»`); else if (S.status === 'visto' && v !== 'terminado') toast('Vuelve a estar en «Pendientes»') } },
  rate: async b => { const { id, it } = S.cur, n = +b.dataset.v, r = myNota(it) === n ? 0 : n; if (await run(() => patch(P.mine(), id, { nota: r, rating: Math.round(r / 2) }))) { await vote(it, r); openItem('mine', id, true) } },
  ovote: async b => { const { ctx, id, it } = S.cur, n = +b.dataset.v, cur = myVote(fkey(it)), r = cur === n ? 0 : n, mi = inMyLists(it); if (mi && !(await run(() => patch(P.mine(), mi.id, r ? { nota: r, rating: Math.round(r / 2), status: 'terminado' } : { nota: 0, rating: 0 })))) return; await vote(it, r); toast(r ? `Nota guardada: ${it.title} (${r}/10)` : 'Nota quitada'); openItem(ctx, id, true) },
  vote: async b => { const { id, it } = S.cur, n = +b.dataset.v, cur = myVote(fkey(it)); await vote(it, cur === n ? 0 : n); openItem('fam', id, true) },
  seen: async () => { const { id, it } = S.cur, s = it.seenBy || [], nx = s.includes(S.uid) ? s.filter(x => x !== S.uid) : [...s, S.uid]; if (await run(() => patch(FAM(), id, { seenBy: nx }))) openItem('fam', id, true) },
  send: () => openSend(),
  copyshare: async () => { const l = S.shareL; if (!l) return; try { await navigator.clipboard.writeText(l.url); toast('Enlace copiado') } catch (e) { toast('No se pudo copiar: ' + l.url) } },
  sysshare: () => { const l = S.shareL; if (l) sysShare({ url: l.url }) },
  sgsend: () => sendSaga(),
  person: b => openPerson(b.dataset.v),
  similar: () => openSimilar(),
  simmore: () => { const P2 = S.person; if (!P2?.all) return; P2.off = (P2.off + 4) % P2.all.length; const l = P2.all.slice(P2.off, P2.off + 4); P2.list = l.length === 4 ? l : l.concat(P2.all.slice(0, 4 - l.length)); renderPerson(); $('.sh').scrollTop = 0 },
  onbpick: b => onbPick(b),
  onbtab: b => { S.onb.tab = b.dataset.v; renderOnb(); $('.sh').scrollTop = 0 },
  onbnext: () => { if (S.onb.liked.size < 3) return; S.onb.step = 2; renderOnb(); $('.sh').scrollTop = 0 },
  onbopen: () => { S.onbShown = true; openOnboard() },
  onbback: () => { S.onb.step = 1; renderOnb(); $('.sh').scrollTop = 0 },
  onbdone: () => onbFinish(),
  onbskip: () => { try { const v = localStorage.getItem(onbKey()); if (v !== 'done' && S.onb?.auto) localStorage.setItem(onbKey(), String((+v || 0) + 1)) } catch (e) { } S.onb = null; closeSheet() },
  install: () => openInstall(),
  newsopen: () => openNews(),
  comsall: () => openAllComs(),
  tvapp: () => openTvApp(),
  comreply: b => setReply({ id: b.dataset.id, alias: b.dataset.v }),
  comreplyx: () => setReply(null),
  commore: b => { S.comMore = !S.comMore; refreshComments(); $(`#coml [data-act=commore][data-id="${CSS.escape(b.dataset.id)}"]`)?.focus() },
  compick: b => { S.comPick = S.comPick === b.dataset.id ? null : b.dataset.id; S.comMore = false; refreshComments(); $(`#coml [data-act=compick][data-id="${CSS.escape(b.dataset.id)}"]`)?.focus() },
  comreac: b => toggleReac(b.dataset.id, b.dataset.v),
  comdel: async b => { if (!await ask('¿Borrar este comentario?', 'Borrar', true)) return; await run(() => del(['grupos', S.g, 'comentarios'], b.dataset.id), 'Comentario borrado') },
  newsclose: () => { newsDone(); render() },
  mhnav: b => mhShow(MH.i + +b.dataset.v),
  mhgo: b => mhShow(+b.dataset.v),
  festclose: () => { if (FESTA_PREVIEW) S.festHide = true; else try { localStorage.setItem('rec.fiesta2.' + festYear(), '1') } catch (e) { } render() },
  festgo: b => festGo(+b.dataset.v),
  festopen: async b => { const i = +b.dataset.v || 0, f = NOCHEVIEJA[i]; let hit = FEST.hit[i]; if (!hit) { let r = []; try { r = await searchTitles('peli', f.q, f.y) } catch (e) { } hit = r.find(x => +x.year === f.y) || r[0] } if (hit) hit = { ...hit, title: f.t, poster: (hit.poster || '').replace('/w154/', '/w342/') }; if (!hit) return toast('No he podido abrir «' + f.t + '». Prueba a buscarla en Descubrir.'); S.prev = S.prev || []; const it = { ...hit, note: '', by: '', why: 'Para empezar ' + festYear() + ': ' + f.w, id: 'p' + S.prev.length }; S.prev.push(it); openItem('prev', it.id) },
  newsdone: () => { newsDone(); closeSheet(); render() },
  instno: () => instLater(),
  instlater: () => instLater(),
  instdone: () => { try { localStorage.setItem('rec.inst', 'ok') } catch (e) { } closeSheet(); render() },
  actor: b => openPerson(b.dataset.v, +b.dataset.id, 'act'),
  composer: b => openPerson(b.dataset.v, +b.dataset.id, 'music'),
  personadd: b => personAdd(b.dataset.v),
  personopen: b => openItem('mine', b.dataset.v),
  personview: b => { const r = S.person?.list?.[+b.dataset.v]; if (!r) return; S.prev = S.prev || []; const it = { kind: r.kind, title: r.title, creator: r.creator || '', year: r.year || '', ref: r.ref || null, poster: r.poster || '', note: '', by: '', id: 'p' + S.prev.length, _back: S.person }; S.prev.push(it); openItem('prev', it.id) },
  prevback: () => { const bk = S.cur?.it?._back; if (!bk) { closeSheet(); return } S.person = bk; renderPerson() },
  prevmine: async () => { const it = S.cur.it; if (await addNew(P.mine(), { ...pick(it), note: '', by: it._back?.sim ? '' : it._back?.name || '', status: 'pendiente', rating: 0, created: Date.now() }, 'Añadido a tu lista') === true) setTimeout(refreshDetail, 500) },
  prevfam: async () => { const it = S.cur.it; if (await addNew(FAM(), { ...pick(it), note: '', by: it._back?.sim ? '' : it._back?.name || '', addedBy: S.uid, seenBy: [], created: Date.now() }, 'Añadido al grupo') === true) refreshDetail() },
  personback: () => { const c = S.person?.from; S.person = null; if (c) openItem(c.ctx, c.id); else closeSheet() },
  sagalist: () => openSagaList(),
  sagaopenl: b => { S.saga = null; openSaga(b.dataset.v, S.tab === 'grupo' ? 'fam' : 'mine') },
  sagactx: b => { S.saga.ctx = b.dataset.v; renderSaga() },
  together: () => IS_TV ? openTonight() : openTogether(),
  tonight: () => openTonight(),
  tnwho: b => { const st = tnState(), v = b.dataset.v; st.sel = st.sel.includes(v) ? st.sel.filter(x => x !== v) : [...st.sel, v]; openTonight(['tnwho', v]) },
  tntipo: b => { tnState().tipo = b.dataset.v; openTonight(['tntipo', b.dataset.v]) },
  tnkids: () => { const st = tnState(); st.kids = !st.kids; openTonight(['tnkids', 'k']) },
  tnmias: () => { const st = tnState(); st.mias = !st.mias; openTonight(['tnmias', 'm']) },
  tngo: b => tonightGo(b),
  plats: () => openPlats(),
  tvupd: () => tvCheckUpdate(true),
  solomias: b => { S.soloMias = b.checked; savePrefs(); render(); if (S.soloMias) markAvail(S.sugg) },
  sgshare: b => shareSaga(b.dataset.v === 'on'),
  keepsaga: b => keepSaga(b.dataset.id),
  envsaga: b => openSaga('e-' + b.dataset.id, 'mine'),
  copyfam: async () => { const it = S.cur.it; if (await addNew(FAM(), { ...pickL(it), by: it.by || '', addedBy: S.uid, seenBy: it.status === 'terminado' ? [S.uid] : [], created: Date.now() }, 'Añadido al grupo')) closeSheet() },
  copymine: async () => { const it = S.cur.it; if (await addNew(P.mine(), { ...pickL(it), by: it.by || '', status: (it.seenBy || []).includes(S.uid) ? 'terminado' : 'pendiente', rating: 0, created: Date.now() }, 'Guardado en tu lista')) closeSheet() },
  famview: b => { S.famView = b.dataset.v; render() },
  sintp: b => openSintPerson(b.dataset.v),
  fotoquita: async b => { if (b.dataset.v === 'grupo') { if (await ask('¿Quitar la foto del grupo?', 'Quitar') && await guardarFotoGrupo('')) openManage() } else if (await ask('¿Quitar tu foto?', 'Quitar') && await guardarMiFoto('')) openMe() },
  sintopen: () => { closeSheet(); S.famView = 'sint'; if (location.hash !== '#grupo') location.hash = '#grupo'; else render() },
  sintview: b => { const it = objOfKey(b.dataset.v); if (!it) return; S.prev = S.prev || []; const x = { ...it, note: '', by: '', id: 'p' + S.prev.length }; S.prev.push(x); openItem('prev', x.id) },
  sintadd: async b => { const it = objOfKey(b.dataset.v), id = S.sintP; if (!it) return; if (await addNew(P.mine(), { ...it, note: '', by: S.mem[id]?.alias || '', status: 'pendiente', rating: 0, created: Date.now() }, 'Añadido a tu lista') === true) setTimeout(refreshDetail, 700) },
  qrate: async b => { const x = S.qr?.[+b.closest('[data-qi]')?.dataset.qi], n = +b.dataset.v; if (!x || !n) return; if (x.ctx === 'mine' && !(await run(() => patch(P.mine(), x.it.id, { nota: n, rating: Math.round(n / 2) })))) return; await vote(x.it, n); toast(`Nota guardada: ${x.it.title} (${n}/10)`); render() },
  qopen: b => { const x = S.qr?.[+b.closest('[data-qi]')?.dataset.qi]; if (!x) return; if (x.ctx === 'mine' || x.ctx === 'fam') return openItem(x.ctx, x.it.id); S.prev = S.prev || []; const y = { ...x.it, note: '', by: '', id: 'p' + S.prev.length }; S.prev.push(y); openItem('prev', y.id) },
  fnota: b => { const r = b.closest('.rate'), i = $('form[data-form=item] input[name=nota]'); if (r && i) i.value = r.dataset.cur || '0' },
  qskip: b => { const x = S.qr?.[+b.closest('[data-qi]')?.dataset.qi]; if (!x) return; (S.qskip ??= new Set()).add(x.k); render() },
  otherpick: b => { watchOther(b.dataset.v); render() },
  othermine: async () => { const it = S.cur.it; if (await addNew(P.mine(), { ...pickL(it), note: '', by: who(S.otherId), status: 'pendiente', rating: 0, created: Date.now() }, 'Guardado en tu lista')) closeSheet() },
  otherfam: async () => { const it = S.cur.it; if (await addNew(FAM(), { ...pickL(it), note: '', by: who(S.otherId), addedBy: S.uid, seenBy: [], created: Date.now() }, 'Añadido al grupo')) closeSheet() },
  stats: () => openStats(),
  home: () => { if (location.hash !== '#mi-lista') location.hash = '#mi-lista'; else { S.tab = 'mi-lista'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }) } },
  usage: () => openUsage(),
  delacct: () => openDeleteAccount(),
  relogin: () => showLogin(),
  admin: () => openAdmin(),
  admtab: b => { S.adm.tab = b.dataset.v; renderAdmin() },
  admadd: async b => {
    const g = b.dataset.g, sel = $(`#sheet select[data-g="${CSS.escape(g)}"]`), uid = sel?.value; if (!uid) { toast('Elige a quién añadir'); return }
    const u = S.adm.users.get(uid), gn = S.adm.groups.get(g)?.nombre || 'el grupo';
    if (!await ask(`¿Añadir a ${u.alias} a «${gn}»? Verá su lista común y el grupo le aparecerá al abrir la app. Su lista personal sigue privada.`, 'Añadir')) return;
    if (await run(async () => {
      await F.setDoc(D('grupos', g, 'miembros', uid), { alias: u.alias, publico: false, unido: Date.now() });
      if (u.perfil !== false) try { await F.updateDoc(D('perfiles', uid), { grupos: F.arrayUnion(g) }) } catch (e) { if (e?.code !== 'not-found') throw e }
    }, `${u.alias} está en «${gn}»`)) await loadAdmin();
  },
  admaddp: async b => {
    const uid = b.dataset.u, g = $(`#sheet select[data-u="${CSS.escape(uid)}"]`)?.value; if (!g) { toast('Elige un grupo'); return }
    const u = S.adm.users.get(uid), gn = S.adm.groups.get(g)?.nombre || 'el grupo';
    if (!await ask(`¿Añadir a ${u.alias} a «${gn}»? La próxima vez que abra la app entrará directamente en el grupo (solo tendrá que confirmar su nombre).`, 'Añadir')) return;
    if (await run(async () => {
      await F.setDoc(D('grupos', g, 'miembros', uid), { alias: String(u.alias || 'Sin nombre').slice(0, 40), publico: false, unido: Date.now() });
      await F.setDoc(D('pendientes', uid), { grupos: F.arrayUnion(g) }, { merge: true });
      try { await F.updateDoc(D('perfiles', uid), { grupos: F.arrayUnion(g) }) } catch (e) { if (e?.code !== 'not-found') console.warn(e) }
    }, `${u.alias} añadido a «${gn}»`)) await loadAdmin();
  },
  admdropp: async b => {
    const uid = b.dataset.u, u = S.adm.users.get(uid);
    if (!await ask(`¿Quitar a ${u?.alias || 'esta persona'} de la lista de personas sin grupo? Si vuelve a entrar sin grupo, aparecerá otra vez.`, 'Quitar')) return;
    if (await run(() => F.deleteDoc(D('pendientes', uid)), 'Quitado de la lista')) await loadAdmin();
  },
  admrm: async b => {
    const g = b.dataset.g, uid = b.dataset.u, u = S.adm.users.get(uid), gn = S.adm.groups.get(g)?.nombre || 'el grupo';
    if (!await ask(`¿Sacar a ${u?.alias || 'esta persona'} de «${gn}»? Dejará de ver su lista común. Lo que añadió al grupo se queda.`, 'Sacar', true)) return;
    if (await run(() => del(['grupos', g, 'miembros'], uid), 'Fuera de «' + gn + '»')) await loadAdmin();
  },
  groups: () => openGroups(),
  buscable: async b => { const on = b.checked; if (await run(() => F.setDoc(D('perfiles', S.uid), { buscable: on }, { merge: true }), on ? 'Te pueden encontrar por tu correo' : 'Ya no te encontrarán por tu correo')) { S.perfil.buscable = on; syncDirectory() } },
  agrupar: () => { S.agrupar = !S.agrupar; savePrefs(); render(); if (S.agrupar) { loadCols(); loadBookSeries() } toast(S.agrupar ? 'Sagas agrupadas' : 'Sagas sin agrupar') },
  saga: b => openSaga(b.dataset.v, b.dataset.ctx),
  sagaorder: b => { S.saga.order = b.dataset.v; renderSaga() },
  sagafalta: () => { S.saga.falta = !S.saga.falta; renderSaga() },
  sagaopen: b => openItem(S.saga.ctx, b.dataset.v),
  sagaadd: b => sagaAdd([b.dataset.v]),
  sgedit: () => { S.saga.edit = true; S.saga.q = ''; renderSaga() },
  sgcover: b => setSagaCover(b.dataset.v),
  sgdone: () => { S.saga.edit = false; S.saga.q = ''; renderSaga() },
  sgcustom: () => customizeSaga(),
  sgmove: b => moveEntry(+b.dataset.v, +b.dataset.d),
  sgdrop: b => dropEntry(+b.dataset.v),
  sgpick: b => addEntry(S.sgRes[+b.dataset.v]),
  sgdel: () => deleteSaga(),
  tosaga: () => openToSaga(),
  tosagapick: b => putInSaga(b.dataset.v),
  sagaaddall: () => sagaAdd(null),
  mergedups: b => mergeDups(b.dataset.v),
  managegroup: () => openManage(),
  setgroup: b => { setGroup(b.dataset.v); closeSheet(); toast('Ahora estás en «' + gName(b.dataset.v) + '»') },
  leavegroup: () => leaveGroup(),
  renewcode: () => renewCode(),
  acceptinvite: () => acceptCode(S.pendingInvite),
  makeadmin: async b => { const id = b.dataset.v; if (!await ask(`¿Hacer administrador a ${who(id)}? Tú dejarás de serlo.`, 'Hacer administrador')) return; if (await run(() => patch('grupos', S.g, { admin: id }), 'Ahora administra ' + who(id))) { S.groups[S.g].doc.admin = id; openManage() } },
  kick: async b => { const id = b.dataset.v; if (!await ask(`¿Sacar a ${who(id)} de «${gName(S.g)}»?`, 'Sacar', true)) return; if (await run(() => del(['grupos', S.g, 'miembros'], id), 'Fuera del grupo')) { delete S.mem[id]; openManage() } },
  shareapp: () => openShareList(),
  zoom: () => openZoom(),
  unzoom: () => closeZoom(),
  sgno: b => hideSugg(S.sugg[+b.dataset.id]),
  sgseen: b => openSeen(S.sugg[+b.dataset.id]),
  sgrate: b => saveSeen(+b.dataset.v),
  sghidden: () => openHidden(),
  unhide: async b => { const id = b.dataset.v; if (await run(() => del(HID(), id), 'Recuperada')) { delete S.hidden[id]; openHidden() } },
  sharelist: b => setShare(b.dataset.v === 'on'),
  savesugg: async () => { const it = S.cur.it; if (await addNew(P.mine(), { ...pick(it), note: '', by: 'Sugerencias', status: 'pendiente', rating: 0, created: Date.now() }, 'Guardado en tu lista')) closeSheet() },
  suggfam: async () => { const it = S.cur.it; if (await addNew(FAM(), { ...pick(it), note: '', by: 'Sugerencias', addedBy: S.uid, seenBy: [], created: Date.now() }, 'Añadido al grupo')) closeSheet() },
  edit: () => { if (S.cur.ctx === 'fam' && !famMine(S.cur.it)) return; openForm(S.cur.it, S.cur.ctx) },
  trailer: () => { const t = S.cur?.it && trailerOf(S.cur.it); if (t) playVideo(t.key, t.es ? 'Tráiler' : 'Tráiler (en inglés)') },
  clip: b => playVideo(b.dataset.v, b.dataset.t || 'Clip'),
  vidclose: () => closeVideo(),
  vtap: () => { const box = $('#shv .vbox'); if (!box) return; if (box.classList.contains('ui')) { box.classList.remove('ui'); clearTimeout(VP.hideT) } else vShowUI() },
  vpp: () => { const playing = VP.st === 1 || VP.st === 3; vCmd(playing ? 'pauseVideo' : 'playVideo'); VP.st = playing ? 2 : 3; vPaint(); vShowUI(playing ? 6e4 : 3000);
    if (!playing) { clearTimeout(VP.tryT); VP.tryT = setTimeout(() => { if (VP.st !== 1) $('#shv .vbox')?.classList.add('native') }, 2500) } },
  vmute: () => { vCmd(VP.muted ? 'unMute' : 'mute'); VP.muted = !VP.muted; vPaint(); vShowUI() },
  vfs: () => { vFull(!(document.fullscreenElement || $('#shv')?.classList.contains('vfs'))).then(() => setTimeout(vFit, 50)); vShowUI() },
  hscroll: b => { const el = b.parentElement.querySelector(':scope > .hsc'); if (el) el.scrollBy({ left: +b.dataset.v * Math.max(160, el.clientWidth * .8), behavior: 'smooth' }) },
  del: async b => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Seguro? Toca otra vez'; return }
    const { ctx, id } = S.cur; if (ctx === 'fam' && !famMine(S.cur.it) && !famAdmin()) return; if (await run(() => del(ctx === 'fam' ? FAM() : P.mine(), id), 'Borrado')) closeSheet()
  }
};
let downOnBack = false;
document.addEventListener('pointerdown', e => { downOnBack = e.target.id === 'sheet' }, true);
document.addEventListener('click', e => { if (e.target.id === 'sheet') { if (downOnBack) requestClose(); downOnBack = false; return } const b = e.target.closest('[data-act]'); if (b && A[b.dataset.act]) { if (b.tagName !== 'INPUT') e.preventDefault(); A[b.dataset.act](b) } });
document.addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault(); ({ item: saveItem, send: sendItem, name: saveName, welcome: x => welcome(x, e.submitter?.value), delacct: x => deleteAccount(x), sgname: renameSaga, newsaga: newSaga, finduser: findUser, together, plats: savePlats, comment: sendComment, newgroup: newGroup, joincode: joinCodeForm, renamegroup: renameGroup, email: emailAuth, import: analyzeImport, doimport: doImport })[f.dataset.form]?.(f) });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'status') { S.status = t.value; savePrefs(); render() }
  if (t.id === 'orden') { S.orden = ORDENES[t.value] ? t.value : 'recientes'; savePrefs(); render() }
  if (t.dataset?.imp === 'inc') { S.imp.rows[+t.dataset.i].inc = t.checked; renderImport() }
  if (t.dataset?.imp === 'kind') { impKind(+t.dataset.i, t.value) }
  if (S.sheet === 'import' && t.name === 'file' && t.files?.[0]) { const fr = new FileReader(); fr.onload = () => { const ta = $('form[data-form=import] textarea'); if (ta) ta.value = String(fr.result || '') }; fr.readAsText(t.files[0]) }
  if (S.form && t.name === 'kind') { S.form.kind = t.value; S.form.ref = null; S.form.poster = ''; $('#clab').textContent = K[t.value].c; $('#clipsl').hidden = t.value === 'libro'; $('#linked').textContent = ''; liveSearch() }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.closest?.('#shb form') && !t.closest('form.comf')) S.dirty = true;
  if (t.id === 'q') { S.q = t.value; render() }
  else if (t.id === 'sgq') { onSagaQuery(t.value) }
  else if (S.form && t.name === 'title') { if (S.form.ref && t.value !== S.form.picked) { S.form.ref = null; S.form.poster = ''; $('#linked').textContent = '' } liveSearch() }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) requestClose() });
function route() { const OLD = { '#familia': '#grupo', '#recibidas': '#recomendaciones' }; if (OLD[location.hash]) { history.replaceState(null, '', location.pathname + location.search + OLD[location.hash]) } const h = location.hash.slice(1); S.tab = TABS.includes(h) ? h : 'mi-lista'; render(); window.scrollTo(0, 0); autoDiscover() }
addEventListener('hashchange', route);

/* ---------- arranque ---------- */
let unsubs = [];
function stopSubs() { unsubs.forEach(u => u()); unsubs = []; S.otherUnsub?.(); S.otherUnsub = null; S.otherId = null; S.statsSent = ''; refreshed = false; curSubs.forEach(u => u()); curSubs = []; Object.keys(gsubs).forEach(g => { gsubs[g].forEach(u => u()); delete gsubs[g] }); S.mySagas = []; S.gSagas = []; indexMySagas(); Object.assign(S, { perfil: null, g: null, groups: {}, gv: {}, legacyMem: {}, mineOk: false, fichasOk: false, mineAny: false, fichasAny: false, hidden: {}, mine: [], fam: [], inbox: [], sent: [], mem: {}, fichas: {}, sugg: [], loaded: false, discovered: false }) }
function startApp() {
  if (S.inviteNew) { S.inviteNew = false; setTimeout(() => openInvite(true), 400) }
  $('#gate').hidden = true; $('#app').hidden = false; route();
  if (wantT()) setTimeout(openShared, 700);
  const list = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
  const err = e => { console.warn(e); note(e?.code === 'permission-denied' ? 'No tienes acceso a estos datos.' : 'No se pudieron cargar algunos datos.') };
  const C = (...p) => F.collection(db, ...p);
  unsubs.push(
    F.onSnapshot(D('perfiles', S.uid), s => { if (!s.exists()) return; S.perfil = s.data(); syncGroups() }, err),
    F.onSnapshot(C(...P.mine()), s => { S.mine = list(s); S.loaded = true; if (!s.metadata.fromCache || S.wantOnb) setTimeout(maybeOnboard, 1200); render(); S.mineAny = true; autoDiscover(); loadCols(); setTimeout(loadBookSeries, 2500); if (!s.metadata.fromCache) { S.mineOk = true; if (S.fichasOk) { refreshStale(); setTimeout(bgSweep, 2500) } queueStats() } }, err),
    F.onSnapshot(C('fichas'), s => { S.fichas = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); S.fichasAny = true; autoDiscover(); if (!s.metadata.fromCache) { S.fichasOk = true; if (S.mineOk) refreshStale() } render(); refreshDetail(); if (S.mineOk) setTimeout(bgSweep, 2500) }, err),
    F.onSnapshot(F.query(C('envios'), F.where('to', '==', S.uid)), s => { S.inbox = list(s); render() }, err),
    F.onSnapshot(F.query(C('envios'), F.where('from', '==', S.uid)), s => { S.sent = list(s); render(); queueStats() }, err),
    F.onSnapshot(C(...SGP()), s => { S.mySagas = s.docs.map(d => ({ id: d.id, ...d.data() })); indexMySagas(); render(); if (S.sheet === 'saga' && !S.saga?.edit) renderSaga() }, err),
    F.onSnapshot(C(...HID()), s => { S.hidden = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); if (S.tab === 'descubrir') render() }, err)
  );
  syncGroups();
  checkInviteLink();
  setTimeout(syncDirectory, 3000);
}
/* ---------- grupos ---------- */
const gsubs = {}; let curSubs = [];
const newCode = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('') };
function syncGroups() {
  const gs = S.perfil?.grupos || [];
  for (const g of Object.keys(gsubs)) if (g !== '__legacy' && !gs.includes(g)) { gsubs[g].forEach(u => u()); delete gsubs[g]; delete S.groups[g] }
  for (const g of gs) if (!gsubs[g]) {
    S.groups[g] = S.groups[g] || { doc: null, mem: {} };
    const gone = e => { if (e?.code === 'permission-denied') dropGroup(g) };
    gsubs[g] = [
      F.onSnapshot(D('grupos', g), s => { S.groups[g].doc = s.exists() ? s.data() : null; if (s.exists()) { gCache(g, s.data().nombre); ensureInvite(g) } render() }, gone),
      F.onSnapshot(F.collection(db, 'grupos', g, 'miembros'), s => {
        S.groups[g].mem = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
        if (!s.metadata.fromCache && !S.groups[g].mem[S.uid]) { dropGroup(g); return }
        if (S.groups[g].mem[S.uid] && !S.groups[g].vchk) { S.groups[g].vchk = true; F.getDoc(D('grupos', g, 'votos', S.uid)).then(v => { if (!v.exists()) return F.setDoc(D('grupos', g, 'votos', S.uid), { notas: S.perfil?.notas || {} }) }).catch(e => console.warn(e)) }
        if (g === S.g) S.mem = S.groups[g].mem; render();
        fotoSync(g);
      }, gone)
    ];
  }
  // Quien aún no se ha pasado a la versión nueva sigue en el grupo antiguo: sus nombres y votos cuentan en «Familia».
  if (gs.some(isLegacy) && !gsubs.__legacy) gsubs.__legacy = [F.onSnapshot(F.collection(db, 'miembros'), s => { S.legacyMem = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); render() }, e => console.warn(e))];
  const want = gs.includes(S.g) ? S.g : (gs.includes(S.perfil?.actual) ? S.perfil.actual : gs[0]);
  if (want !== S.g || !curSubs.length) setGroup(want, true);
  render();
}
function setGroup(g, quiet) {
  curSubs.forEach(u => u()); curSubs = [];
  S.g = g || null; S.fam = []; S.gv = {}; S.gSagas = []; S.coms = []; S.reac = []; S.comReply = null; S.comPick = null; indexMySagas(); S.mem = S.groups[g]?.mem || {}; S.otherUnsub?.(); S.otherUnsub = null; S.otherId = null; S.other = [];
  S.discovered = false; S.sugg = [];
  if (!g) { render(); return }
  const list = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
  curSubs.push(
    F.onSnapshot(F.collection(db, ...FAM()), s => { if (S.g === g) { S.fam = list(s); render(); loadCols(); setTimeout(loadBookSeries, 2500) } }, e => console.warn(e)),
    F.onSnapshot(F.collection(db, 'grupos', g, 'comentarios'), s => { if (S.g === g) { S.comsOff = false; S.coms = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.creado || 0) - (b.creado || 0)); render(); refreshComments() } }, e => { console.warn(e); S.comsOff = true }),
    F.onSnapshot(F.collection(db, 'grupos', g, 'reacciones'), s => { if (S.g === g) { S.reac = s.docs.map(d => ({ id: d.id, ...d.data() })); refreshComments() } }, e => console.warn(e)),
    F.onSnapshot(F.collection(db, 'grupos', g, 'sagas'), s => { if (S.g === g) { S.gSagas = s.docs.map(d => ({ id: d.id, ...d.data() })); indexMySagas(); render(); if (S.sheet === 'saga' && S.saga?.key.startsWith('gs-') && !S.saga.edit) renderSaga(); if (S.sheet === 'sagalist') openSagaList() } }, e => console.warn(e)),
    F.onSnapshot(F.collection(db, 'grupos', g, 'votos'), s => { if (S.g === g) { S.gv = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); render(); refreshDetail() } }, e => console.warn(e))
  );
  if (!quiet || S.perfil?.actual !== g) F.setDoc(D('perfiles', S.uid), { actual: g }, { merge: true }).catch(() => { });
  render(); autoDiscover();
}
// Si me han sacado del grupo (o ya no existe), lo quito de mi perfil.
async function dropGroup(g) {
  if (!S.perfil?.grupos?.includes(g)) return;
  const gs = S.perfil.grupos.filter(x => x !== g), vis = (S.perfil.visibleEn || []).filter(x => x !== g);
  S.perfil = { ...S.perfil, grupos: gs, visibleEn: vis, actual: S.perfil.actual === g ? (gs[0] || '') : S.perfil.actual };
  try { await F.setDoc(D('perfiles', S.uid), { grupos: gs, visibleEn: vis, actual: S.perfil.actual }, { merge: true }) } catch (e) { }
  if (S.g === g) toast('Ya no estás en «' + gName(g) + '»');
  syncGroups();
}
// El administrador se asegura de que el enlace de invitación vigente funcione.
async function ensureInvite(g) {
  const d = S.groups[g]?.doc; if (!d || d.admin !== S.uid || S.groups[g].invOk === d.codigo) return;
  try { const s = await F.getDoc(D('invitaciones', d.codigo)); if (!s.exists()) await F.setDoc(D('invitaciones', d.codigo), { g, nombre: d.nombre }); S.groups[g].invOk = d.codigo } catch (e) { console.warn(e) }
}
const codeFrom = v => { const t = String(v || '').trim(); const m = t.match(/[?&]c=([\w-]+)/); return (m ? m[1] : t).replace(/[^\w-]/g, '') };
async function joinByCode(code, alias) {
  const s = await F.getDoc(D('invitaciones', code));
  if (!s.exists()) throw { code: 'no-invite' };
  const { g, nombre } = s.data(), notas = S.perfil?.notas || {};
  if (S.perfil?.grupos?.includes(g)) return { g, nombre, ya: true };
  await F.setDoc(D('grupos', g, 'miembros', S.uid), { alias, publico: false, unido: Date.now(), codigo: code });
  const gs = [...new Set([...(S.perfil?.grupos || []), g])];
  await F.setDoc(D('perfiles', S.uid), S.perfil ? { grupos: gs, actual: g } : { alias, grupos: gs, actual: g, visibleEn: [], notas: {}, creado: Date.now() }, { merge: true });
  await F.setDoc(D('grupos', g, 'votos', S.uid), { notas }).catch(e => console.warn(e));
  return { g, nombre };
}
// Invitar al grupo: enlace por WhatsApp, compartir o copiar. Sale sola al crear un grupo.
const inviteText = n => `Te invito a «${n}» en Recomendados, para recomendarnos libros, series y películas 👉 `;
function openInvite(nuevo) {
  const d = S.groups[S.g]?.doc || {}, n = gName(S.g), link = linkFor(d.codigo);
  if (!d.codigo) { openManage(); return }
  openSheet(`<h2 style="padding-right:40px">${nuevo ? `Tu grupo «${esc(n)}» está listo 🎉` : `Invita a «${esc(n)}»`}</h2>
  <p>${nuevo ? 'Ahora invita a los tuyos: ' : ''}quien abra este enlace entra directamente en el grupo. Veréis la lista común y podréis enviaros recomendaciones.</p>
  <div class="acts invacts"><a class="btnlink pri" href="https://wa.me/?text=${enc(inviteText(n) + link)}" target="_blank" rel="noopener">💬 Invitar por WhatsApp</a>${CAN_SYS_SHARE ? `<button data-act="shareinv" data-v="${esc(link)}">Compartir…</button>` : ''}<button data-act="copy" data-v="${esc(link)}">Copiar enlace</button></div>
  <p class="mut small">Puedes volver a invitar cuando quieras desde «Gestionar e invitar», en la pestaña del grupo.</p>
  ${nuevo ? '<div class="acts"><button class="ghost" data-act="close">Ahora no</button></div>' : ''}`, 'invitenew');
}
async function createGroup(nombre, alias) {
  const g = 'g' + nid(), code = newCode(), now = Date.now(), b = F.writeBatch(db);
  b.set(D('grupos', g), { nombre, admin: S.uid, codigo: code, creado: now });
  b.set(D('grupos', g, 'miembros', S.uid), { alias, publico: false, unido: now });
  b.set(D('invitaciones', code), { g, nombre });
  await b.commit();
  S.groups[g] = { doc: { nombre, admin: S.uid, codigo: code, creado: now }, mem: { [S.uid]: { alias, publico: false, unido: now } } };
  const gs = [...new Set([...(S.perfil?.grupos || []), g])];
  await F.setDoc(D('perfiles', S.uid), S.perfil ? { grupos: gs, actual: g } : { alias, grupos: gs, actual: g, visibleEn: [], notas: {}, creado: now }, { merge: true });
  await F.setDoc(D('grupos', g, 'votos', S.uid), { notas: S.perfil?.notas || {} }).catch(e => console.warn(e));
  return g;
}
// Paso del grupo antiguo al nuevo sistema: se convierte en el grupo «Familia», sin perder nada.
async function migrateLegacy() {
  let m; try { const s = await F.getDoc(D('miembros', S.uid)); if (!s.exists()) return null; m = s.data() } catch (e) { return null }
  if (!m?.codigo) return null;
  const g = 'legado-' + m.codigo, now = Date.now(), notas = {};
  try { const fs = await F.getDocs(F.collection(db, 'fichas')); fs.docs.forEach(d => { const v = voteOf(d.data(), S.uid); if (v > 0) notas[d.id] = v }) } catch (e) { }
  const mem = { alias: m.alias || 'Yo', publico: !!m.publico, unido: now };
  let inside = false; try { inside = (await F.getDoc(D('grupos', g, 'miembros', S.uid))).exists() } catch (e) { }
  if (!inside) {
    try { await F.setDoc(D('grupos', g, 'miembros', S.uid), mem) }
    catch (e) {
      // El grupo aún no existe: lo crea quien llega primero, con quien fundó el grupo antiguo como administrador.
      const all = (await F.getDocs(F.collection(db, 'miembros'))).docs.map(d => ({ id: d.id, ...d.data() })).filter(x => x.codigo === m.codigo).sort((a, b) => (a.creado || 0) - (b.creado || 0));
      const admin = all[0]?.id || S.uid, code = newCode(), b = F.writeBatch(db);
      b.set(D('grupos', g), { nombre: 'Familia', admin, codigo: code, creado: now, legado: m.codigo });
      b.set(D('grupos', g, 'miembros', S.uid), mem);
      if (admin === S.uid) b.set(D('invitaciones', code), { g, nombre: 'Familia' });
      await b.commit();
    }
  }
  const p = { alias: mem.alias, grupos: [g], actual: g, visibleEn: m.publico ? [g] : [], notas, creado: now };
  await F.setDoc(D('perfiles', S.uid), p);
  await F.setDoc(D('grupos', g, 'votos', S.uid), { notas }).catch(e => console.warn(e));
  return p;
}
// Quien entra y aún no está en ningún grupo queda apuntado en «pendientes» (solo lo ven esa persona y quien administra la app),
// para que se le pueda meter en un grupo. Si ya se le ha metido, al entrar solo tiene que confirmar su nombre.
function notePending() {
  if (S.pendNoted || !S.uid) return; S.pendNoted = true;
  const u = auth.currentUser, nombre = (S.perfil?.alias || u?.displayName || (u?.email || '').split('@')[0] || 'Sin nombre').slice(0, 60);
  F.setDoc(D('pendientes', S.uid), { nombre, email: (u?.email || '').slice(0, 200), creado: Date.now() }, { merge: true }).catch(e => console.warn(e));
}
const dropPending = () => { if (S.uid) F.deleteDoc(D('pendientes', S.uid)).catch(() => { }) };
function showPendingWelcome(err) {
  const P = S.pend, name = S.perfil?.alias || auth.currentUser?.displayName?.split(' ')[0] || P.nombre || '';
  const ns = P.gnames.map(n => '«' + esc(n) + '»').join(', ');
  gate(`<h2>Te han añadido a ${ns}</h2><p class="mut">Verás su lista común y podréis enviaros recomendaciones. Tu lista personal es privada salvo que decidas compartirla.</p>
  <form data-form="welcome"><label>Tu nombre<input name="alias" maxlength="40" required value="${esc(name)}"></label>
  <button class="pri wide" type="submit" name="go" value="pend">Entrar</button></form>${err ? `<p class="err">${esc(err)}</p>` : ''}
  <button class="ghost sm" data-act="logout">Usar otra cuenta</button>`);
}
async function enterPending(alias) {
  const gs = S.pend.grupos, now = Date.now();
  await Promise.all(gs.map(g => F.updateDoc(D('grupos', g, 'miembros', S.uid), { alias }).catch(e => console.warn(e))));
  const all = [...new Set([...(S.perfil?.grupos || []), ...gs])];
  await F.setDoc(D('perfiles', S.uid), S.perfil ? { alias, grupos: all, actual: gs[0] } : { alias, grupos: all, actual: gs[0], visibleEn: [], notas: {}, creado: now }, { merge: true });
  S.pend = null; dropPending();
}
function showWelcome(err, busy) {
  notePending();
  if (S.pend) { showPendingWelcome(err); return }
  let code = ''; try { code = new URLSearchParams(location.search).get('c') || '' } catch (e) { }
  const name = S.perfil?.alias || auth.currentUser?.displayName?.split(' ')[0] || '';
  gate(`<h2>Bienvenido a Recomendados</h2><p class="mut">Cada grupo (familia, amigos, trabajo…) tiene su lista común y comparte recomendaciones. Puedes estar en varios.</p>
  <form data-form="welcome"><label>Tu nombre<input name="alias" maxlength="40" required value="${esc(name)}"></label>
  <label>Código o enlace de invitación${code ? '' : ' (si te han pasado uno)'}<input name="code" maxlength="300" autocomplete="off" value="${esc(code)}"></label>
  <button class="pri wide" type="submit" name="go" value="join">Unirme al grupo</button>
  <p class="mut small" style="margin-top:14px">¿No tienes invitación? Crea tu propio grupo y luego invita a quien quieras.</p>
  <label>Nombre del grupo<input name="nombre" maxlength="60" placeholder="Familia, Amigos, Trabajo…"></label>
  <button class="wide" type="submit" name="go" value="create">Crear un grupo</button></form>${err ? `<p class="err">${esc(err)}</p>` : ''}
  <button class="ghost sm" data-act="logout">Usar otra cuenta</button>`);
}
async function welcome(f, go) {
  const d = new FormData(f), alias = String(d.get('alias') || '').trim(), code = codeFrom(d.get('code')), nombre = String(d.get('nombre') || '').trim();
  if (!alias) return;
  if (go === 'pend') { f.querySelectorAll('button').forEach(b => b.disabled = true); try { await enterPending(alias); await enterApp() } catch (e) { console.warn(e); showWelcome('No se pudo completar. Revisa la conexión.') } return }
  if (go === 'create' && !nombre) { showWelcome('Pon un nombre al grupo.'); return }
  if (go !== 'create' && !code) { showWelcome('Pega el código o el enlace de invitación, o crea tu propio grupo.'); return }
  f.querySelectorAll('button').forEach(b => b.disabled = true);
  try {
    if (go === 'create') { await createGroup(nombre, alias); S.inviteNew = true } else await joinByCode(code, alias);
    dropPending(); clearInviteParam(); await enterApp();
  } catch (e) { console.warn(e); showWelcome(e?.code === 'no-invite' ? 'Ese enlace de invitación no existe o ya no vale. Pide uno nuevo.' : e?.code === 'permission-denied' ? 'Ese enlace de invitación ya no vale. Pide uno nuevo.' : 'No se pudo completar. Revisa la conexión.') }
}
const clearInviteParam = () => { try { const u = new URL(location.href); if (u.searchParams.has('c')) { u.searchParams.delete('c'); history.replaceState(history.state, '', u.pathname + u.search + u.hash) } localStorage.removeItem('rec.code') } catch (e) { } };
async function enterApp() {
  let p = null;
  try { const s = await F.getDoc(D('perfiles', S.uid)); if (s.exists()) p = s.data() } catch (e) { }
  if (!p) try { p = await migrateLegacy() } catch (e) { console.warn(e) }
  if (!p || !(p.grupos || []).length) {
    S.perfil = p; S.pend = null;
    // ¿Le ha metido ya en un grupo quien administra la app?
    try {
      const s = await F.getDoc(D('pendientes', S.uid)), gs = s.exists() ? (s.data().grupos || []) : [];
      const ok = (await Promise.all(gs.map(g => F.getDoc(D('grupos', g)).then(x => x.exists() ? { g, n: x.data().nombre } : null).catch(() => null)))).filter(Boolean);
      if (ok.length) S.pend = { nombre: s.data().nombre, grupos: ok.map(x => x.g), gnames: ok.map(x => x.n) };
    } catch (e) { console.warn(e) }
    showWelcome(); return
  }
  S.perfil = p; startApp();
}
// Enlace de invitación abierto ya dentro de la app
async function checkInviteLink() {
  let code = ''; try { code = codeFrom(new URLSearchParams(location.search).get('c')) } catch (e) { }
  if (!code) return;
  try {
    const s = await F.getDoc(D('invitaciones', code));
    if (!s.exists()) { clearInviteParam(); if (!S.perfil?.grupos?.some(isLegacy) || !/^familia-/.test(code)) toast('Ese enlace de invitación ya no vale'); return }
    const { g, nombre } = s.data(); clearInviteParam();
    if (S.perfil?.grupos?.includes(g)) { if (S.g !== g) setGroup(g); return }
    S.pendingInvite = code;
    openSheet(`<h2 style="padding-right:40px">Te han invitado a «${esc(nombre)}»</h2><p class="mut">Verás su lista común y podréis enviaros recomendaciones. Tu lista personal sigue siendo privada salvo que decidas compartirla.</p>
    <div class="acts"><button class="pri" data-act="acceptinvite">Unirme</button><button data-act="close">Ahora no</button></div>`, 'invite');
  } catch (e) { console.warn(e) }
}
function openGroups() {
  const gs = S.perfil?.grupos || [];
  openSheet(`<h2 style="padding-right:40px">Tus grupos</h2>
  <div class="glist">${gs.map(g => { const d = S.groups[g]?.doc, n = Object.keys(S.groups[g]?.mem || {}).length; const t = n + (isLegacy(g) ? Object.keys(S.legacyMem || {}).filter(id => !S.groups[g]?.mem?.[id]).length : 0); return `<button class="gitem" data-act="setgroup" data-v="${esc(g)}" aria-pressed="${g === S.g}">${gAvatar(g)}<b>${esc(gName(g))}</b><span>${t} miembro${t === 1 ? '' : 's'}${d?.admin === S.uid ? ' · lo administras' : ''}</span>${g === S.g ? '<i>✓</i>' : ''}</button>` }).join('')}</div>
  <div class="acts"><button data-act="managegroup">Gestionar «${esc(gName(S.g))}» e invitar</button><button data-act="stats">📊 Estadísticas de «${esc(gName(S.g))}»</button></div>
  <h3 class="sth">Crear un grupo</h3>
  <form data-form="newgroup"><label>Nombre<input name="nombre" maxlength="60" required placeholder="Amigos, Trabajo…"></label><button class="pri" type="submit">Crear grupo</button></form>
  <h3 class="sth">Unirte con una invitación</h3>
  <form data-form="joincode"><label>Código o enlace<input name="code" maxlength="300" required autocomplete="off"></label><button type="submit">Unirme</button></form>`, 'groups');
}
function openManage() {
  const g = S.g, d = S.groups[g]?.doc || {}, adm = d.admin === S.uid, link = linkFor(d.codigo);
  const old = isLegacy(g) ? Object.entries(S.legacyMem || {}).filter(([id]) => !S.mem[id]) : [];
  const mem = Object.entries(S.mem).sort((a, b) => (b[0] === d.admin) - (a[0] === d.admin) || (a[1].alias || '').localeCompare(b[1].alias || ''));
  openSheet(`<h2 style="padding-right:40px">${esc(gName(g))}</h2>
  ${adm ? fotoEd('grupo', !!gFoto(g), gAvatar(g, true), 'Sale junto al nombre del grupo. Solo la cambia quien lo administra.') : ''}
  ${adm ? `<form data-form="renamegroup"><label>Nombre del grupo<input name="nombre" maxlength="60" required value="${esc(d.nombre || '')}"></label><button class="sm" type="submit">Cambiar nombre</button></form>` : ''}
  <div class="invite"><b>Invitar a alguien</b><p class="mut small">Pásale este enlace. Entrará con su cuenta y se unirá a «${esc(gName(g))}».</p>${d.codigo ? `<code>${esc(link)}</code>
  <div class="acts"><button class="sm" data-act="copy" data-v="${esc(link)}">Copiar enlace</button>${CAN_SYS_SHARE ? `<button class="sm" data-act="share" data-v="${esc(link)}">Compartir…</button>` : ''}${adm ? '<button class="sm ghost" data-act="renewcode">Renovar enlace</button>' : ''}</div>${adm ? '<p class="mut small">«Renovar enlace» anula el anterior: úsalo si se ha compartido con quien no debía.</p>' : ''}` : '<p class="mut">Cargando…</p>'}</div>
  <h3 class="sth">Miembros (${mem.length + old.length})</h3>
  <ul class="mlist">${mem.map(([id, m]) => `<li><span class="mwho">${avatar(id, m.alias)}<b>${esc(m.alias || 'alguien')}</b>${id === S.uid ? ' (tú)' : ''}${id === d.admin ? ' <em class="adm">admin</em>' : ''}${m.publico ? ' <span class="mut small">· comparte su lista</span>' : ''}</span>${adm && id !== S.uid ? `<span class="acts"><button class="sm ghost" data-act="makeadmin" data-v="${esc(id)}">Hacer admin</button><button class="sm danger" data-act="kick" data-v="${esc(id)}">Sacar</button></span>` : ''}</li>`).join('')}${old.map(([id, m]) => `<li><span><b>${esc(m.alias || 'alguien')}</b> <span class="mut small">· aún no ha abierto la versión nueva; entrará solo al abrirla</span></span></li>`).join('')}</ul>
  <button class="ghost sm" data-act="leavegroup">Salir de «${esc(gName(g))}»</button>`, 'manage');
}
async function leaveGroup() {
  const g = S.g, d = S.groups[g]?.doc || {}, others = Object.keys(S.mem).filter(id => id !== S.uid);
  if (d.admin === S.uid && others.length) { toast('Antes de salir, haz administrador a otra persona.'); return }
  if (!await ask(`¿Salir de «${gName(g)}»? Dejarás de ver su lista común. Para volver necesitarás una invitación nueva.`, 'Salir', true)) return;
  const gs = (S.perfil.grupos || []).filter(x => x !== g), vis = (S.perfil.visibleEn || []).filter(x => x !== g);
  const ok = await run(async () => {
    await F.setDoc(D('perfiles', S.uid), { grupos: gs, visibleEn: vis, actual: gs[0] || '' }, { merge: true });
    await del(['grupos', g, 'miembros'], S.uid);
  }, 'Has salido de «' + gName(g) + '»');
  if (!ok) return; closeSheet();
  if (!gs.length) { stopSubs(); S.perfil = { ...S.perfil, grupos: [] }; showWelcome() }
}
async function renewCode() {
  const g = S.g, d = S.groups[g]?.doc; if (!d) return;
  if (!await ask('El enlace actual dejará de funcionar. ¿Crear uno nuevo?', 'Crear enlace nuevo')) return;
  const code = newCode(), b = F.writeBatch(db);
  b.update(D('grupos', g), { codigo: code }); b.set(D('invitaciones', code), { g, nombre: d.nombre });
  let old = false; try { old = (await F.getDoc(D('invitaciones', d.codigo))).exists() } catch (e) { }
  if (old) b.delete(D('invitaciones', d.codigo));
  if (await run(() => b.commit(), 'Enlace renovado')) { S.groups[g].doc = { ...d, codigo: code }; S.groups[g].invOk = code; openManage() }
}
async function renameGroup(f) {
  const nombre = String(new FormData(f).get('nombre') || '').trim(), g = S.g, d = S.groups[g]?.doc; if (!nombre || !d) return;
  const b = F.writeBatch(db); b.update(D('grupos', g), { nombre }); b.set(D('invitaciones', d.codigo), { g, nombre });
  if (await run(() => b.commit(), 'Nombre cambiado')) { S.groups[g].doc = { ...d, nombre }; gCache(g, nombre); openManage(); render() }
}
async function newGroup(f) {
  const nombre = String(new FormData(f).get('nombre') || '').trim(); if (!nombre) return;
  f.querySelector('[type=submit]').disabled = true;
  try { const g = await createGroup(nombre, S.perfil.alias); S.perfil.grupos = [...new Set([...(S.perfil.grupos || []), g])]; syncGroups(); setGroup(g); openInvite(true) }
  catch (e) { console.warn(e); toast('No se pudo crear el grupo.'); f.querySelector('[type=submit]').disabled = false }
}
async function joinCodeForm(f) {
  const code = codeFrom(new FormData(f).get('code')); if (!code) return;
  f.querySelector('[type=submit]').disabled = true; await acceptCode(code);
}
async function acceptCode(code) {
  try {
    const r = await joinByCode(code, S.perfil.alias);
    S.perfil.grupos = [...new Set([...(S.perfil.grupos || []), r.g])]; syncGroups(); setGroup(r.g);
    closeSheet(); toast(r.ya ? 'Ya estabas en «' + r.nombre + '»' : 'Te has unido a «' + r.nombre + '»');
    if (location.hash !== '#grupo') location.hash = 'grupo';
  } catch (e) { console.warn(e); toast(e?.code === 'no-invite' || e?.code === 'permission-denied' ? 'Ese enlace de invitación no existe o ya no vale.' : 'No se pudo completar.'); closeSheet() }
}
/* ---------- estadísticas ---------- */
let statsT = 0;
function queueStats() {
  clearTimeout(statsT);
  statsT = setTimeout(async () => {
    if (!S.uid || !S.loaded) return;
    const c = k => S.mine.filter(x => x.kind === k).length, day = new Date().toISOString().slice(0, 10);
    const st = { items: S.mine.length, libros: c('libro'), series: c('serie'), pelis: c('peli'), vistos: S.mine.filter(x => x.status === 'terminado').length, puntuados: S.mine.filter(x => myNota(x) > 0).length, enviados: S.sent.length, dia: day };
    const key = JSON.stringify(st); if (key === S.statsSent) return;
    try { await Promise.all((S.perfil?.grupos || []).map(g => F.setDoc(D('grupos', g, 'estad', S.uid), { ...st, ultima: Date.now() }))); S.statsSent = key } catch (e) { console.warn(e) }
    // Uso de la app (para el panel de quien la administra): solo cifras, nunca títulos ni nombres
    try {
      const gl = S.g ? { [S.g]: S.fam.length } : {}, alta = Date.parse(auth.currentUser?.metadata?.creationTime || '') || Number(S.perfil?.creado) || Date.now();
      await F.setDoc(D('uso', S.uid), { ...st, ultima: Date.now(), alta, grupos: (S.perfil?.grupos || []).slice(0, 20), gl, disp: matchMedia('(pointer:coarse)').matches ? 'movil' : 'ordenador' });
    } catch (e) { console.warn(e) }
  }, 4000);
}
async function openStats() {
  openSheet('<h2 style="padding-right:40px">Estadísticas</h2><p class="mut">Cargando…</p>', 'stats');
  let est = {}; try { const s = await F.getDocs(F.collection(db, 'grupos', S.g, 'estad')); est = Object.fromEntries(s.docs.map(d => [d.id, d.data()])) } catch (e) { }
  if (S.sheet !== 'stats') return;
  // Todo lo de aquí es del grupo: su lista común, lo que cada uno ha añadido, visto y puntuado de ella, y sus comentarios.
  // Las listas personales no cuentan (son de cada uno); de ellas solo sale si alguien ha usado la app.
  const now = Date.now(), mem = Object.entries(S.mem), num = n => Number(n || 0), leg = isLegacy(S.g);
  const act = days => mem.filter(([id]) => est[id]?.ultima && now - est[id].ultima < days * 864e5).length;
  const famK = k => S.fam.filter(x => x.kind === k).length;
  const kinds = [['Libros', famK('libro')], ['Series', famK('serie')], ['Películas', famK('peli')]], kmax = Math.max(1, ...kinds.map(k => k[1]));
  const keys = [...new Set(S.fam.map(fkey))], titleOf = k => S.fam.find(x => fkey(x) === k)?.title || S.fichas[k]?.title || '';
  const notaDe = (id, k) => S.gv[id] ? (S.gv[id].notas?.[k] || 0) : (leg ? voteOf(S.fichas[k], id) : 0);
  const all = keys.map(k => ({ title: titleOf(k), a: avgK(k) })).filter(x => x.a && x.title), votos = all.reduce((t, x) => t + x.a.n, 0);
  const rated = [...all].sort((a, b) => b.a.a - a.a.a || b.a.n - a.a.n).slice(0, 5);
  const most = [...all].filter(x => x.a.n > 1).sort((a, b) => b.a.n - a.a.n || b.a.a - a.a.a).slice(0, 5);
  const famSeen = S.fam.filter(x => (x.seenBy || []).length).length, coms = (S.coms || []).length;
  const tile = (n, l) => `<div class="tile"><b>${esc(n)}</b><span>${esc(l)}</span></div>`;
  const rows = mem.map(([id, m]) => ({ id, m, e: est[id] || {}, add: S.fam.filter(x => x.addedBy === id).length, vis: S.fam.filter(x => (x.seenBy || []).includes(id)).length, pun: keys.filter(k => notaDe(id, k) > 0).length, com: (S.coms || []).filter(c => c.uid === id).length }))
    .sort((a, b) => b.add - a.add || b.vis - a.vis || b.pun - a.pun);
  openSheet(`<h2 style="padding-right:40px">Estadísticas de «${esc(gName(S.g))}»</h2>
   <div class="tiles">${tile(mem.length, 'miembros')}${tile(act(7), 'activos esta semana')}${tile(S.fam.length, 'en la lista común')}${tile(famSeen, 'vistos o leídos por alguien')}${tile(votos, votos === 1 ? 'nota puesta' : 'notas puestas')}${tile(coms, coms === 1 ? 'comentario' : 'comentarios')}</div>
   ${S.fam.length ? `<h3 class="sth">Lista común por tipo</h3><div class="bars">${kinds.map(([l, n]) => `<div class="bar"><span>${l}</span><i style="width:${Math.round(n / kmax * 100)}%"></i><b>${n}</b></div>`).join('')}</div>` : '<p class="mut">La lista común aún está vacía: lo que añadáis al grupo saldrá aquí.</p>'}
   <h3 class="sth">Por persona</h3><div class="scroll"><table class="st"><thead><tr><th>Persona</th><th>Añadidos</th><th>Vistos</th><th>Puntuados</th><th>Comentarios</th><th>Última vez</th></tr></thead><tbody>
   ${rows.map(r => `<tr><td>${esc(r.m.alias || 'alguien')}${r.id === S.uid ? ' (tú)' : ''}</td><td>${r.add}</td><td>${r.vis}</td><td>${r.pun}</td><td>${r.com}</td><td>${r.e.ultima ? esc(ago(r.e.ultima)) : '—'}</td></tr>`).join('')}</tbody></table></div>
   ${mem.length > 1 ? `<h3 class="sth">🎯 Sintonía</h3><p class="small">Con quién coincides más en gustos, y la nota que probablemente pondrás a lo que aún no has puntuado. <button class="linkish" data-act="sintopen">Ver la sintonía del grupo</button></p>` : ''}
   ${rated.length ? `<h3 class="sth">Mejor valorados de la lista común</h3><ol class="top">${rated.map(x => `<li>${esc(x.title)} <span class="mut">${x.a.a}/10 · ${x.a.n} nota${x.a.n > 1 ? 's' : ''}</span></li>`).join('')}</ol>` : ''}
   ${most.length ? `<h3 class="sth">Los que más habéis puntuado</h3><ol class="top">${most.map(x => `<li>${esc(x.title)} <span class="mut">${x.a.n} notas · ${x.a.a}/10</span></li>`).join('')}</ol>` : ''}
   <p class="mut small">Todo se refiere a la lista común del grupo: lo que cada uno ha añadido, visto, puntuado o comentado en ella. Las listas personales no cuentan aquí. «Última vez» es cuándo abrió la app por última vez.</p>`, 'stats');
}
// ---------- uso de toda la app (solo para quien la administra) ----------
const OWNER_UID = 'hXs7mlgpJ9cXzJP46vK8Dhn77Ze2';   // cuenta de quien administra la app (UID de Firebase)
const isOwner = () => auth.currentUser?.uid === OWNER_UID;
// Administración de toda la app (solo su dueño): todos los grupos y personas; meter o sacar a alguien de un grupo.
async function openAdmin() {
  if (!isOwner()) return;
  S.adm = { tab: 'grupos', groups: new Map(), users: new Map(), loading: true }; renderAdmin(); await loadAdmin();
}
async function loadAdmin() {
  const A = S.adm; if (!A) return;
  try {
    const gs = (await F.getDocs(F.collection(db, 'grupos'))).docs.map(d => ({ id: d.id, ...d.data() }));
    const mems = await Promise.all(gs.map(g => F.getDocs(F.collection(db, 'grupos', g.id, 'miembros')).then(s => s.docs.map(d => ({ id: d.id, ...d.data() }))).catch(() => [])));
    let uso = [], pend = []; try { uso = (await F.getDocs(F.collection(db, 'uso'))).docs.map(d => ({ id: d.id, ...d.data() })) } catch (e) { }
    try { pend = (await F.getDocs(F.collection(db, 'pendientes'))).docs.map(d => ({ id: d.id, ...d.data() })) } catch (e) { console.warn(e) }
    const groups = new Map(), users = new Map();
    gs.forEach((g, i) => groups.set(g.id, { ...g, mem: mems[i] }));
    const U = id => users.get(id) || (users.set(id, { id, alias: '', grupos: [], ultima: 0, alta: 0 }), users.get(id));
    gs.forEach((g, i) => mems[i].forEach(m => { const u = U(m.id); u.alias = u.alias || m.alias || ''; u.grupos.push(g.id) }));
    // Quien sigue con la versión antigua: está en el grupo antiguo («Familia») y pasará al nuevo solo al abrir la app
    const lg = gs.find(g => isLegacy(g.id));
    if (lg) try {
      const old = (await F.getDocs(F.collection(db, 'miembros'))).docs.map(d => ({ id: d.id, ...d.data() }));
      const inNew = new Set(groups.get(lg.id).mem.map(m => m.id));
      old.filter(m => !inNew.has(m.id)).forEach(m => { const u = U(m.id); u.alias = u.alias || m.alias || ''; u.antiguo = lg.id; groups.get(lg.id).viejos = [...(groups.get(lg.id).viejos || []), m.id] });
    } catch (e) { console.warn(e) }
    uso.forEach(x => { const u = U(x.id); u.ultima = x.ultima || 0; u.alta = x.alta || 0 });
    users.forEach(u => { if (!u.alias) u.alias = u.id === S.uid ? (S.perfil?.alias || 'Tú') : 'Sin nombre (' + u.id.slice(0, 5) + ')' });
    // Quien entró pero no está en ningún grupo (si ya está en alguno, sobra el aviso)
    const pending = new Map(pend.filter(x => !users.get(x.id)?.grupos.length || (x.grupos || []).length).map(x => [x.id, x]));
    pending.forEach((x, id) => { const u = U(id); if (!u.grupos.length || u.alias.startsWith('Sin nombre')) u.alias = x.nombre || u.alias; u.email = x.email || ''; u.pend = x });
    Object.assign(A, { groups, users, pending, loading: false, err: '' });
  } catch (e) { console.warn(e); Object.assign(A, { loading: false, err: 'No se pudieron leer los grupos. ¿Están publicadas las reglas nuevas?' }) }
  if (S.sheet === 'admin') renderAdmin();
}
function renderAdmin() {
  const A = S.adm; if (!A) return;
  const head = `<h2 style="padding-right:40px">🛠️ Grupos y usuarios</h2>
  <div class="seg" role="group" aria-label="Ver"><button data-act="admtab" data-v="grupos" aria-pressed="${A.tab === 'grupos'}">Grupos${A.loading ? '' : ' (' + A.groups.size + ')'}</button><button data-act="admtab" data-v="usuarios" aria-pressed="${A.tab === 'usuarios'}">Personas${A.loading ? '' : ' (' + A.users.size + ')'}</button></div>`;
  if (A.loading || A.err) { openSheet(head + `<p class="${A.err ? 'err' : 'mut'}">${A.err ? esc(A.err) : 'Cargando…'}</p>`, 'admin', true); return }
  const byAlias = (a, b) => a.alias.localeCompare(b.alias, 'es'), gname = id => A.groups.get(id)?.nombre || id;
  const last = u => u.ultima ? 'activo ' + ago(u.ultima) : 'sin actividad registrada';
  let body;
  if (A.tab === 'grupos') {
    body = [...A.groups.values()].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es')).map(g => {
      const ids = new Set([...g.mem.map(m => m.id), ...(g.viejos || [])]), mem = g.mem.map(m => A.users.get(m.id)).filter(Boolean).sort(byAlias);
      const viejos = (g.viejos || []).map(id => A.users.get(id)).filter(Boolean).sort(byAlias);
      const fuera = [...A.users.values()].filter(u => !ids.has(u.id) && !u.antiguo && !u.alias.startsWith('Sin nombre')).sort(byAlias);
      return `<section class="admg"><h3>${esc(g.nombre || g.id)} <span class="mut small">· ${mem.length + viejos.length} miembro${mem.length + viejos.length === 1 ? '' : 's'}${isLegacy(g.id) ? ' · grupo antiguo' : ''}</span></h3>
      ${viejos.length ? `<p class="mut small" style="margin:0">${viejos.map(u => '<b>' + esc(u.alias) + '</b>').join(', ')} ${viejos.length === 1 ? 'sigue' : 'siguen'} con la versión antigua de la app: ${viejos.length === 1 ? 'pasará' : 'pasarán'} a este grupo solo, sin perder nada, la próxima vez que ${viejos.length === 1 ? 'la abra' : 'la abran'}.</p>` : ''}
      <ul class="admm">${mem.map(u => `<li><span>${esc(u.alias)}${u.id === g.admin ? ' <em class="mut small">administra</em>' : ''}</span>${u.id === g.admin ? '' : `<button class="sm ghost danger" data-act="admrm" data-g="${esc(g.id)}" data-u="${esc(u.id)}" aria-label="Sacar a ${esc(u.alias)} de ${esc(g.nombre || '')}">Sacar</button>`}</li>`).join('')}</ul>
      ${fuera.length ? `<div class="admadd"><select data-g="${esc(g.id)}" aria-label="Persona para añadir a ${esc(g.nombre || '')}"><option value="">Añadir a alguien…</option>${fuera.map(u => `<option value="${esc(u.id)}">${esc(u.alias)}</option>`).join('')}</select><button class="sm" data-act="admadd" data-g="${esc(g.id)}">Añadir</button></div>` : ''}</section>`;
    }).join('');
  } else {
    const sin = [...A.pending.values()].map(x => A.users.get(x.id)).filter(u => u && !u.grupos.length).sort(byAlias);
    const gopts = [...A.groups.values()].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es')).map(g => `<option value="${esc(g.id)}">${esc(g.nombre || g.id)}</option>`).join('');
    body = (sin.length ? `<section class="admg"><h3>Sin grupo <span class="mut small">· ${sin.length}</span></h3><p class="mut small" style="margin:0">Entraron pero no crearon un grupo ni usaron una invitación. Si les metes en uno, al volver a abrir la app solo tendrán que confirmar su nombre.</p>
      <ul class="admm">${sin.map(u => { const ya = (u.pend.grupos || []).map(g => gname(g)); return `<li class="admp"><span><b>${esc(u.alias)}</b>${u.email ? `<br><span class="mut small">${esc(u.email)}</span>` : ''}${ya.length ? `<br><span class="mut small">Añadido a ${esc(ya.join(', '))}: entrará al abrir la app</span>` : `<br><span class="mut small">${u.pend.creado ? 'Entró ' + esc(ago(u.pend.creado)) : ''}</span>`}</span>
        <span class="admadd"><select data-u="${esc(u.id)}" aria-label="Grupo para ${esc(u.alias)}"><option value="">Grupo…</option>${gopts}</select><button class="sm" data-act="admaddp" data-u="${esc(u.id)}">Añadir</button><button class="sm ghost" data-act="admdropp" data-u="${esc(u.id)}" aria-label="Quitar a ${esc(u.alias)} de esta lista">Quitar</button></span></li>` }).join('')}</ul></section>` : '')
      + `<ul class="admu">${[...A.users.values()].filter(u => u.grupos.length || !u.pend).sort(byAlias).map(u => `<li><b>${esc(u.alias)}</b><span class="mut small">${u.grupos.length ? u.grupos.map(g => esc(gname(g))).join(' · ') : u.antiguo ? esc(gname(u.antiguo)) + ' (versión antigua: pasará al abrir la app)' : 'sin grupo'} — ${esc(last(u))}</span></li>`).join('')}</ul>
    <p class="mut small">A quien ya está en algún grupo lo metes o sacas de otros en «Grupos».</p>`;
  }
  openSheet(head + body + '<p class="mut small">Solo tú ves esto. No se ven las listas personales ni las notas de nadie.</p>', 'admin', true);
}
async function openUsage() {
  if (!isOwner()) return;
  openSheet('<h2 style="padding-right:40px">Uso de la app</h2><p class="mut">Cargando…</p>', 'usage');
  let us = [], fi = [];
  try { us = (await F.getDocs(F.collection(db, 'uso'))).docs.map(d => d.data()) } catch (e) { console.warn(e); if (S.sheet === 'usage') openSheet('<h2 style="padding-right:40px">Uso de la app</h2><p class="err">No se pudieron leer los datos de uso.</p>', 'usage'); return }
  try { fi = (await F.getDocs(F.collection(db, 'fichas'))).docs.map(d => d.data()) } catch (e) { console.warn(e) }
  if (S.sheet !== 'usage') return;
  const now = Date.now(), D1 = 864e5, n = v => Number(v || 0), sum = k => us.reduce((t, u) => t + n(u[k]), 0);
  const act = d => us.filter(u => u.ultima && now - u.ultima < d * D1).length, nuevos = d => us.filter(u => u.alta && now - u.alta < d * D1).length;
  const grupos = new Set(us.flatMap(u => u.grupos || []));
  const gl = {}; us.forEach(u => Object.entries(u.gl || {}).forEach(([g, c]) => { gl[g] = Math.max(gl[g] || 0, n(c)) }));
  const enGrupos = Object.values(gl).reduce((t, c) => t + c, 0);
  const tile = (v, l) => `<div class="tile"><b>${esc(String(v))}</b><span>${esc(l)}</span></div>`;
  const bars = (rows) => { const mx = Math.max(1, ...rows.map(r => r[1])); return `<div class="bars">${rows.map(([l, v]) => `<div class="bar"><span>${esc(l)}</span><i style="width:${Math.round(v / mx * 100)}%"></i><b>${v}</b></div>`).join('')}</div>` };
  // Altas por semana (últimas 8)
  const wk = [...Array(8)].map((_, i) => { const a = now - (8 - i) * 7 * D1, b = a + 7 * D1; return [new Date(a + D1).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }), us.filter(u => u.alta >= a && u.alta < b).length] });
  const disp = [['Móvil', us.filter(u => u.disp === 'movil').length], ['Ordenador', us.filter(u => u.disp === 'ordenador').length]];
  // Títulos más puntuados de toda la app (de las fichas compartidas; solo notas, sin saber quién)
  const top = fi.map(f => { const v = Object.values(f.notas || {}).map(Number).filter(x => x > 0); return { t: f.title, k: f.kind, c: v.length, a: v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length * 10) / 10 : 0 } }).filter(x => x.c && x.t);
  const most = [...top].sort((a, b) => b.c - a.c || b.a - a.a).slice(0, 10), best = top.filter(x => x.c >= 2).sort((a, b) => b.a - a.a || b.c - a.c).slice(0, 10);
  const last = us.reduce((m, u) => Math.max(m, n(u.ultima)), 0);
  openSheet(`<h2 style="padding-right:40px">Uso de toda la app</h2>
   <div class="tiles">${tile(us.length, 'usuarios')}${tile(act(1), 'activos hoy')}${tile(act(7), 'activos 7 días')}${tile(act(30), 'activos 30 días')}${tile(nuevos(7), 'nuevos 7 días')}${tile(nuevos(30), 'nuevos 30 días')}${tile(grupos.size, 'grupos')}</div>
   <h3 class="sth">Contenido</h3>
   <div class="tiles">${tile(sum('items'), 'en listas personales')}${tile(enGrupos, 'en listas de grupo')}${tile(sum('vistos'), 'vistos o leídos')}${tile(sum('puntuados'), 'puntuados')}${tile(sum('enviados'), 'recomendaciones enviadas')}</div>
   <h3 class="sth">Por tipo (listas personales)</h3>${bars([['Libros', sum('libros')], ['Series', sum('series')], ['Pelis', sum('pelis')]])}
   <h3 class="sth">Altas por semana</h3>${bars(wk)}
   <h3 class="sth">Último dispositivo usado</h3>${bars(disp)}
   ${most.length ? `<h3 class="sth">Más puntuados</h3><ol class="top">${most.map(x => `<li>${esc(x.t)} <span class="mut">${x.c} nota${x.c > 1 ? 's' : ''} · ${x.a}/10</span></li>`).join('')}</ol>` : ''}
   ${best.length ? `<h3 class="sth">Mejor valorados (2 notas o más)</h3><ol class="top">${best.map(x => `<li>${esc(x.t)} <span class="mut">${x.a}/10 · ${x.c} notas</span></li>`).join('')}</ol>` : ''}
   <p class="mut small">Última actividad: ${last ? esc(ago(last)) : '—'}. Cada persona actualiza sus cifras al abrir la app (como mucho una vez al día si no cambia nada), así que quien no la ha abierto desde esta versión aún no cuenta. Solo se guardan números: ni títulos de las listas privadas ni nombres. Solo tu cuenta puede ver este panel.</p>`, 'usage');
}
async function init() {
  if (!CONFIG.firebase?.apiKey || CONFIG.firebase.apiKey.startsWith('PON')) { showSetup(); return }
  try { await loadFirebase() } catch (e) { gate('<h2>Sin conexión</h2><p class="mut">No se pudo cargar la app. Revisa la conexión y recarga.</p>'); return }
  F.getRedirectResult(auth).catch(() => { });
  F.onAuthStateChanged(auth, async u => {
    stopSubs(); closeSheet();
    if (!u) {
      S.uid = null;
      if (S.acctDeleted) { S.acctDeleted = false; S.deleting = false; gate('<h2>Tu cuenta se ha eliminado</h2><p class="mut">Gracias por haber usado Recomendados. Si algún día quieres volver, solo tienes que entrar de nuevo.</p><button class="pri" data-act="relogin">Volver al inicio</button>'); return }
      showLogin(); return
    }
    S.uid = u.uid; gate('<p class="mut">Entrando…</p>');
    await enterApp();
  });
}
init();

// Versión nueva publicada: la web puede quedarse guardada hasta 10 minutos en el dispositivo, y la app de la tele
// sigue abierta en segundo plano durante días. Al arrancar y al volver a la app se mira si hay otra versión y, si la hay, se recarga.
const APP_V = new URL(import.meta.url).searchParams.get('v') || '';
let verChecked = 0;
async function checkNewVersion() {
  if (!APP_V || Date.now() - verChecked < 60e3) return;
  verChecked = Date.now();
  try {
    const h = await (await fetch(location.pathname + '?nv=' + Date.now(), { cache: 'no-store' })).text();
    const v = (h.match(/app\.js\?v=([0-9a-z]+)/) || [])[1];
    if (!v || v === APP_V) return;
    if (!$('#sheet').hidden || document.activeElement?.matches?.('input, textarea')) { verChecked = 0; return } // no cortar a quien escribe o tiene una ficha abierta: se mira otra vez al volver
    try { if (sessionStorage.getItem('rec.nv') === v) return; sessionStorage.setItem('rec.nv', v) } catch (e) { }
    const u = new URL(location.href); u.searchParams.set('v', v); location.replace(u);
  } catch (e) { }
}
setTimeout(checkNewVersion, 3000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkNewVersion() });
