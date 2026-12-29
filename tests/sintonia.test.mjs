// Pruebas del cálculo de «En sintonía». Se ejecutan con: node --test tests/sintonia.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afinidad, afinidades, rarezas, notaProbable, interesaAfines, UMBRAL } from '../sintonia.js';

const P = (id, notas = {}, estados = {}) => ({ id, notas, estados });
const lista = (pref, n, estado = 'visto') => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${pref}${i}`, estado]));
const notas = (pref, vals) => Object.fromEntries(vals.map((v, i) => [`${pref}${i}`, v]));
// Grupo con relleno: personas con títulos propios para que la rareza tenga con qué compararse
const relleno = (n, comunes = {}) => Array.from({ length: n }, (_, i) => P('r' + i, {}, { ...lista(`solo${i}-`, 10), ...comunes }));

test('a) sin notas ni títulos en común: no hay porcentaje', () => {
  const yo = P('yo', {}, lista('a', 10)), otro = P('otro', {}, lista('b', 10));
  const r = afinidad(yo, otro, rarezas([yo, otro, ...relleno(3)]));
  assert.equal(r.pct, null);
  assert.equal(r.base, null);
});

test('b) sin notas, con títulos raros en común: sintonía estimada razonable', () => {
  const raros = lista('raro', 6);
  const yo = P('yo', {}, { ...raros, ...lista('y', 4) }), otro = P('otro', {}, { ...raros, ...lista('o', 4) });
  const r = afinidad(yo, otro, rarezas([yo, otro, ...relleno(4)]));
  assert.equal(r.base, 'listas');
  assert.equal(r.estimada, true);
  assert.ok(r.pct >= 55 && r.pct <= 85, `pct ${r.pct}`);
});

test('c) sin notas, coincidiendo solo en lo que tiene todo el grupo: baja o insuficiente', () => {
  const todos = lista('pop', 8);
  const yo = P('yo', {}, { ...todos, ...lista('y', 8) }), otro = P('otro', {}, { ...todos, ...lista('o', 8) });
  const grupo = [yo, otro, ...relleno(5, todos)];
  const r = afinidad(yo, otro, rarezas(grupo));
  assert.ok(r.pct == null || r.pct < 50, `pct ${r.pct}`);
  // y desde luego por debajo de quien coincide en títulos raros
  const raros = lista('raro', 6), a = P('a', {}, { ...raros, ...lista('x', 4) }), b = P('b', {}, { ...raros, ...lista('z', 4) });
  const rb = afinidad(a, b, rarezas([a, b, ...relleno(5)]));
  assert.ok((r.pct ?? 0) < rb.pct);
});

test('d) gustos idénticos en notas: sintonía alta', () => {
  const v = [9, 3, 7, 5, 10, 2, 8, 6, 4, 9, 7, 3];
  const yo = P('yo', notas('t', v)), otro = P('otro', notas('t', v));
  const r = afinidad(yo, otro, rarezas([yo, otro]));
  assert.equal(r.base, 'notas');
  assert.equal(r.estimada, false);
  assert.ok(r.pct >= 75, `pct ${r.pct}`);
});

test('e) gustos opuestos en notas: baja aunque compartan muchos títulos', () => {
  const v = [9, 3, 7, 5, 10, 2, 8, 6, 4, 9, 7, 3], inv = v.map(x => 11 - x);
  const comun = lista('l', 20);
  const yo = P('yo', notas('t', v), comun), otro = P('otro', notas('t', inv), comun);
  const r = afinidad(yo, otro, rarezas([yo, otro, ...relleno(3)]));
  assert.equal(r.base, 'notas');
  assert.ok(r.pct < 40, `pct ${r.pct}`);
});

test('f) uno puntúa siempre alto y otro bajo, pero coinciden en el orden: sintonía alta', () => {
  const alto = [10, 8, 9, 7, 10, 8, 9, 7, 10, 9], bajo = alto.map(x => x - 6);
  const yo = P('yo', notas('t', alto)), otro = P('otro', notas('t', bajo));
  const r = afinidad(yo, otro, rarezas([yo, otro]));
  assert.ok(r.pct >= 75, `pct ${r.pct}`);
});

test('g) lista enorme frente a pequeña: la coincidencia va en proporción', () => {
  const mia = lista('m', 10);
  const yo = P('yo', {}, mia);
  // Las dos personas tienen los mismos 6 títulos míos; una solo tiene 10 títulos, la otra 300
  const seis = Object.fromEntries(Object.keys(mia).slice(0, 6).map(k => [k, 'visto']));
  const pequena = P('peq', {}, { ...seis, ...lista('p', 4) }), enorme = P('enorme', {}, { ...seis, ...lista('e', 294) });
  const [x, y] = ['peq', 'enorme'].map(id => afinidades(yo, [pequena, enorme, ...relleno(3)]).find(r => r.id === id));
  assert.ok(x.pct > y.pct, `pequeña ${x.pct} vs enorme ${y.pct}`);
});

test('h) sin personas afines que lo hayan puntuado: no hay nota probable', () => {
  const v = [9, 3, 7, 5, 10, 2, 8, 6];
  const yo = P('yo', notas('t', v)), afin = P('afin', notas('t', v)), lejano = P('lejano', { ...notas('t', v.map(x => 11 - x)), nuevo: 9 });
  const rz = rarezas([yo, afin, lejano]);
  const vec = [afin, lejano].map(p => ({ perfil: p, af: afinidad(yo, p, rz) }));
  assert.equal(notaProbable(yo, vec, 'nuevo'), null); // solo lo puntuó alguien sin sintonía
  assert.equal(notaProbable(yo, vec, 'nadie'), null); // no lo ha puntuado nadie
  // Con la nota de alguien afín sí la hay, y pasada a mi escala
  afin.notas.nuevo = 9;
  const p = notaProbable(yo, [afin, lejano].map(q => ({ perfil: q, af: afinidad(yo, q, rarezas([yo, afin, lejano])) })), 'nuevo');
  assert.ok(p && p.nota >= UMBRAL.notaMin && p.nota <= UMBRAL.notaMax && Number.isInteger(p.nota));
  assert.deepEqual(p.personas, ['afin']);
});

test('nota probable corrige la escala de cada persona', () => {
  // Yo puntúo alrededor de 5; la persona afín alrededor de 9 y le pone a «nuevo» su nota habitual
  const mias = [5, 4, 6, 5, 4, 6, 5, 4], suyas = mias.map(x => x + 4);
  const yo = P('yo', notas('t', mias)), afin = P('afin', { ...notas('t', suyas), nuevo: 9 });
  const vec = [{ perfil: afin, af: afinidad(yo, afin, rarezas([yo, afin])) }];
  const p = notaProbable(yo, vec, 'nuevo');
  assert.ok(p && p.nota >= 4 && p.nota <= 6, `nota ${p?.nota}`);
});

test('a gente afín le interesa, sin inventar nota', () => {
  const v = [9, 3, 7, 5, 10, 2, 8, 6];
  const yo = P('yo', notas('t', v)), afin = P('afin', notas('t', v), { serie: 'pendiente' });
  const vec = [{ perfil: afin, af: afinidad(yo, afin, rarezas([yo, afin])) }];
  assert.equal(notaProbable(yo, vec, 'serie'), null);
  assert.deepEqual(interesaAfines(vec, 'serie'), ['afin']);
});

test('pocas notas en común no dan porcentaje basado en notas', () => {
  const yo = P('yo', { a: 9, b: 2, c: 7 }), otro = P('otro', { a: 9, b: 2, c: 7 });
  const r = afinidad(yo, otro, rarezas([yo, otro]));
  assert.notEqual(r.base, 'notas');
});
