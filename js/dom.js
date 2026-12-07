// Kleine DOM-Helfer, KaTeX-Satz und Symbole (SVG statt Emojis).

export function h(tag, attrs = {}, ...kinder) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kinder.flat()) if (k !== null && k !== undefined && k !== false) el.append(k);
  return el;
}

/** Setzt $…$ im Element mit KaTeX. */
export function mathe(el) {
  if (typeof window !== 'undefined' && window.renderMathInElement) {
    window.renderMathInElement(el, {
      delimiters: [{ left: '$', right: '$', display: false }],
      throwOnError: false,
      errorCallback: (msg, err) => console.error('KaTeX', msg, err),
    });
  }
  return el;
}

/** Lesbare Fassung einer Formel für Screenreader, z. B. „$E_{nutz}$“ → „E nutz“. */
export function vorlesen(text) {
  return text.replace(/\$/g, '').replace(/\\(eta)/g, 'eta').replace(/\\[a-z]+/g, ' ').replace(/[_{}]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Element mit Text (der $…$ enthalten darf). Knöpfe mit reiner Formel bekommen einen vorlesbaren Namen. */
export function t(tag, text, attrs = {}) {
  const el = h(tag, { ...attrs, text });
  if (tag === 'button' && /^\$[^$]+\$$/.test(String(text).trim()) && !attrs['aria-label']) el.setAttribute('aria-label', vorlesen(text));
  return mathe(el);
}

const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...kinder) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) el.setAttribute(k, v);
  for (const k of kinder.flat()) if (k !== null && k !== undefined) el.append(k);
  return el;
}

const STERN = 'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z';
export function stern(voll, klasse = '') {
  return s('svg', { viewBox: '0 0 24 24', class: `stern ${voll ? 'voll' : 'leer'} ${klasse}`, 'aria-hidden': 'true' },
    s('path', { d: STERN }));
}

/** Drei Sterne mit Textalternative. */
export function sterneZeile(anzahl, moeglich = 3) {
  const el = h('span', { class: 'sterne', role: 'img', 'aria-label': `${anzahl} von ${moeglich} Sternen` });
  for (let i = 0; i < moeglich; i++) el.append(stern(i < anzahl));
  return el;
}

export function haken(klasse = '') {
  return s('svg', { viewBox: '0 0 24 24', class: `icon haken ${klasse}`, 'aria-hidden': 'true' },
    s('path', { d: 'M4 12.5l5 5L20 6.5', fill: 'none', 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
}

export function kreuz(klasse = '') {
  return s('svg', { viewBox: '0 0 24 24', class: `icon kreuz ${klasse}`, 'aria-hidden': 'true' },
    s('path', { d: 'M6 6l12 12M18 6L6 18', fill: 'none', 'stroke-width': '3', 'stroke-linecap': 'round' }));
}

export function schloss(klasse = '') {
  return s('svg', { viewBox: '0 0 24 24', class: `icon schloss ${klasse}`, 'aria-hidden': 'true' },
    s('rect', { x: 5, y: 11, width: 14, height: 10, rx: 2 }),
    s('path', { d: 'M8 11V8a4 4 0 0 1 8 0v3', fill: 'none', 'stroke-width': '2.4' }));
}

export function zelt(klasse = '') {
  return s('svg', { viewBox: '0 0 24 24', class: `icon zelt ${klasse}`, 'aria-hidden': 'true' },
    s('path', { d: 'M12 4L3 20h18z' }), s('path', { d: 'M12 11l-3 9h6z', class: 'eingang' }));
}

export function flagge(klasse = '') {
  return s('svg', { viewBox: '0 0 24 24', class: `icon flagge ${klasse}`, 'aria-hidden': 'true' },
    s('path', { d: 'M6 3v18', fill: 'none', 'stroke-width': '2.4', 'stroke-linecap': 'round' }),
    s('path', { d: 'M7 4h11l-3 4 3 4H7z' }));
}

export function pfeilLinks() {
  return s('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' },
    s('path', { d: 'M15 5l-7 7 7 7', fill: 'none', 'stroke-width': '2.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
}

export function leeren(el) { while (el.firstChild) el.firstChild.remove(); return el; }

/** Kurze Animation über eine Klasse, höchstens 400 ms. */
export function animiere(el, klasse, ms = 400) {
  el.classList.remove(klasse);
  void el.offsetWidth;
  el.classList.add(klasse);
  setTimeout(() => el.classList.remove(klasse), ms);
}
