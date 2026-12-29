// Pruebas de las reglas de Firestore con el emulador oficial.
// Se ejecutan en GitHub Actions: npx firebase emulators:exec --only firestore "node tests/rules.test.mjs"
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, writeBatch, setLogLevel } from 'firebase/firestore';
setLogLevel('silent');
import { readFileSync } from 'node:fs';

const LEG = 'familia-6omxzvbx', LG = 'legado-' + LEG;
const env = await initializeTestEnvironment({ projectId: 'demo-recomendados', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
const dbs = {}, db = uid => dbs[uid] || (dbs[uid] = env.authenticatedContext(uid).firestore());
const anon = env.unauthenticatedContext().firestore();
let ok = 0, bad = 0;
async function t(name, p) { try { await p; ok++; console.log('  ✓', name) } catch (e) { bad++; console.log('  ✗', name, '\n     ', e?.message || e) } }
const yes = (n, p) => t(n, assertSucceeds(p));
const no = (n, p) => t(n, assertFails(p));
const item = { kind: 'peli', title: 'Regreso al futuro', status: 'terminado', rating: 4, nota: 8, created: 1 };
const lista = { kind: 'serie', title: 'The Bear', addedBy: 'miguel', seenBy: [], created: 1 };

// ---- estado de partida: el grupo antiguo tal y como está hoy ----
await env.withSecurityRulesDisabled(async c => {
  const f = c.firestore();
  await setDoc(doc(f, 'codigos', LEG), { x: 1 });
  await setDoc(doc(f, 'miembros', 'miguel'), { alias: 'Miguel', codigo: LEG, creado: 1, publico: true });
  await setDoc(doc(f, 'miembros', 'koldo'), { alias: 'KOLDO', codigo: LEG, creado: 2 });
  await setDoc(doc(f, 'miembros', 'jokin'), { alias: 'Jokin', codigo: LEG, creado: 3 });
  await setDoc(doc(f, 'familia', 'f1'), { ...lista, addedBy: 'jokin' });
  await setDoc(doc(f, 'usuarios', 'miguel', 'items', 'i1'), item);
  await setDoc(doc(f, 'usuarios', 'koldo', 'items', 'k1'), item);
  await setDoc(doc(f, 'fichas', 'tmdb-movie-105'), { kind: 'peli', title: 'Regreso al futuro', votos: { miguel: 4, jokin: 5 } });
});

console.log('Grupo antiguo (versión vieja de la app sigue funcionando)');
await yes('koldo lee la lista común antigua', getDocs(collection(db('koldo'), 'familia')));
await yes('koldo lee la lista de Miguel (pública antigua)', getDocs(collection(db('koldo'), 'usuarios', 'miguel', 'items')));
await no('miguel no lee la lista privada de koldo', getDocs(collection(db('miguel'), 'usuarios', 'koldo', 'items')));
await yes('koldo vota con la app vieja', setDoc(doc(db('koldo'), 'fichas', 'tmdb-movie-105'), { kind: 'peli', title: 'Regreso al futuro', votos: { koldo: 3 } }, { merge: true }));
await no('koldo no cambia el voto de miguel', setDoc(doc(db('koldo'), 'fichas', 'tmdb-movie-105'), { kind: 'peli', title: 'Regreso al futuro', votos: { miguel: 1 } }, { merge: true }));
await no('un extraño no lee la lista común antigua', getDocs(collection(db('extra'), 'familia')));
await no('sin sesión no se lee nada', getDocs(collection(anon, 'fichas')));

console.log('Migración del grupo antiguo');
await no('jokin no puede crear el grupo antiguo con él de admin (no fue el primero, pero da igual: admin debe ser miembro antiguo)', setDoc(doc(db('jokin'), 'grupos', LG), { nombre: 'Familia', admin: 'extra', codigo: 'abcd1234', creado: 1, legado: LEG }));
await no('un extraño no puede crear el grupo antiguo', setDoc(doc(db('extra'), 'grupos', LG), { nombre: 'Familia', admin: 'extra', codigo: 'abcd1234', creado: 1, legado: LEG }));
await no('nadie puede crear un grupo "legado-" falso', setDoc(doc(db('extra'), 'grupos', 'legado-xyz'), { nombre: 'X', admin: 'extra', codigo: 'abcd1234', creado: 1 }));
{
  const b = writeBatch(db('miguel'));
  b.set(doc(db('miguel'), 'grupos', LG), { nombre: 'Familia', admin: 'miguel', codigo: 'famCODE1', creado: 1, legado: LEG });
  b.set(doc(db('miguel'), 'grupos', LG, 'miembros', 'miguel'), { alias: 'Miguel', publico: true, unido: 1 });
  b.set(doc(db('miguel'), 'invitaciones', 'famCODE1'), { g: LG, nombre: 'Familia' });
  b.set(doc(db('miguel'), 'perfiles', 'miguel'), { alias: 'Miguel', grupos: [LG], actual: LG, visibleEn: [LG], notas: { 'tmdb-movie-105': 8 }, creado: 1 });
  await yes('miguel migra: crea «Familia», su invitación, su perfil', b.commit());
}
await yes('miguel guarda sus notas en el grupo', setDoc(doc(db('miguel'), 'grupos', LG, 'votos', 'miguel'), { notas: { 'tmdb-movie-105': 8 } }));
await no('miguel no escribe las notas de otro', setDoc(doc(db('miguel'), 'grupos', LG, 'votos', 'koldo'), { notas: { 'tmdb-movie-105': 1 } }));
await no('el grupo ya existe: koldo no puede recrearlo', setDoc(doc(db('koldo'), 'grupos', LG), { nombre: 'Mío', admin: 'koldo', codigo: 'zzzz1234', creado: 1, legado: LEG }));
await yes('koldo (miembro antiguo) entra en «Familia» sin código', setDoc(doc(db('koldo'), 'grupos', LG, 'miembros', 'koldo'), { alias: 'KOLDO', publico: false, unido: 2 }));
await yes('koldo crea su perfil', setDoc(doc(db('koldo'), 'perfiles', 'koldo'), { alias: 'KOLDO', grupos: [LG], actual: LG, visibleEn: [], notas: {}, creado: 2 }));
await no('un extraño no entra en «Familia» sin código', setDoc(doc(db('extra'), 'grupos', LG, 'miembros', 'extra'), { alias: 'X', publico: false, unido: 2 }));
await no('un extraño no entra con un código falso', setDoc(doc(db('extra'), 'grupos', LG, 'miembros', 'extra'), { alias: 'X', publico: false, unido: 2, codigo: 'falso123' }));
await yes('koldo lee el grupo, sus miembros y la lista común antigua', Promise.all([getDoc(doc(db('koldo'), 'grupos', LG)), getDocs(collection(db('koldo'), 'grupos', LG, 'miembros')), getDocs(collection(db('koldo'), 'familia'))]));
await yes('koldo lee las notas del grupo', getDocs(collection(db('koldo'), 'grupos', LG, 'votos')));

console.log('Invitaciones');
await yes('cualquiera con sesión abre una invitación sabiendo el código', getDoc(doc(db('ana'), 'invitaciones', 'famCODE1')));
await no('nadie puede listar las invitaciones', getDocs(collection(db('ana'), 'invitaciones')));
await yes('ana entra en «Familia» con el código vigente', setDoc(doc(db('ana'), 'grupos', LG, 'miembros', 'ana'), { alias: 'Ana', publico: false, unido: 3, codigo: 'famCODE1' }));
await yes('ana crea su perfil', setDoc(doc(db('ana'), 'perfiles', 'ana'), { alias: 'Ana', grupos: [LG], actual: LG, visibleEn: [], notas: {}, creado: 3 }));
await yes('ana lee la lista común antigua (ahora como miembro de «Familia»)', getDocs(collection(db('ana'), 'familia')));
await yes('ana añade a la lista común', setDoc(doc(db('ana'), 'familia', 'f2'), { ...lista, addedBy: 'ana' }));
await no('ana no puede añadir a nombre de otro', setDoc(doc(db('ana'), 'familia', 'f3'), { ...lista, addedBy: 'miguel' }));
await no('ana no puede renovar el enlace (no es admin)', updateDoc(doc(db('ana'), 'grupos', LG), { codigo: 'nuevo1234' }));
{
  const b = writeBatch(db('miguel'));
  b.update(doc(db('miguel'), 'grupos', LG), { codigo: 'famCODE2' });
  b.set(doc(db('miguel'), 'invitaciones', 'famCODE2'), { g: LG, nombre: 'Familia' });
  b.delete(doc(db('miguel'), 'invitaciones', 'famCODE1'));
  await yes('miguel (admin) renueva el enlace', b.commit());
}
await no('con el código viejo ya no se entra', setDoc(doc(db('pepe'), 'grupos', LG, 'miembros', 'pepe'), { alias: 'Pepe', publico: false, unido: 3, codigo: 'famCODE1' }));
await no('nadie crea invitaciones de un grupo que no administra', setDoc(doc(db('ana'), 'invitaciones', 'robado12'), { g: LG, nombre: 'Familia' }));

console.log('Listas personales compartidas por grupo');
await yes('ana ve la lista de miguel (visible en «Familia»)', getDocs(collection(db('ana'), 'usuarios', 'miguel', 'items')));
await no('ana no ve la lista de koldo (privada)', getDocs(collection(db('ana'), 'usuarios', 'koldo', 'items')));
await no('un extraño no ve la lista de miguel', getDocs(collection(db('extra'), 'usuarios', 'miguel', 'items')));
await no('ana no puede escribir en la lista de miguel', setDoc(doc(db('ana'), 'usuarios', 'miguel', 'items', 'x'), item));
await no('el perfil de miguel es privado', getDoc(doc(db('ana'), 'perfiles', 'miguel')));
await no('visibleEn como mucho 5 grupos', setDoc(doc(db('ana'), 'perfiles', 'ana'), { alias: 'Ana', grupos: [LG], actual: LG, visibleEn: ['a', 'b', 'c', 'd', 'e', 'f'], notas: {}, creado: 3 }));

console.log('Grupos nuevos');
{
  const b = writeBatch(db('ana'));
  b.set(doc(db('ana'), 'grupos', 'g-trabajo'), { nombre: 'Trabajo', admin: 'ana', codigo: 'trab12345', creado: 5 });
  b.set(doc(db('ana'), 'grupos', 'g-trabajo', 'miembros', 'ana'), { alias: 'Ana', publico: false, unido: 5 });
  b.set(doc(db('ana'), 'invitaciones', 'trab12345'), { g: 'g-trabajo', nombre: 'Trabajo' });
  await yes('ana crea el grupo «Trabajo»', b.commit());
}
await no('no se puede crear un grupo poniendo a otro de admin', setDoc(doc(db('ana'), 'grupos', 'g-otro'), { nombre: 'Otro', admin: 'miguel', codigo: 'otro12345', creado: 5 }));
await no('miguel no ve «Trabajo» (no es miembro)', getDoc(doc(db('miguel'), 'grupos', 'g-trabajo')));
await no('miguel no ve la lista de «Trabajo»', getDocs(collection(db('miguel'), 'grupos', 'g-trabajo', 'lista')));
await yes('pepe entra en «Trabajo» con su código', setDoc(doc(db('pepe'), 'grupos', 'g-trabajo', 'miembros', 'pepe'), { alias: 'Pepe', publico: false, unido: 6, codigo: 'trab12345' }));
await yes('pepe crea su perfil', setDoc(doc(db('pepe'), 'perfiles', 'pepe'), { alias: 'Pepe', grupos: ['g-trabajo'], actual: 'g-trabajo', visibleEn: [], notas: {}, creado: 6 }));
await yes('pepe añade a la lista de «Trabajo»', setDoc(doc(db('pepe'), 'grupos', 'g-trabajo', 'lista', 'l1'), { ...lista, addedBy: 'pepe' }));
await no('pepe no lee la lista antigua de «Familia»', getDocs(collection(db('pepe'), 'familia')));
await no('pepe no ve la lista de miguel', getDocs(collection(db('pepe'), 'usuarios', 'miguel', 'items')));
await yes('pepe lee las fichas (información pública de títulos)', getDoc(doc(db('pepe'), 'fichas', 'tmdb-movie-105')));
await yes('pepe guarda estadísticas en su grupo', setDoc(doc(db('pepe'), 'grupos', 'g-trabajo', 'estad', 'pepe'), { items: 3, dia: '2026-12-18', ultima: 1 }));
await no('pepe no puede ponerse de admin', updateDoc(doc(db('pepe'), 'grupos', 'g-trabajo'), { admin: 'pepe' }));
await no('pepe no puede echar a ana', deleteDoc(doc(db('pepe'), 'grupos', 'g-trabajo', 'miembros', 'ana')));
await yes('pepe cambia su nombre y comparte su lista en el grupo', updateDoc(doc(db('pepe'), 'grupos', 'g-trabajo', 'miembros', 'pepe'), { alias: 'Pepe G', publico: true }));
await yes('pepe enseña su lista en «Trabajo»', setDoc(doc(db('pepe'), 'perfiles', 'pepe'), { alias: 'Pepe G', grupos: ['g-trabajo'], actual: 'g-trabajo', visibleEn: ['g-trabajo'], notas: {}, creado: 6 }));
await yes('pepe guarda en su lista', setDoc(doc(db('pepe'), 'usuarios', 'pepe', 'items', 'p1'), item));
await yes('ana ve la lista de pepe (comparten «Trabajo»)', getDocs(collection(db('ana'), 'usuarios', 'pepe', 'items')));
await no('miguel no ve la lista de pepe (no comparten grupo)', getDocs(collection(db('miguel'), 'usuarios', 'pepe', 'items')));
await yes('ana hace admin a pepe', updateDoc(doc(db('ana'), 'grupos', 'g-trabajo'), { admin: 'pepe' }));
await no('no se puede hacer admin a quien no es miembro', updateDoc(doc(db('pepe'), 'grupos', 'g-trabajo'), { admin: 'miguel' }));
await yes('pepe (admin ahora) echa a ana', deleteDoc(doc(db('pepe'), 'grupos', 'g-trabajo', 'miembros', 'ana')));
await no('ana ya no ve «Trabajo»', getDocs(collection(db('ana'), 'grupos', 'g-trabajo', 'lista')));
await yes('pepe sale del grupo él mismo', deleteDoc(doc(db('pepe'), 'grupos', 'g-trabajo', 'miembros', 'pepe')));

console.log('Envíos');
await yes('ana envía a miguel (comparten «Familia»)', setDoc(doc(db('ana'), 'envios', 'e1'), { kind: 'peli', title: 'X', from: 'ana', to: 'miguel', state: 'nueva', created: 1, g: LG }));
await no('pepe no envía a miguel (no comparten grupo)', setDoc(doc(db('pepe'), 'envios', 'e2'), { kind: 'peli', title: 'X', from: 'pepe', to: 'miguel', state: 'nueva', created: 1, g: 'g-trabajo' }));
await no('nadie envía haciéndose pasar por otro', setDoc(doc(db('ana'), 'envios', 'e3'), { kind: 'peli', title: 'X', from: 'miguel', to: 'koldo', state: 'nueva', created: 1, g: LG }));
await yes('koldo envía con la app vieja (sin grupo)', setDoc(doc(db('koldo'), 'envios', 'e4'), { kind: 'peli', title: 'X', from: 'koldo', to: 'miguel', state: 'nueva', created: 1 }));
await yes('miguel lee lo que le envían', getDocs(query(collection(db('miguel'), 'envios'), where('to', '==', 'miguel'))));
await no('ana no lee lo enviado a miguel', getDocs(query(collection(db('ana'), 'envios'), where('to', '==', 'miguel'))));
await yes('miguel guarda la recomendación', updateDoc(doc(db('miguel'), 'envios', 'e1'), { state: 'guardada' }));
await no('ana no lo quita de las recibidas de miguel', updateDoc(doc(db('ana'), 'envios', 'e1'), { hidTo: true }));
await yes('miguel quita de Recibidas una recomendación sin abrir', updateDoc(doc(db('miguel'), 'envios', 'e4'), { hidTo: true }));
await yes('miguel quita de Recibidas una ya guardada', updateDoc(doc(db('miguel'), 'envios', 'e1'), { hidTo: true }));
await no('miguel no puede volver a «nueva» al quitarla', updateDoc(doc(db('miguel'), 'envios', 'e1'), { state: 'nueva' }));
await no('miguel no marca como quitada en las enviadas de ana', updateDoc(doc(db('miguel'), 'envios', 'e1'), { hidFrom: true }));
await yes('ana quita de Enviadas lo que mandó a miguel', updateDoc(doc(db('ana'), 'envios', 'e1'), { hidFrom: true }));
await no('ana no toca el estado de lo que envió', updateDoc(doc(db('ana'), 'envios', 'e1'), { state: 'descartada' }));
await no('pepe no lo quita de nada (no es suyo)', updateDoc(doc(db('pepe'), 'envios', 'e1'), { hidFrom: true }));

console.log('Expulsar de «Familia»');
await yes('miguel saca a koldo de «Familia»', deleteDoc(doc(db('miguel'), 'grupos', LG, 'miembros', 'koldo')));
await no('koldo ya no lee la lista común antigua', getDocs(collection(db('koldo'), 'familia')));
await no('koldo ya no ve la lista de miguel', getDocs(collection(db('koldo'), 'usuarios', 'miguel', 'items')));
await no('koldo no puede volver a entrar por la puerta del grupo antiguo', setDoc(doc(db('koldo'), 'grupos', LG, 'miembros', 'koldo'), { alias: 'KOLDO', publico: false, unido: 9 }));
await no('jokin (sin actualizar) sigue sin poder entrar en «Trabajo»', getDocs(collection(db('jokin'), 'grupos', 'g-trabajo', 'lista')));
await yes('jokin (sin actualizar) sigue leyendo la lista común antigua', getDocs(collection(db('jokin'), 'familia')));

console.log('Enviar a cualquier usuario de la app');
const { createHash } = await import('node:crypto');
const hash = e => createHash('sha256').update(e.toLowerCase()).digest('hex');
const dbe = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
await yes('pepe se apunta al directorio con su correo', setDoc(doc(dbe('pepe', 'Pepe@Mail.com'), 'directorio', hash('pepe@mail.com')), { uid: 'pepe', alias: 'Pepe' }));
await no('nadie se apunta con un correo que no es el suyo', setDoc(doc(dbe('pepe', 'pepe@mail.com'), 'directorio', hash('miguel@mail.com')), { uid: 'pepe', alias: 'Pepe' }));
await no('nadie apunta a otro en el directorio', setDoc(doc(dbe('ana', 'ana@mail.com'), 'directorio', hash('ana@mail.com')), { uid: 'pepe', alias: 'Pepe' }));
await yes('miguel encuentra a pepe sabiendo su correo', getDoc(doc(db('miguel'), 'directorio', hash('pepe@mail.com'))));
await no('nadie puede listar el directorio', getDocs(collection(db('miguel'), 'directorio')));
await no('sin perfil no se consulta el directorio', getDoc(doc(db('extra'), 'directorio', hash('pepe@mail.com'))));
await yes('miguel envía a pepe (no comparten grupo)', setDoc(doc(db('miguel'), 'envios', 'd1'), { kind: 'peli', title: 'X', from: 'miguel', to: 'pepe', state: 'nueva', created: 1, via: 'directo', fromAlias: 'Miguel', toAlias: 'Pepe' }));
await no('no se envía a quien no usa la app', setDoc(doc(db('miguel'), 'envios', 'd2'), { kind: 'peli', title: 'X', from: 'miguel', to: 'nadie', state: 'nueva', created: 1, via: 'directo' }));
await no('quien no tiene perfil no envía a cualquiera', setDoc(doc(db('jokin'), 'envios', 'd3'), { kind: 'peli', title: 'X', from: 'jokin', to: 'pepe', state: 'nueva', created: 1, via: 'directo' }));
await yes('pepe lee lo que le ha enviado miguel', getDocs(query(collection(db('pepe'), 'envios'), where('to', '==', 'pepe'))));
await yes('pepe se borra del directorio', deleteDoc(doc(db('pepe'), 'directorio', hash('pepe@mail.com'))));
await yes('pepe puede marcar que no quiere que le encuentren', setDoc(doc(db('pepe'), 'perfiles', 'pepe'), { buscable: false }, { merge: true }));

console.log('Sagas propias');
await yes('miguel crea una saga', setDoc(doc(db('miguel'), 'usuarios', 'miguel', 'sagas', 's1'), { nombre: 'Nolan', base: '', items: [{ k: 'tmdb-movie-1', title: 'X' }], creado: 1 }));
await no('nadie lee las sagas de otro', getDocs(collection(db('ana'), 'usuarios', 'miguel', 'sagas')));
await no('nadie escribe sagas de otro', setDoc(doc(db('ana'), 'usuarios', 'miguel', 'sagas', 's2'), { nombre: 'X', items: [], creado: 1 }));

console.log('Sagas compartidas');
await yes('ana crea «Cine»', (async () => { const b = writeBatch(db('ana')); b.set(doc(db('ana'), 'grupos', 'g-cine'), { nombre: 'Cine', admin: 'ana', codigo: 'cine12345', creado: 7 }); b.set(doc(db('ana'), 'grupos', 'g-cine', 'miembros', 'ana'), { alias: 'Ana', publico: false, unido: 7 }); await b.commit() })());
await yes('miguel entra en «Cine»', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'miembros', 'miguel'), { alias: 'Miguel', publico: false, unido: 8, codigo: 'cine12345' }));
const gsaga = { nombre: 'Warren', items: [{ k: 'tmdb-movie-1', title: 'X' }, { k: 'tmdb-movie-2', title: 'Y' }], autor: 'miguel', autorAlias: 'Miguel', act: 1 };
await yes('miguel marca su saga como compartida', setDoc(doc(db('miguel'), 'usuarios', 'miguel', 'sagas', 's1'), { nombre: 'Warren', base: '', items: gsaga.items, creado: 1, comp: ['g-cine'] }));
await yes('miguel comparte su saga con «Cine»', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'sagas', 's1'), gsaga));
await yes('ana ve las sagas de «Cine»', getDocs(collection(db('ana'), 'grupos', 'g-cine', 'sagas')));
await no('quien no es de «Cine» no las ve', getDocs(collection(db('pepe'), 'grupos', 'g-cine', 'sagas')));
await no('ana no cambia la saga de miguel', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'sagas', 's1'), { ...gsaga, nombre: 'Otra' }));
await no('ana no se queda con la saga de miguel', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'sagas', 's1'), { ...gsaga, autor: 'ana' }));
await no('nadie comparte en nombre de otro', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'sagas', 's9'), gsaga));
await no('quien no es del grupo no comparte sagas', setDoc(doc(db('pepe'), 'grupos', 'g-cine', 'sagas', 's8'), { ...gsaga, autor: 'pepe' }));
await no('no se aceptan campos de más', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'sagas', 's1'), { ...gsaga, extra: 1 }));
await yes('miguel elige la portada de su saga', setDoc(doc(db('miguel'), 'usuarios', 'miguel', 'sagas', 's1'), { nombre: 'Warren', base: '', items: gsaga.items, creado: 1, comp: ['g-cine'], portada: 'tmdb-movie-1' }));
await yes('y la lleva a la saga compartida en «Cine»', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'sagas', 's1'), { ...gsaga, portada: 'tmdb-movie-1' }));
await no('ana no cambia la portada de la saga de miguel', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'sagas', 's1'), { ...gsaga, portada: 'x' }));
await no('la portada no puede ser un texto enorme', setDoc(doc(db('miguel'), 'usuarios', 'miguel', 'sagas', 's1'), { nombre: 'Warren', base: '', items: gsaga.items, creado: 1, portada: 'x'.repeat(200) }));
await yes('miguel la actualiza', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'sagas', 's1'), { ...gsaga, nombre: 'Universo Warren' }));
await yes('ana (admin) puede quitarla del grupo', deleteDoc(doc(db('ana'), 'grupos', 'g-cine', 'sagas', 's1')));
await yes('miguel la vuelve a compartir', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'sagas', 's1'), gsaga));
await yes('miguel deja de compartirla', deleteDoc(doc(db('miguel'), 'grupos', 'g-cine', 'sagas', 's1')));
console.log('Enviar una saga');
await yes('miguel envía la saga a ana', setDoc(doc(db('miguel'), 'envios', 'sg1'), { kind: 'saga', title: 'Warren', items: gsaga.items, poster: '', creator: '', year: '', ref: null, note: 'Por orden', from: 'miguel', to: 'ana', g: 'g-cine', fromAlias: 'Miguel', toAlias: 'Ana', state: 'nueva', created: 1 }));
await yes('miguel envía la saga a pepe (fuera del grupo)', setDoc(doc(db('miguel'), 'envios', 'sg2'), { kind: 'saga', title: 'Warren', items: gsaga.items, from: 'miguel', to: 'pepe', via: 'directo', state: 'nueva', created: 1 }));
await no('una saga vacía no se envía', setDoc(doc(db('miguel'), 'envios', 'sg3'), { kind: 'saga', title: 'Warren', items: [], from: 'miguel', to: 'ana', g: 'g-cine', state: 'nueva', created: 1 }));
await no('un título no lleva lista de títulos', setDoc(doc(db('miguel'), 'envios', 'sg4'), { kind: 'peli', title: 'X', items: gsaga.items, from: 'miguel', to: 'ana', g: 'g-cine', state: 'nueva', created: 1 }));
await no('otro tipo raro no se envía', setDoc(doc(db('miguel'), 'envios', 'sg5'), { kind: 'disco', title: 'X', items: gsaga.items, from: 'miguel', to: 'ana', g: 'g-cine', state: 'nueva', created: 1 }));
await yes('ana guarda la saga recibida', updateDoc(doc(db('ana'), 'envios', 'sg1'), { state: 'guardada' }));

console.log('Plataformas');
await yes('miguel guarda sus plataformas', setDoc(doc(db('miguel'), 'perfiles', 'miguel'), { plataformas: ['Netflix', 'Prime Video'] }, { merge: true }));
await no('no caben más de 20', setDoc(doc(db('miguel'), 'perfiles', 'miguel'), { plataformas: Array.from({ length: 21 }, (_, i) => 'P' + i) }, { merge: true }));
await no('nadie toca las plataformas de otro', setDoc(doc(db('ana'), 'perfiles', 'miguel'), { plataformas: [] }, { merge: true }));
await yes('miguel elige la portada de una saga automática', setDoc(doc(db('miguel'), 'perfiles', 'miguel'), { portadas: { 'c-10': 'tmdb-movie-105' } }, { merge: true }));
await no('las portadas son un mapa', setDoc(doc(db('miguel'), 'perfiles', 'miguel'), { portadas: 'x' }, { merge: true }));
await no('nadie elige portadas en el perfil de otro', setDoc(doc(db('ana'), 'perfiles', 'miguel'), { portadas: {} }, { merge: true }));

console.log('Edad en las fichas');
await yes('se guarda la edad de una ficha', setDoc(doc(db('miguel'), 'fichas', 'tmdb-movie-77'), { kind: 'peli', title: 'X', edad: '12' }, { merge: true }));
await yes('se completa la edad de una ficha que ya existía', setDoc(doc(db('ana'), 'fichas', 'tmdb-movie-77'), { edad: '16' }, { merge: true }));
await no('la edad no puede ser un texto largo', setDoc(doc(db('miguel'), 'fichas', 'tmdb-movie-77'), { edad: 'no recomendada' }, { merge: true }));

console.log('Comentarios en el grupo');
const com = { uid: 'miguel', alias: 'Miguel', item: 'it1', texto: '¡Me encantó!', creado: 1 };
await yes('miguel comenta en «Cine»', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'comentarios', 'c1'), com));
await yes('ana lee los comentarios', getDocs(collection(db('ana'), 'grupos', 'g-cine', 'comentarios')));
await no('quien no es del grupo no los lee', getDocs(collection(db('pepe'), 'grupos', 'g-cine', 'comentarios')));
await no('quien no es del grupo no comenta', setDoc(doc(db('pepe'), 'grupos', 'g-cine', 'comentarios', 'c2'), { ...com, uid: 'pepe' }));
await no('nadie comenta en nombre de otro', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'comentarios', 'c3'), com));
await no('un comentario vacío no vale', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'comentarios', 'c4'), { ...com, texto: '' }));
await no('ni uno larguísimo', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'comentarios', 'c5'), { ...com, texto: 'x'.repeat(1001) }));
await no('ana no edita el de miguel', updateDoc(doc(db('ana'), 'grupos', 'g-cine', 'comentarios', 'c1'), { texto: 'otro' }));
await yes('ana responde al comentario de miguel', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'comentarios', 'r1'), { ...com, uid: 'ana', alias: 'Ana', resp: 'c1' }));
const R = (who, e) => setDoc(doc(db(who), 'grupos', 'g-cine', 'reacciones', 'c1_' + who), { c: 'c1', uid: who, e });
await yes('ana reacciona al comentario de miguel', R('ana', ['up', 'love']));
await yes('el grupo ve las reacciones', getDocs(collection(db('miguel'), 'grupos', 'g-cine', 'reacciones')));
await no('quien no es del grupo no ve las reacciones', getDocs(collection(db('pepe'), 'grupos', 'g-cine', 'reacciones')));
await no('quien no es del grupo no reacciona', R('pepe', ['up']));
await no('solo valen los emojis de la lista', R('ana', ['caca']));
await yes('también los emojis de «más»', R('ana', ['heyes', 'pop', 'tear']));
await no('nadie reacciona en nombre de otro', setDoc(doc(db('miguel'), 'grupos', 'g-cine', 'reacciones', 'c1_ana'), { c: 'c1', uid: 'ana', e: ['up'] }));
await no('ni con un nombre de ficha que no es el suyo', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'reacciones', 'c9_ana'), { c: 'c1', uid: 'ana', e: ['up'] }));
await yes('miguel también reacciona', R('miguel', ['fire']));
await no('miguel no borra la reacción de ana', deleteDoc(doc(db('miguel'), 'grupos', 'g-cine', 'reacciones', 'c1_ana')));
await yes('ana (administra «Cine») sí puede borrar la de miguel', deleteDoc(doc(db('ana'), 'grupos', 'g-cine', 'reacciones', 'c1_miguel')));
await yes('ana quita su reacción', deleteDoc(doc(db('ana'), 'grupos', 'g-cine', 'reacciones', 'c1_ana')));
await yes('miguel edita el suyo', updateDoc(doc(db('miguel'), 'grupos', 'g-cine', 'comentarios', 'c1'), { texto: 'Me encantó, de verdad', editado: 2 }));
await no('ni cambiando de autor', updateDoc(doc(db('miguel'), 'grupos', 'g-cine', 'comentarios', 'c1'), { uid: 'ana' }));
await yes('ana comenta también', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'comentarios', 'c6'), { ...com, uid: 'ana', alias: 'Ana' }));
await no('miguel no borra el de ana', deleteDoc(doc(db('miguel'), 'grupos', 'g-cine', 'comentarios', 'c6')));
await yes('ana (admin) borra el de miguel', deleteDoc(doc(db('ana'), 'grupos', 'g-cine', 'comentarios', 'c1')));
await yes('ana borra el suyo', deleteDoc(doc(db('ana'), 'grupos', 'g-cine', 'comentarios', 'c6')));

console.log('Datos personales');
await yes('cualquier usuario guarda en su propia lista', setDoc(doc(db('nuevo'), 'usuarios', 'nuevo', 'items', 'n1'), item));
// Clips de YouTube
await yes('clips en la lista personal', setDoc(doc(db('nuevo'), 'usuarios', 'nuevo', 'items', 'n2'), { ...item, clips: ['dQw4w9WgXcQ', 'RV9L7ui9Cn8'] }));
await no('como mucho 5 clips', setDoc(doc(db('nuevo'), 'usuarios', 'nuevo', 'items', 'n3'), { ...item, clips: ['a', 'b', 'c', 'd', 'e', 'f'] }));
await no('los clips van en una lista', setDoc(doc(db('nuevo'), 'usuarios', 'nuevo', 'items', 'n4'), { ...item, clips: 'dQw4w9WgXcQ' }));
await yes('clips en la lista del grupo', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'lista', 'cl1'), { kind: 'peli', title: 'Origen', addedBy: 'ana', seenBy: [], created: 1, clips: ['RV9L7ui9Cn8'] }));
await no('tampoco más de 5 en el grupo', setDoc(doc(db('ana'), 'grupos', 'g-cine', 'lista', 'cl2'), { kind: 'peli', title: 'Origen', addedBy: 'ana', seenBy: [], created: 1, clips: ['a', 'b', 'c', 'd', 'e', 'f'] }));
await yes('cualquier usuario descarta sugerencias', setDoc(doc(db('nuevo'), 'usuarios', 'nuevo', 'ocultas', 'tmdb-movie-1'), { title: 'X', kind: 'peli', motivo: 'descartada', at: 1 }));
await no('nadie lee lo descartado por otro', getDocs(collection(db('ana'), 'usuarios', 'nuevo', 'ocultas')));

console.log('Uso de la app');
const uso = { items: 3, libros: 1, series: 1, pelis: 1, vistos: 1, puntuados: 1, enviados: 0, dia: '2026-12-23', ultima: 1, alta: 1, grupos: ['g1'], gl: { g1: 4 }, disp: 'movil' };
await yes('cada uno escribe su uso', setDoc(doc(db('koldo'), 'uso', 'koldo'), uso));
await no('nadie escribe el uso de otro', setDoc(doc(db('jokin'), 'uso', 'koldo'), uso));
await no('el uso no admite otros campos', setDoc(doc(db('koldo'), 'uso', 'koldo'), { ...uso, titulo: 'x' }));
await no('el dispositivo es móvil u ordenador', setDoc(doc(db('koldo'), 'uso', 'koldo'), { ...uso, disp: 'tele' }));
await yes('cada uno lee su uso', getDoc(doc(db('koldo'), 'uso', 'koldo')));
await no('un usuario normal no lee el uso de todos', getDocs(collection(db('jokin'), 'uso')));
await no('otra cuenta no es administradora', getDocs(collection(db('otro'), 'uso')));
await yes('el administrador lee el uso de todos', getDocs(collection(db('hXs7mlgpJ9cXzJP46vK8Dhn77Ze2'), 'uso')));

console.log('Administración de la app');
const OW = 'hXs7mlgpJ9cXzJP46vK8Dhn77Ze2';
await yes('el administrador ve todos los grupos', getDocs(collection(db(OW), 'grupos')));
await yes('el administrador ve los miembros de cualquier grupo', getDocs(collection(db(OW), 'grupos', 'g-cine', 'miembros')));
await no('un usuario normal no ve todos los grupos', getDocs(collection(db('pepe'), 'grupos')));
await no('ni los miembros de un grupo ajeno', getDocs(collection(db('pepe'), 'grupos', 'g-cine', 'miembros')));
await yes('el administrador mete a pepe en «Cine»', setDoc(doc(db(OW), 'grupos', 'g-cine', 'miembros', 'pepe'), { alias: 'Pepe', publico: false, unido: 9 }));
await yes('y le añade el grupo a su perfil', updateDoc(doc(db(OW), 'perfiles', 'pepe'), { grupos: ['g-trabajo', 'g-cine'] }));
await yes('pepe ya ve «Cine»', getDocs(collection(db('pepe'), 'grupos', 'g-cine', 'lista')));
await no('el administrador no toca otros datos del perfil', updateDoc(doc(db(OW), 'perfiles', 'pepe'), { alias: 'Otro' }));
await no('el administrador no lee los perfiles', getDoc(doc(db(OW), 'perfiles', 'pepe')));
await no('el administrador no hace pública la lista de nadie', setDoc(doc(db(OW), 'grupos', 'g-cine', 'miembros', 'koldo'), { alias: 'Koldo', publico: true, unido: 9 }));
await no('ni mete a nadie en un grupo que no existe', setDoc(doc(db(OW), 'grupos', 'g-nada', 'miembros', 'koldo'), { alias: 'Koldo', publico: false, unido: 9 }));
await no('un usuario normal no mete a otro en un grupo', setDoc(doc(db('ana'), 'grupos', 'g-trabajo', 'miembros', 'koldo'), { alias: 'Koldo', publico: false, unido: 9 }));
await no('ni toca la lista de grupos de otro', updateDoc(doc(db('ana'), 'perfiles', 'pepe'), { grupos: ['g-cine'] }));
await yes('el administrador saca a pepe de «Cine»', deleteDoc(doc(db(OW), 'grupos', 'g-cine', 'miembros', 'pepe')));
await no('pepe ya no ve «Cine»', getDocs(collection(db('pepe'), 'grupos', 'g-cine', 'lista')));

console.log('Personas sin grupo');
await yes('quien entra sin grupo se apunta', setDoc(doc(db('nuevo2'), 'pendientes', 'nuevo2'), { nombre: 'Laura', email: 'laura@example.com', creado: 1 }));
await yes('y lo vuelve a apuntar', setDoc(doc(db('nuevo2'), 'pendientes', 'nuevo2'), { nombre: 'Laura G', email: 'laura@example.com', creado: 2 }));
await no('no se apunta a un grupo él solo', setDoc(doc(db('nuevo2'), 'pendientes', 'nuevo2'), { nombre: 'Laura', grupos: ['g-cine'] }));
await no('nadie apunta a otro', setDoc(doc(db('ana'), 'pendientes', 'nuevo2'), { nombre: 'X', creado: 1 }));
await no('nadie ve la lista de personas sin grupo', getDocs(collection(db('ana'), 'pendientes')));
await yes('el administrador ve la lista', getDocs(collection(db(OW), 'pendientes')));
await yes('el administrador apunta el grupo', setDoc(doc(db(OW), 'pendientes', 'nuevo2'), { grupos: ['g-cine'] }, { merge: true }));
await yes('y le mete en el grupo', setDoc(doc(db(OW), 'grupos', 'g-cine', 'miembros', 'nuevo2'), { alias: 'Laura G', publico: false, unido: 9 }));
await yes('la persona lee a qué grupo la han metido', getDoc(doc(db('nuevo2'), 'pendientes', 'nuevo2')));
await yes('ya ve el grupo', getDoc(doc(db('nuevo2'), 'grupos', 'g-cine')));
await yes('pone su nombre en el grupo', updateDoc(doc(db('nuevo2'), 'grupos', 'g-cine', 'miembros', 'nuevo2'), { alias: 'Laura' }));
await yes('crea su perfil con ese grupo', setDoc(doc(db('nuevo2'), 'perfiles', 'nuevo2'), { alias: 'Laura', grupos: ['g-cine'], actual: 'g-cine', visibleEn: [], notas: {}, creado: 9 }));
await yes('y borra su apunte', deleteDoc(doc(db('nuevo2'), 'pendientes', 'nuevo2')));

console.log('Eliminar la cuenta');
await yes('nuevo2 borra sus notas del grupo', deleteDoc(doc(db('nuevo2'), 'grupos', 'g-cine', 'votos', 'nuevo2')));
await yes('y sus cifras del grupo', deleteDoc(doc(db('nuevo2'), 'grupos', 'g-cine', 'estad', 'nuevo2')));
await no('nadie borra las notas de otro', deleteDoc(doc(db('ana'), 'grupos', 'g-cine', 'votos', 'miguel')));
await no('ni sus cifras', deleteDoc(doc(db('ana'), 'grupos', 'g-cine', 'estad', 'miguel')));
await yes('sale del grupo', deleteDoc(doc(db('nuevo2'), 'grupos', 'g-cine', 'miembros', 'nuevo2')));
await no('nadie borra el perfil de otro', deleteDoc(doc(db('ana'), 'perfiles', 'nuevo2')));
await yes('borra su perfil', deleteDoc(doc(db('nuevo2'), 'perfiles', 'nuevo2')));

console.log('Fotos de perfil y del grupo');
const FOTO = 'data:image/jpeg;base64,' + 'A'.repeat(2000) + '==';
await yes('miguel pone su foto en su perfil', setDoc(doc(db('miguel'), 'perfiles', 'miguel'), { foto: FOTO }, { merge: true }));
await yes('y en su ficha de miembro de «Cine»', updateDoc(doc(db('miguel'), 'grupos', 'g-cine', 'miembros', 'miguel'), { foto: FOTO }));
await yes('ana la ve', getDoc(doc(db('ana'), 'grupos', 'g-cine', 'miembros', 'miguel')));
await yes('miguel la quita', updateDoc(doc(db('miguel'), 'grupos', 'g-cine', 'miembros', 'miguel'), { foto: '' }));
await no('ana no cambia la foto de miguel', updateDoc(doc(db('ana'), 'grupos', 'g-cine', 'miembros', 'miguel'), { foto: FOTO }));
await no('una foto demasiado grande no se guarda', updateDoc(doc(db('miguel'), 'grupos', 'g-cine', 'miembros', 'miguel'), { foto: 'data:image/jpeg;base64,' + 'A'.repeat(41000) }));
await no('ni algo que no es una imagen', updateDoc(doc(db('miguel'), 'grupos', 'g-cine', 'miembros', 'miguel'), { foto: 'javascript:alert(1)' }));
await no('ni en el perfil', setDoc(doc(db('miguel'), 'perfiles', 'miguel'), { foto: 'https://ejemplo.com/x.jpg' }, { merge: true }));
await yes('ana (admin) pone foto a «Cine»', updateDoc(doc(db('ana'), 'grupos', 'g-cine'), { foto: FOTO }));
await no('miguel (no admin) no cambia la foto de «Cine»', updateDoc(doc(db('miguel'), 'grupos', 'g-cine'), { foto: '' }));
await yes('ana la quita', updateDoc(doc(db('ana'), 'grupos', 'g-cine'), { foto: '' }));

await env.cleanup();


console.log(`\n${ok} correctas, ${bad} fallidas`);
process.exit(bad ? 1 : 0);
