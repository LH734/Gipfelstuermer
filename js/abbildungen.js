// Abbildungen als SVG, im Code gezeichnet.
import { s, h } from './dom.js';

function text(x, y, inhalt, attrs = {}) {
  const el = s('text', { x, y, ...attrs });
  el.textContent = inhalt;
  return el;
}

/** Achterbahn im Profil: A oben links mit Wagen, B als tiefster Punkt, C niedriger als A. */
function achterbahn(ab) {
  const A = [70, 58], B = [215, 196], C = [330, 118];
  const bahn = `M10,96 C30,70 45,58 ${A[0]},${A[1]} C120,58 160,${B[1]} ${B[0]},${B[1]} `
    + `C265,${B[1]} 290,${C[1]} ${C[0]},${C[1]} C365,${C[1]} 380,150 400,176`;
  const boden = 222;
  const stuetzen = [30, 70, 110, 150, 260, 300, 330, 365].map((x) => s('line', { x1: x, x2: x, y1: boden, y2: 0, class: 'stuetze', 'data-x': x }));
  const punkt = (name, [x, y], dy) => s('g', { class: 'bahnpunkt', 'data-punkt': name },
    s('circle', { cx: x, cy: y, r: 4.5, class: 'bahnpunkt-ort' }),
    s('line', { x1: x, y1: y - 6, x2: x, y2: y + dy + 14, class: 'bahnpunkt-linie' }),
    s('circle', { cx: x, cy: y + dy, r: 15, class: 'bahnpunkt-kreis' }),
    text(x, y + dy + 6, name, { class: 'bahnpunkt-name', 'text-anchor': 'middle' }));
  const svg = s('svg', {
    viewBox: '0 -24 410 260', class: 'abbildung achterbahn', role: 'img',
    'aria-label': `Achterbahn im Profil. A: ${ab.punkte.A}. B: ${ab.punkte.B}. C: ${ab.punkte.C}.`,
  },
  s('defs', {}, s('clipPath', { id: 'unterBahn' }, s('path', { d: `${bahn} L400,${boden} L10,${boden} Z` }))),
  s('g', { 'clip-path': 'url(#unterBahn)' }, ...stuetzen),
  s('line', { x1: 0, x2: 410, y1: boden, y2: boden, class: 'boden' }),
  s('path', { d: bahn, class: 'bahn' }),
  // Wagen auf dem höchsten Punkt A
  s('g', { class: 'wagen', transform: `translate(${A[0]},${A[1]})` },
    s('rect', { x: -19, y: -19, width: 38, height: 14, rx: 4 }),
    s('circle', { cx: -11, cy: -4, r: 4.2, class: 'rad' }), s('circle', { cx: 11, cy: -4, r: 4.2, class: 'rad' })),
  punkt('A', A, -48), punkt('B', B, -40), punkt('C', C, -40));
  return svg;
}

/** Energieflussdiagramm: Kasten „aufgewandte Energie“, Pfeil nach rechts (nutzbar), Pfeil nach unten (nicht nutzbar). */
function fluss(ab) {
  const zahl = (x) => Number((String(x).match(/[\d,.]+/) || ['0'])[0].replace(',', '.'));
  let n = zahl(ab.nutz), r = zahl(ab.rest);
  if (!(n > 0 && r > 0)) { n = 1; r = 1; }
  const T = 110, y0 = 64;
  const tn = (T * n) / (n + r), tr = T - tn;
  const xk = 150;               // rechte Kante des Kastens
  const ri = 22, cx = xk + 22, cy = y0 + T + ri;   // Krümmung des unteren Pfeils
  const ro = ri + tr;
  const spitzeN = Math.max(14, tn * 0.55), spitzeR = Math.max(14, tr * 0.3);
  const xr = 360;
  const nutzPfad = `M${xk},${y0} L${xr},${y0} L${xr},${y0 - spitzeN / 2} L${xr + 40},${y0 + tn / 2} `
    + `L${xr},${y0 + tn + spitzeN / 2} L${xr},${y0 + tn} L${xk},${y0 + tn} Z`;
  const yu = 262;
  const xl = cx + ri, xrr = cx + ro;
  const restPfad = `M${xk},${y0 + tn} L${cx},${y0 + tn} A${ro},${ro} 0 0 1 ${xrr},${cy} L${xrr},${yu} `
    + `L${xrr + spitzeR / 2},${yu} L${(xl + xrr) / 2},${yu + 38} L${xl - spitzeR / 2},${yu} L${xl},${yu} `
    + `L${xl},${cy} A${ri},${ri} 0 0 0 ${cx},${y0 + T} L${xk},${y0 + T} Z`;
  return s('svg', {
    viewBox: '0 0 420 310', class: 'abbildung fluss', role: 'img',
    'aria-label': `Energieflussdiagramm. Aufgewandte Energie: ${ab.auf}. Nutzbare Energie: ${ab.nutz}. Nicht nutzbare Energie: ${ab.rest}.`,
  },
  s('path', { d: restPfad, class: 'fluss-rest' }),
  s('path', { d: nutzPfad, class: 'fluss-nutz' }),
  s('rect', { x: 10, y: y0 - 10, width: xk - 10, height: T + 20, rx: 8, class: 'fluss-kasten' }),
  text(80, y0 + 22, 'aufgewandte', { 'text-anchor': 'middle', class: 'fluss-text' }),
  text(80, y0 + 42, 'Energie', { 'text-anchor': 'middle', class: 'fluss-text' }),
  text(80, y0 + 88, ab.auf, { 'text-anchor': 'middle', class: 'fluss-wert gross' }),
  text(xk + 12, y0 - 30, 'nutzbare Energie', { class: 'fluss-text' }),
  text(xk + 12, y0 - 11, ab.nutz, { class: 'fluss-wert' }),
  text(xrr + 14, cy + 36, 'nicht nutzbare', { class: 'fluss-text' }),
  text(xrr + 14, cy + 56, 'Energie', { class: 'fluss-text' }),
  text(xrr + 14, cy + 78, ab.rest, { class: 'fluss-wert' }));
}

const TYPEN = { achterbahn, fluss };

export function zeichneAbbildung(ab) {
  if (!ab || !TYPEN[ab.typ]) return null;
  return h('figure', { class: `abbildung-rahmen ${ab.typ}` }, TYPEN[ab.typ](ab));
}
