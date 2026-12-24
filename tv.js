// Modo tele: se maneja con las flechas del mando, el botón central (Enter) y Atrás.
// Se activa en la app de Android TV (que abre la web con ?tv=1) y en navegadores de tele.

const qs = new URLSearchParams(location.search);
try { if (qs.get('tv') === '1') localStorage.setItem('rec.tv', '1'); if (qs.get('tv') === '0') localStorage.removeItem('rec.tv') } catch (e) { }
const stored = (() => { try { return localStorage.getItem('rec.tv') === '1' } catch (e) { return false } })();
export const IS_TV = qs.get('tv') === '1' || stored || /Android TV|GoogleTV|AFT[A-Z]|SHIELD Android TV|BRAVIA|SmartTV|SMART-TV|Tizen|Web0S|webOS/i.test(navigator.userAgent);

if (IS_TV) {
  document.documentElement.classList.add('tv');
  document.documentElement.dataset.theme = 'dark'; // en la tele, siempre oscuro

  const SEL = 'a[href], button:not([disabled]), input:not([type=hidden]):not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  const visible = el => {
    if (el.closest('[hidden], .hsa')) return false;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05;
  };
  // Dónde buscar: el diálogo de confirmación, la portada ampliada, la ficha abierta o la página
  const scope = () => document.getElementById('ask') || (!document.getElementById('zoom')?.hidden && document.getElementById('zoom')) || (!document.getElementById('sheet')?.hidden && document.getElementById('sheet')) || document.body;
  const cands = () => [...scope().querySelectorAll(SEL)].filter(visible);

  function pick(dir) {
    const list = cands(), cur = document.activeElement;
    if (!cur || !cur.matches(SEL) || cur.tabIndex < 0 || !scope().contains(cur) || !visible(cur)) return list.find(el => el.matches('.card')) || list.find(el => !el.matches('.x, .zx')) || list[0];
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    const horiz = dir === 'ArrowLeft' || dir === 'ArrowRight', curRow = cur.closest('.srow, .cast, .clrow');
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
    return best;
  }

  let lastKey = 0, fast = false;
  function go(el) {
    if (!el) return false;
    el.focus({ preventScroll: true });
    const behavior = fast ? 'auto' : 'smooth';
    const row = el.closest('.srow, .cast, .clrow');
    if (row) {
      // En una fila horizontal: la tarjeta se queda hacia la izquierda, como en las apps de streaming
      const rr = row.getBoundingClientRect(), er = el.getBoundingClientRect();
      const dx = er.left - rr.left - 24; if (dx < 0 || er.right > rr.right - 24) row.scrollBy({ left: dx, behavior });
    }
    const r = el.getBoundingClientRect(), sc = el.closest('.sh') || null, vh = innerHeight;
    const top = 90, bottom = vh - 40;
    if (r.top < top) (sc || window).scrollBy({ top: r.top - top, behavior });
    else if (r.bottom > bottom) (sc || window).scrollBy({ top: r.bottom - bottom + (row ? 40 : 0), behavior });
    return true;
  }

  document.addEventListener('keydown', e => {
    if (!/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    const now = performance.now(); fast = e.repeat || now - lastKey < 220; lastKey = now;
    const t = e.target;
    // En los campos de texto, izquierda/derecha mueven el cursor
    if ((t.tagName === 'INPUT' && !/checkbox|radio|range|button|submit/.test(t.type)) || t.tagName === 'TEXTAREA') { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return }
    if (t.type === 'range') return;
    e.preventDefault(); // también evita que un desplegable cambie de valor con las flechas
    if (!go(pick(e.key)) && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      // Nada más hacia ahí: se desplaza la página (o la ficha) para ver el resto
      const sh = !document.getElementById('sheet')?.hidden && document.querySelector('#sheet .sh');
      (sh || window).scrollBy({ top: e.key === 'ArrowDown' ? 260 : -260, behavior: 'smooth' });
    }
  }, true);

  // Cuando se abre o cambia una pantalla, el foco va a lo primero que tenga sentido
  let last = '';
  new MutationObserver(() => {
    const sc = scope(), id = sc.id || 'body';
    if (id !== last) { last = id; if (sc !== document.body) setTimeout(() => { const ae = document.activeElement; if (!sc.contains(ae) || !ae.matches(SEL) || ae.tabIndex < 0) go(cands().find(el => !el.matches('.x, .zx')) || cands()[0]) }, 120) }
    else if (document.activeElement === document.body) setTimeout(() => { if (document.activeElement === document.body) go(cands()[0]) }, 120);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });

  // Fondo de la pantalla: la portada del título seleccionado, muy oscurecida
  let bgT = 0, bgUrl = '';
  document.addEventListener('focusin', e => {
    const c = e.target.closest?.('.card'); if (!c) return;
    clearTimeout(bgT);
    bgT = setTimeout(() => {
      const img = c.querySelector('img.poster'), u = img?.currentSrc || img?.src || '';
      if (u === bgUrl) return; bgUrl = u;
      document.documentElement.style.setProperty('--tvbg', u ? `url("${u.replace(/"/g, '%22')}")` : 'none');
    }, 180);
  });

  // Micrófono: la app de la tele escucha y llama a tvSearch con lo dicho
  if (window.RecTV?.voice) {
    const addMic = () => {
      const q = document.getElementById('q'); if (!q || document.querySelector('.tvmic')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sm tvmic'; b.textContent = '🎤 Voz'; b.title = 'Buscar con la voz'; b.setAttribute('aria-label', 'Buscar con la voz');
      b.addEventListener('click', () => window.RecTV.voice());
      q.after(b);
    };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', addMic); else addMic();
  }

  // Botón Atrás del mando (la app de Android TV llama a tvBack): cierra lo que haya abierto
  window.tvBack = () => {
    const open = document.getElementById('ask') || !document.getElementById('zoom')?.hidden || !document.getElementById('sheet')?.hidden;
    if (!open) {
      if (location.hash && location.hash !== '#mi-lista') { location.hash = '#mi-lista'; return true }
      return false;
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return true;
  };
}
