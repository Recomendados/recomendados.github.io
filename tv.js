// Modo tele: se maneja con las flechas del mando, el botón central (Enter) y Atrás.
// Se activa en la app de Android TV (que abre la web con ?tv=1) y en navegadores de tele.

const qs = new URLSearchParams(location.search);
try { if (qs.get('tv') === '1') localStorage.setItem('rec.tv', '1'); if (qs.get('tv') === '0') localStorage.removeItem('rec.tv') } catch (e) { }
const stored = (() => { try { return localStorage.getItem('rec.tv') === '1' } catch (e) { return false } })();
export const IS_TV = qs.get('tv') === '1' || stored || /Android TV|GoogleTV|AFT[A-Z]|SHIELD Android TV|BRAVIA|SmartTV|SMART-TV|Tizen|Web0S|webOS/i.test(navigator.userAgent);

if (IS_TV) {
  document.documentElement.classList.add('tv');
  document.documentElement.dataset.theme = 'dark'; // en la tele, siempre oscuro

  const SEL = 'summary, a[href], button:not([disabled]), input:not([type=hidden]):not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  const visible = el => {
    // Los controles pequeños del vídeo no se recorren con las flechas (la barra de avance movía el vídeo al bajar)
    if (el.closest('[hidden], .hsa, .vui, .vctl')) return false;
    // Lo que está dentro de un desplegable cerrado no se puede elegir (solo su título, para abrirlo)
    const d = el.closest('details:not([open])'); if (d && !(el.matches('summary') && el.parentElement === d)) return false;
    // Casillas dibujadas como botones (plataformas, personas, Película/Serie): la casilla es invisible y se ve su etiqueta
    const box = el.matches('input[type=checkbox], input[type=radio]') && el.closest('label');
    const t = box || el;
    const r = t.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const s = getComputedStyle(t); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05;
  };
  // OK del mando sobre una casilla: la marca o desmarca (Intro no lo hace por sí solo)
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches?.('input[type=checkbox], input[type=radio]')) return;
    e.preventDefault(); e.target.click();
  }, true);
  // Dónde buscar: el diálogo de confirmación, la portada ampliada, la ficha abierta o la página
  const scope = () => document.getElementById('ask') || (!document.getElementById('zoom')?.hidden && document.getElementById('zoom')) || (!document.getElementById('sheet')?.hidden && document.getElementById('sheet')) || document.body;
  const cands = () => [...scope().querySelectorAll(SEL)].filter(visible);

  function pick(dir) {
    const list = cands(), cur = document.activeElement;
    if (!cur || !cur.matches(SEL) || cur.tabIndex < 0 || !scope().contains(cur) || !visible(cur)) return list.find(el => el.matches('.card')) || list.find(el => !el.matches('.x, .zx')) || list[0];
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    const horiz = dir === 'ArrowLeft' || dir === 'ArrowRight', curRow = cur.closest('.srow, .cast, .clrow');
    // Dentro de una ficha: arriba/abajo siguen el orden de la página (sin saltar entre columnas);
    // lo que está en la misma fila o línea se salta, y al entrar en una fila se va a su primer elemento visible
    if (!horiz && scope() !== document.body) {
      const ROWS = '.srow, .cast, .clrow, .acts, .plat, .seg, .st, .dlinks, .pbtns, .hsw';
      const a = cur.getBoundingClientRect(), grp = el => el.closest(ROWS), scr = el => el.closest('.srow, .cast, .clrow');
      // «Misma línea» = la que se ve en pantalla (si un grupo de botones baja a otra línea, esa línea ya no se salta)
      const vov = (x, y) => Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
      const sameLine = el => { const s = scr(el); if (s && s === scr(cur)) return true; const b = el.getBoundingClientRect(); return vov(a, b) > Math.min(a.height, b.height) * 0.5 };
      const i = list.indexOf(cur), step = dir === 'ArrowDown' ? 1 : -1;
      for (let j = i + step; j >= 0 && j < list.length; j += step) {
        const el = list[j]; if (sameLine(el)) continue;
        const g = el.closest('.srow, .cast, .clrow');
        if (g) { const rl = g.getBoundingClientRect().left; return [...g.querySelectorAll(SEL)].filter(visible).find(c => c.getBoundingClientRect().left >= rl - 2) || el }
        if (step < 0) { const g2 = grp(el); if (g2) { const b = el.getBoundingClientRect(); const f = [...g2.querySelectorAll(SEL)].filter(visible).find(c => { const r = c.getBoundingClientRect(); return vov(r, b) > Math.min(r.height, b.height) * 0.5 }); if (f) return f } }
        return el;
      }
      return null;
    }
    // Entre las filas de la portada, arriba/abajo va siempre a la fila anterior o siguiente
    if (!horiz && dir === 'ArrowDown' && cur.classList.contains('tvhero')) { const tr = document.querySelector('#view .tvrow .srow'); if (tr) { const rl = tr.getBoundingClientRect().left; const c = [...tr.querySelectorAll('.card')].find(c => c.getBoundingClientRect().left >= rl + 4) || tr.querySelector('.card'); if (c) return c } }
    const sec = !horiz && cur.closest('.tvrow');
    if (sec) {
      const all = [...document.querySelectorAll('#view .tvrow')], i = all.indexOf(sec), nx = all[i + (dir === 'ArrowDown' ? 1 : -1)];
      // De la primera fila hacia arriba: el banner destacado
      if (!nx && dir === 'ArrowUp') { const hb = document.querySelector('#tvhero:not([hidden]) .tvhero'); if (hb) return hb }
      if (nx) { const tr = nx.querySelector('.srow'), rl = tr.getBoundingClientRect().left; const c = [...tr.querySelectorAll('.card')].find(c => c.getBoundingClientRect().left >= rl + 4) || tr.querySelector('.card'); if (c) return c }
    }
    for (const el of list) {
      // En horizontal solo vale lo que está a la misma altura (y, dentro de una fila, solo esa fila): al final, se queda quieto
      if (horiz && curRow && !curRow.contains(el)) continue;
      if (el === cur || el.contains(cur) || cur.contains(el)) continue;
      const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
      let main, cross;
      if (dir === 'ArrowRight') { if (b.left < a.right - 4 && bx <= ax + 4) continue; main = Math.max(0, b.left - a.right); cross = Math.abs(by - ay) }
      else if (dir === 'ArrowLeft') { if (b.right > a.left + 4 && bx >= ax - 4) continue; main = Math.max(0, a.left - b.right); cross = Math.abs(by - ay) }
      else if (dir === 'ArrowDown') { if (b.top < a.bottom - 4 && by <= ay + 4) continue; main = Math.max(0, b.top - a.bottom); cross = Math.abs(bx - ax) }
      else { if (b.bottom > a.top + 4 && by >= ay - 4) continue; main = Math.max(0, a.top - b.bottom); cross = Math.abs(bx - ax) }
      // Se prefiere lo que está en la misma fila/columna (solapado en el otro eje)
      const overlap = dir === 'ArrowLeft' || dir === 'ArrowRight' ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : Math.min(a.right, b.right) - Math.max(a.left, b.left);
      if (horiz && overlap <= 0) continue;
      const score = main + cross * (overlap > 0 ? 0.3 : 2.5);
      if (score < bs) { bs = score; best = el }
    }
    // Al entrar en otra fila (arriba/abajo) se va al título que está a la izquierda de esa fila, sin mover la fila
    const tr = best && !horiz && best.closest('.srow');
    if (tr && tr !== curRow) {
      const rl = tr.getBoundingClientRect().left;
      const first = [...tr.querySelectorAll('.card')].filter(visible).find(c => c.getBoundingClientRect().left >= rl + 4);
      if (first) return first;
    }
    return best;
  }

  let lastKey = 0, fast = false, moved = false;
  function go(el) {
    if (!el) return false;
    el.focus({ preventScroll: true });
    const behavior = fast ? 'auto' : 'smooth';
    const row = el.closest('.srow, .cast, .clrow');
    if (row) {
      // En una fila: cada pulsación mueve la fila exactamente un título; el seleccionado queda siempre a la izquierda
      const rr = row.getBoundingClientRect(), er = el.getBoundingClientRect();
      const left = Math.max(0, row.scrollLeft + (er.left - rr.left) - 24);
      if (Math.abs(left - row.scrollLeft) > 2) row.scrollTo({ left, behavior });
    }
    const sc = !document.getElementById('sheet')?.hidden ? document.querySelector('#sheet .sh') : null;
    if (!sc && el.classList.contains('tvhero')) { if (scrollY > 2) window.scrollTo({ top: 0, behavior }); return true }
    const sec = !sc && el.closest('.tvrow');
    if (sec) {
      // Al cambiar de fila, la fila elegida se coloca siempre a la misma altura
      const hero = document.getElementById('tvhero'), first = sec === document.querySelector('.tvrow') && (!hero || hero.hidden);
      const top = first ? 0 : Math.max(0, scrollY + sec.getBoundingClientRect().top - 70);
      if (Math.abs(top - scrollY) > 2) window.scrollTo({ top, behavior });
      return true;
    }
    const r = el.getBoundingClientRect(), vh = innerHeight, top = 80, bottom = vh - 40;
    if (r.top < top) (sc || window).scrollBy({ top: r.top - top, behavior });
    else if (r.bottom > bottom) (sc || window).scrollBy({ top: r.bottom - bottom, behavior });
    return true;
  }

  document.addEventListener('keydown', () => { moved = true }, true);
  document.addEventListener('keydown', e => {
    if (!/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    const now = performance.now(); fast = e.repeat || now - lastKey < 220; lastKey = now; moved = true;
    const t = e.target;
    // En los campos de texto, izquierda/derecha mueven el cursor
    if ((t.tagName === 'INPUT' && !/checkbox|radio|range|button|submit/.test(t.type)) || t.tagName === 'TEXTAREA') { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return }
    e.preventDefault(); // también evita que un desplegable cambie de valor con las flechas
    // Con la búsqueda abierta, subir desde la primera fila de resultados vuelve al panel de búsqueda (no a las pestañas)
    const qp = document.getElementById('tvq');
    if (e.key === 'ArrowUp' && qp && !qp.hidden && t.closest?.('#view')) {
      const nx = pick(e.key);
      if (!nx || !nx.closest('#view')) { go(qp.querySelector('[data-tvmic]') || qp.querySelector('input')); return }
    }
    if (!go(pick(e.key)) && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      // Nada más hacia ahí: se desplaza la página (o la ficha) para ver el resto
      const sh = !document.getElementById('sheet')?.hidden && document.querySelector('#sheet .sh');
      (sh || window).scrollBy({ top: e.key === 'ArrowDown' ? 260 : -260, behavior: 'smooth' });
    }
  }, true);

  // Recuerda el último título seleccionado de la lista para volver a él al cerrar su ficha (aunque la lista se redibuje)
  let mem = '';
  document.addEventListener('focusin', e => {
    if (e.target.classList?.contains('tvhero')) { mem = 'HERO'; return }
    const c = e.target.closest?.('#view .card'); if (!c) return;
    const q = v => (window.CSS?.escape ? CSS.escape(v) : String(v).replace(/"/g, '\\"'));
    mem = c.dataset.id != null ? `.card[data-ctx="${q(c.dataset.ctx || '')}"][data-id="${q(c.dataset.id)}"]` : c.dataset.v != null ? `.card[data-v="${q(c.dataset.v)}"]` : '';
  });
  window.addEventListener('hashchange', () => { mem = '' }); // otra pestaña: se empieza por el principio
  // Dentro de una ficha: si se redibuja, se vuelve al mismo botón
  let shMem = '';
  document.addEventListener('focusin', e => {
    const t = e.target; if (!t.closest?.('#sheet') || !t.matches(SEL)) return;
    const q = v => (window.CSS?.escape ? CSS.escape(v) : v);
    shMem = t.dataset.act ? `[data-act="${q(t.dataset.act)}"]${t.dataset.v != null ? `[data-v="${q(t.dataset.v)}"]` : ''}${t.dataset.id != null ? `[data-id="${q(t.dataset.id)}"]` : ''}` : '';
  });
  function restore() {
    if (!mem || scope() !== document.body) return false;
    const c = mem === 'HERO' ? document.querySelector('#tvhero:not([hidden]) .tvhero') : document.querySelector('#view ' + mem); if (!c || !visible(c)) return false;
    const f = fast; fast = true; go(c); fast = f; // la fila y la altura quedan como estaban al navegar
    return true;
  }

  // Cuando se abre o cambia una pantalla, el foco va a lo primero que tenga sentido
  let last = '';
  new MutationObserver(() => {
    const sc = scope(), id = sc.id || 'body';
    if (id !== last) { last = id; if (sc === document.body) setTimeout(() => { const ae = document.activeElement; if (!ae || ae === document.body || !ae.closest('#view')) restore() }, 60); if (sc !== document.body) setTimeout(() => { const ae = document.activeElement; if (!sc.contains(ae) || !ae.matches(SEL) || ae.tabIndex < 0 || ae.matches('.x, .zx')) go(sc.querySelector('.slist li.nx .sgo') || cands().find(el => !el.matches('.x, .zx')) || cands()[0]) }, 160) }
    // Al arrancar (antes de tocar el mando), el foco va al banner o al primer título en cuanto aparecen
    else if (!moved && sc === document.body && !document.activeElement?.closest?.('#tvhero, #view')) setTimeout(() => { const t = document.querySelector('#tvhero:not([hidden]) .tvhero') || document.querySelector('#view .card'); if (!moved && scope() === document.body && t && !document.activeElement?.closest?.('#tvhero, #view')) go(t) }, 150);
    else if (document.activeElement === document.body) setTimeout(() => {
      if (document.activeElement !== document.body) return;
      const sc2 = scope();
      if (sc2 !== document.body) { const b = (shMem && sc2.querySelector(shMem)) || sc2.querySelector('.slist li.nx .sgo') || cands().find(el => !el.matches('.x, .zx')); if (b && visible(b)) { const f = fast; fast = true; go(b); fast = f; return } }
      if (!restore()) go(cands().find(el => el.matches('.tvhero')) || cands().find(el => el.matches('#view .card')) || cands()[0])
    }, 120);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });

  // Búsqueda: una lupa pequeña a la derecha de las pestañas; abre un panel con el campo (y el micrófono en la app de tele)
  const setQ = v => { const q = document.getElementById('q'); if (!q) return; q.value = v; q.dispatchEvent(new Event('input', { bubbles: true })) };
  // Al abrir la búsqueda, el foco va a «Hablar» (si la app de tele tiene voz): así no salta el teclado de pantalla.
  // Con el texto ya puesto (por voz o al pulsar Buscar en el teclado), el foco baja solo al primer resultado.
  function firstResult(n = 0) {
    const w = document.querySelector('#view .tvweb'), busy = w && !w.querySelector('.card') && /Buscando/.test(w.textContent);
    const c = document.querySelector('#view .tvweb .card') || (!busy && document.querySelector('#view .card'));
    if (c) { go(c); return }
    if (n < 30) setTimeout(() => firstResult(n + 1), 150);
  }
  function openSearch(text) {
    let p = document.getElementById('tvq');
    if (!p) {
      p = document.createElement('div'); p.id = 'tvq'; p.setAttribute('role', 'search');
      p.innerHTML = `${window.RecTV?.voice ? '<button type="button" class="pri" data-tvmic>🎤 Hablar</button>' : '<span aria-hidden="true">🔍</span>'}<input type="search" placeholder="O escribe aquí el título" aria-label="Buscar cualquier película o serie"><button type="button" class="sm ghost" data-tvqx aria-label="Cerrar la búsqueda">✕</button>`;
      document.body.appendChild(p);
      const inp = p.querySelector('input');
      inp.addEventListener('input', () => setQ(inp.value));
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); firstResult() } });
      p.querySelector('[data-tvmic]')?.addEventListener('click', () => window.RecTV.voice());
      p.querySelector('[data-tvqx]').addEventListener('click', () => closeSearch());
    }
    p.hidden = false; document.documentElement.classList.add('tvq-open');
    const inp = p.querySelector('input'), mic = p.querySelector('[data-tvmic]');
    if (text != null) { inp.value = text; setQ(text); setTimeout(() => firstResult(), 60); return }
    setTimeout(() => (mic || inp).focus(), 30);
  }
  function closeSearch() {
    const p = document.getElementById('tvq'); if (!p || p.hidden) return false;
    p.hidden = true; document.documentElement.classList.remove('tvq-open');
    p.querySelector('input').value = ''; setQ('');
    document.querySelector('.tvlupa')?.focus();
    return true;
  }
  window.tvOpenSearch = openSearch;
  const addLupa = () => {
    const tw = document.querySelector('.tabs .tw'); if (!tw || tw.querySelector('.tvlupa')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tvlupa'; b.textContent = '🔍'; b.title = 'Buscar'; b.setAttribute('aria-label', 'Buscar');
    b.addEventListener('click', () => openSearch());
    tw.appendChild(b);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', addLupa); else addLupa();

  // Botón Atrás del mando (la app de Android TV llama a tvBack): cierra lo que haya abierto
  window.tvBack = () => {
    if (closeSearch()) return true;
    const open = document.getElementById('ask') || !document.getElementById('zoom')?.hidden || !document.getElementById('sheet')?.hidden;
    if (!open) {
      if (location.hash && location.hash !== '#mi-lista') { location.hash = '#mi-lista'; return true }
      return false;
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return true;
  };
}
