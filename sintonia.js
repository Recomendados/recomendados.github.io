// «En sintonía»: afinidad de gustos entre personas y nota probable de un título.
// Funciones puras: no saben nada de Firebase ni de la interfaz. Reciben «perfiles» ya preparados
// y devuelven números y explicaciones. Así se pueden probar (tests/sintonia.test.mjs) y reutilizar
// cuando se amplíe a toda la plataforma.
//
// Un perfil es: { id, notas: { clave: 1..10 }, estados: { clave: 'pendiente' | 'empezado' | 'visto' | 'recomendado' | … } }
// La «clave» de un título es la misma que usa la app (tmdb-tv-1399, gb-xxxx…).

// ---------- ajustes (todo lo que se puede afinar está aquí) ----------

// Peso de cada señal cuando hay notas en común suficientes. Si no las hay, el peso de las notas
// se reparte entre las otras dos en la misma proporción (y el resultado se marca como estimado).
export const PESOS = {
  notas: 0.7,    // parecido de las notas en los títulos que ambos han puntuado
  listas: 0.2,   // títulos en común, con más peso los raros y medido en proporción a cada lista
  estados: 0.1,  // si en los títulos comunes ambos han llegado igual de lejos (recomendar > ver > pendiente)
};

// Fuerza de cada estado de un título (0–1): cuánto dice de que a esa persona le interesó o gustó.
// Para añadir estados nuevos (favorito, abandonado…) basta con ponerlos aquí.
export const FUERZA = {
  recomendado: 1,   // lo recomendó a otros: señal fuerte de que le gustó
  favorito: 1,      // (futuro)
  visto: 0.7,       // visto o leído
  puntuado: 0.7,    // le puso nota: lo ha visto
  empezado: 0.5,
  pendiente: 0.3,   // solo curiosidad
  abandonado: 0.2,  // (futuro) lo dejó a medias
};

export const UMBRAL = {
  notasMin: 5,          // notas en común necesarias para una sintonía basada en notas
  listasMin: 3,         // títulos en común (ponderados por rareza) necesarios para una sintonía estimada
  contraccion: 8,       // confianza = n / (n + contraccion): 5 notas pesan menos que 30
  confianzaListasMax: 0.6, // una sintonía solo por listas nunca se da con tanta confianza como una por notas
  listaPlena: 0.5,      // coseno de las listas a partir del cual se considera coincidencia total
  afinPrediccion: 60,   // sintonía mínima (%) para que la nota de alguien cuente en la nota probable
  afinesPrediccion: 1,  // personas afines con nota necesarias para dar nota probable
  notaMin: 1, notaMax: 10, // escala de la app: 10 = 5 estrellas, cada punto media estrella
};

// Sin datos, la sintonía se queda en el punto neutro: la confianza la acerca o la aleja de aquí.
const NEUTRO = 0.5;

// Modo global (toda la plataforma) — DESACTIVADO. Cuando se active, solo entrarán quienes lo acepten
// expresamente (por defecto, nadie), se mostrará su alias y nunca su lista completa, y la rareza se
// calculará sobre todos los participantes (basta con pasar sus perfiles a `rarezas`).
export const MODO_GLOBAL = { activo: false, participacionPorDefecto: false };

// ---------- utilidades ----------

const media = v => v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
const notasValidas = p => Object.entries(p?.notas || {}).filter(([, n]) => typeof n === 'number' && n > 0);
const fuerza = e => Array.isArray(e) ? Math.max(0, ...e.map(fuerza)) : (FUERZA[e] ?? 0);
export const confianza = n => n > 0 ? n / (n + UMBRAL.contraccion) : 0;
const contraer = (s, c) => NEUTRO + c * (s - NEUTRO);

// Títulos de una persona con su fuerza: lo de su lista y, además, lo que ha puntuado.
export function interes(p) {
  const m = new Map();
  for (const [k, e] of Object.entries(p?.estados || {})) { const f = fuerza(e); if (f > 0) m.set(k, Math.max(m.get(k) || 0, f)) }
  for (const [k] of notasValidas(p)) m.set(k, Math.max(m.get(k) || 0, FUERZA.puntuado));
  return m;
}

export const mediaNotas = p => media(notasValidas(p).map(([, n]) => n));

// Rareza de cada título (tipo IDF) sobre el conjunto de personas con las que se compara:
// lo que tiene casi todo el mundo apenas cuenta; lo que tienen pocos, mucho.
export function rarezas(perfiles) {
  const df = new Map(); let N = 0;
  for (const p of perfiles) { const t = interes(p); if (!t.size) continue; N++; for (const k of t.keys()) df.set(k, (df.get(k) || 0) + 1) }
  const idf = k => Math.log((N + 1) / Math.max(1, df.get(k) || 1));
  return { idf, N };
}

// ---------- señales ----------

// Notas: cada nota se centra en la media de su autor (quien puntúa siempre alto y quien puntúa bajo
// pueden coincidir en qué títulos son mejores) y se comparan con el coseno de las notas centradas
// (correlación de Pearson con la media de cada persona). Si nadie varía, se mira la diferencia directa.
export function senalNotas(a, b) {
  const na = Object.fromEntries(notasValidas(a)), nb = Object.fromEntries(notasValidas(b));
  const comunes = Object.keys(na).filter(k => nb[k] > 0), n = comunes.length;
  if (!n) return { n: 0, r: null, valor: null, confianza: 0, comunes };
  const ma = mediaNotas(a), mb = mediaNotas(b);
  let xy = 0, xx = 0, yy = 0;
  for (const k of comunes) { const x = na[k] - ma, y = nb[k] - mb; xy += x * y; xx += x * x; yy += y * y }
  let r = xx > 1e-9 && yy > 1e-9 ? xy / Math.sqrt(xx * yy)
    : 1 - 2 * media(comunes.map(k => Math.abs(na[k] - nb[k]))) / (UMBRAL.notaMax - UMBRAL.notaMin);
  r = Math.max(-1, Math.min(1, r));
  const c = confianza(n);
  return { n, r, valor: (1 + r) / 2, confianza: c, comunes };
}

// Listas y estados: coincidencia de títulos ponderada por rareza y por la fuerza de cada estado,
// medida con el coseno (en proporción al tamaño de las dos listas, no en número bruto).
export function senalListas(a, b, rz) {
  const ta = interes(a), tb = interes(b);
  let dot = 0, qa = 0, qb = 0, ev = 0, mn = 0, mx = 0; const comunes = [];
  for (const [k, f] of ta) { const w = rz.idf(k) * f; qa += w * w }
  for (const [k, f] of tb) { const w = rz.idf(k) * f; qb += w * w; const g = ta.get(k); if (g) { const i = rz.idf(k); dot += (i * g) * (i * f); ev += i; mn += i * Math.min(g, f); mx += i * Math.max(g, f); comunes.push(k) } }
  const evidencia = ev, ok = evidencia >= UMBRAL.listasMin && comunes.length > 0;
  if (!ok) return { comunes, evidencia, listas: null, estados: null, confianza: 0 };
  const cos = qa && qb ? dot / Math.sqrt(qa * qb) : 0;
  const c = confianza(evidencia) * UMBRAL.confianzaListasMax;
  return { comunes, evidencia, coseno: cos, listas: Math.min(1, cos / UMBRAL.listaPlena), estados: mx ? mn / mx : 0, confianza: c };
}

// ---------- afinidad ----------

// Sintonía entre `a` y `b`. Devuelve { pct (0–100 o null si faltan datos), base: 'notas' | 'listas' | null,
// estimada, confianza (0–1), notas: n en común, comunes: títulos en común, motivo }.
export function afinidad(a, b, rz) {
  const sn = senalNotas(a, b), sl = senalListas(a, b, rz);
  const conNotas = sn.n >= UMBRAL.notasMin;
  // Cada señal pesa según su peso fijo y según la confianza que da su cantidad de datos (n / (n + 8));
  // sin notas suficientes, su peso se reparte solo entre las otras dos.
  const partes = [];
  if (conNotas) partes.push([PESOS.notas * sn.confianza, sn.valor]);
  if (sl.listas != null) partes.push([PESOS.listas * sl.confianza, sl.listas], [PESOS.estados * sl.confianza, sl.estados]);
  const base = conNotas ? 'notas' : sl.listas != null ? 'listas' : null;
  const res = { base, estimada: base === 'listas', notas: sn.n, r: sn.r, comunes: sl.comunes, evidencia: sl.evidencia, notasComunes: sn.comunes };
  if (!partes.length) return { ...res, pct: null, confianza: 0, motivo: sn.n ? 'pocas-notas' : sl.comunes.length ? 'pocos-titulos' : 'nada' };
  const peso = partes.reduce((s, [w]) => s + w, 0), v = partes.reduce((s, [w, x]) => s + w * x, 0) / peso;
  // Con poca evidencia el resultado se acerca al punto neutro (50 %): no se vende más precisión de la que hay.
  const conf = conNotas ? sn.confianza : sl.confianza;
  return { ...res, pct: Math.round(Math.max(0, Math.min(1, contraer(v, conf))) * 100), confianza: conf, motivo: base };
}

// Sintonía de `yo` con cada uno de `otros`, de mayor a menor (los que no tienen datos, al final).
// La rareza se calcula sobre todos ellos (en un grupo: sus miembros; en modo global: los participantes).
export function afinidades(yo, otros) {
  const rz = rarezas([yo, ...otros]);
  return otros.map(p => ({ id: p.id, ...afinidad(yo, p, rz) }))
    .sort((x, y) => (y.pct ?? -1) - (x.pct ?? -1) || y.notas - x.notas || y.comunes.length - x.comunes.length);
}

// ---------- nota probable ----------

// Nota que probablemente pondrá `yo` a `clave`, solo con notas reales de personas afines (por notas)
// que lo hayan puntuado, ponderadas por su sintonía y su confianza, y pasadas a la escala de `yo`
// (cada nota se toma como distancia a la media de su autor y se suma a la media de `yo`).
// `vecinos`: [{ perfil, af }] con af = resultado de `afinidad`. Devuelve null si no hay base.
export function notaProbable(yo, vecinos, clave) {
  if (!notasValidas(yo).length) return null;
  const usados = [];
  let num = 0, den = 0;
  for (const { perfil, af } of vecinos) {
    const n = perfil?.notas?.[clave];
    if (!(n > 0) || af?.base !== 'notas' || !(af.pct >= UMBRAL.afinPrediccion)) continue;
    const w = ((af.pct - 50) / 50) * af.confianza; if (w <= 0) continue;
    num += w * (n - mediaNotas(perfil)); den += w; usados.push(perfil.id);
  }
  if (usados.length < UMBRAL.afinesPrediccion || den <= 0) return null;
  const nota = Math.round(Math.max(UMBRAL.notaMin, Math.min(UMBRAL.notaMax, mediaNotas(yo) + num / den)));
  return { nota, personas: usados };
}

// Personas afines (sintonía suficiente, por notas o estimada) que tienen `clave` en su lista o la han visto/recomendado.
export function interesaAfines(vecinos, clave) {
  return vecinos.filter(({ perfil, af }) => af?.pct >= UMBRAL.afinPrediccion && interes(perfil).has(clave)).map(({ perfil }) => perfil.id);
}
