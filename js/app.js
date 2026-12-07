// Gipfelstürmer: Bildschirme und Ablauf.
import { h, t, leeren, animiere, sterneZeile, stern, haken, schloss, zelt, flagge, pfeilLinks } from './dom.js';
import { ladeDaten } from './daten.js';
import {
  sterneFuer, levelAbschliessen, serieNachTeil, weltOffen, weltZustand, sterneWelt, levelDerWelt,
  levelGeschafft, gipfelErreicht, GIPFEL, ZUSATZ, SERIE_LAENGE, neuerStand,
} from './regeln.js';
import { laden, speichern, loeschen, speicherVerfuegbar } from './speicher.js';
import { baueTeil } from './teile.js';
import { zeichneAbbildung } from './abbildungen.js';
import { zeigeLehrer } from './lehrer.js';

const LEHRER = new URLSearchParams(location.search).get('lehrer') === '1';
const app = document.getElementById('app');
let daten = null;
let stand = laden();

function setze(neu) { stand = neu; speichern(stand); }
const welt = (wid) => daten.welten.find((w) => w.id === wid);
const levelVon = (lid) => daten.level.find((l) => l.id === lid);
const navigiere = (pfad) => { location.hash = pfad; };

// ---------------------------------------------------------------- Rahmen

function seite(klasse, ...inhalt) {
  leeren(app);
  const s = h('main', { class: `seite ${klasse}`, tabindex: '-1' }, ...inhalt);
  app.append(s);
  window.scrollTo(0, 0);
  s.focus({ preventScroll: true });
  return s;
}

function kopfzeile(zurueck, titel, rechts = null) {
  return h('header', { class: 'kopfzeile' },
    zurueck ? h('a', { class: 'zurueck', href: zurueck.href }, pfeilLinks(), h('span', { text: zurueck.text })) : h('span'),
    titel ? h('span', { class: 'kopf-titel', text: titel }) : null,
    rechts || h('span'));
}

function lehrerLeiste() {
  return LEHRER ? h('nav', { class: 'lehrer-leiste' }, h('span', { text: 'Lehreransicht aktiv' }),
    h('a', { href: '#/lehrer', text: 'Zur Übersicht' })) : null;
}

// ---------------------------------------------------------------- Start

function zeigeStart() {
  const m = daten.meta;
  const weiter = stand.gestartet;
  const bestaetigung = h('div', { class: 'bestaetigung', hidden: true, role: 'alertdialog', 'aria-label': 'Neu starten' },
    h('p', { text: 'Dein ganzer Fortschritt auf diesem Gerät wird gelöscht. Willst du wirklich neu starten?' }),
    h('div', { class: 'aktionen' },
      h('button', { class: 'knopf warnung', type: 'button', text: 'Ja, neu starten', onclick: () => { loeschen(); stand = neuerStand(); zeigeStart(); } }),
      h('button', { class: 'knopf', type: 'button', text: 'Abbrechen', onclick: () => { bestaetigung.hidden = true; neu.hidden = false; } })));
  const neu = h('button', { class: 'knopf leise', type: 'button', text: 'Neu starten', hidden: !weiter,
    onclick: () => { bestaetigung.hidden = false; neu.hidden = true; } });
  seite('start',
    lehrerLeiste(),
    h('div', { class: 'start-buehne' },
      bergSilhouette(),
      h('div', { class: 'start-inhalt' },
        h('p', { class: 'start-klasse', text: m.klasse }),
        h('h1', { class: 'start-titel', text: m.titel }),
        h('p', { class: 'start-untertitel', text: m.untertitel }),
        h('p', { class: 'start-text', text: 'Steige vom Basislager bis zum Gipfel. Löse in jedem Lager alle Aufgaben, dann öffnet sich das nächste Lager.' }),
        t('p', m.hinweis_rechnen, { class: 'start-hinweis' }),
        speicherVerfuegbar() ? null : h('p', { class: 'start-hinweis warnung-text', text: 'Auf diesem Gerät kann der Fortschritt nicht gespeichert werden. Das Spiel läuft trotzdem.' }),
        h('div', { class: 'aktionen' },
          h('button', { class: 'knopf haupt gross', type: 'button', text: weiter ? 'Weiter' : 'Aufbruch',
            onclick: () => { setze({ ...stand, gestartet: true }); navigiere('#/karte'); } }),
          neu),
        bestaetigung)));
}

function bergSilhouette() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 22 400 138');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'berg-silhouette');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<path class="berg-hinten" d="M0,160 L70,82 L120,112 L200,30 L262,92 L300,70 L400,150 L400,160 Z"/>'
    + '<path class="berg-vorn" d="M0,160 L90,110 L150,132 L230,78 L300,124 L350,108 L400,140 L400,160 Z"/>'
    + '<path class="berg-schnee" d="M200,30 L218,48 L208,46 L200,56 L191,45 L183,48 Z"/>';
  return svg;
}

// ---------------------------------------------------------------- Karte

function stationsIcon(w, zustand) {
  if (zustand === 'gesperrt') return schloss();
  if (zustand === 'geschafft') return haken();
  return w.id === GIPFEL ? flagge() : zelt();
}

function zeigeKarte() {
  const reihe = daten.welten.filter((w) => w.id !== ZUSATZ).reverse(); // Gipfel oben
  const zusatz = welt(ZUSATZ);
  let zustandAlt = {};
  try { zustandAlt = JSON.parse(sessionStorage.getItem('gs-zustaende') || '{}'); } catch (e) { /* ohne Animation */ }
  const zustaende = {};

  const station = (w, i, extra = '') => {
    const z = weltZustand(daten, stand, w.id);
    zustaende[w.id] = z;
    const { erreicht, moeglich } = sterneWelt(daten, stand, w.id);
    const inhalt = [
      h('span', { class: 'station-punkt' }, stationsIcon(w, z)),
      h('span', { class: 'station-text' },
        h('span', { class: 'station-lager', text: w.lager }),
        h('span', { class: 'station-name', text: w.id === GIPFEL || w.id === ZUSATZ ? w.thema : w.name }),
        h('span', { class: 'station-sterne' }, stern(erreicht > 0), h('span', { text: `${erreicht} von ${moeglich}` })),
        h('span', { class: `station-zustand ${z}`, text: z })),
    ];
    const attrs = { class: `station ${z} ${extra} ${i % 2 ? 'rechts' : 'links'}`, dataset: { welt: w.id }, 'aria-label': `${w.lager}, ${w.name}, ${z}, ${erreicht} von ${moeglich} Sternen` };
    const el = z === 'gesperrt' ? h('div', { ...attrs, 'aria-disabled': 'true' }, ...inhalt) : h('a', { ...attrs, href: `#/lager/${w.id}` }, ...inhalt);
    if (zustandAlt[w.id] === 'gesperrt' && z !== 'gesperrt') setTimeout(() => animiere(el, 'freigeschaltet', 400), 100);
    return el;
  };

  const pfad = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  pfad.setAttribute('class', 'pfad');
  pfad.setAttribute('aria-hidden', 'true');
  const stationen = h('div', { class: 'stationen' },
    h('div', { class: 'zusatz-reihe' }, station(zusatz, 1, 'zusatz')),
    ...reihe.map((w, i) => station(w, i)));
  const bonus = stand.serie.bonus;
  const karte = h('div', { class: 'karte' }, pfad, stationen);
  seite('karten-seite',
    lehrerLeiste(),
    kopfzeile({ href: '#/start', text: 'Start' }, 'Deine Route'),
    h('div', { class: 'karten-kopf' },
      h('p', { class: 'bonus' }, stern(bonus > 0, 'bonus-stern'), h('span', { text: `Bonussterne: ${bonus}` })),
      h('p', { class: 'serie-info', text: `Serie: ${stand.serie.laufend} von ${SERIE_LAENGE} Teilen ohne Fehler und ohne Hilfe` }),
      gipfelErreicht(daten, stand) ? h('a', { class: 'knopf haupt', href: '#/gipfel', text: 'Gipfelbild ansehen' }) : null),
    karte);
  try { sessionStorage.setItem('gs-zustaende', JSON.stringify(zustaende)); } catch (e) { /* ohne Animation */ }
  const zeichne = () => pfadZeichnen(karte, pfad);
  requestAnimationFrame(zeichne);
  const ro = new ResizeObserver(zeichne);
  ro.observe(karte);
  // Das aktuelle Lager ins Bild holen, wenn es unterhalb des sichtbaren Bereichs liegt
  const ziel = karte.querySelector('.station.offen:not(.zusatz)') || karte.querySelector('.station.offen');
  if (ziel && ziel.getBoundingClientRect().bottom > window.innerHeight) ziel.scrollIntoView({ block: 'center' });
}

/** Pfad durch die Stationspunkte, von unten nach oben, Zusatzroute als gestrichelter Abzweig. */
function pfadZeichnen(karte, svg) {
  if (!karte.isConnected) return;
  const r = karte.getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
  svg.setAttribute('width', r.width);
  svg.setAttribute('height', r.height);
  const mitte = (el) => {
    const b = el.querySelector('.station-punkt').getBoundingClientRect();
    return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2];
  };
  const haupt = [...karte.querySelectorAll('.station:not(.zusatz)')].reverse(); // unten → oben
  const punkte = haupt.map(mitte);
  let d = '';
  punkte.forEach(([x, y], i) => {
    if (!i) { d = `M${x},${y}`; return; }
    const [px, py] = punkte[i - 1];
    const my = (py + y) / 2;
    d += ` C${px},${my} ${x},${my} ${x},${y}`;
  });
  const z = mitte(karte.querySelector('.station.zusatz'));
  const g = punkte[punkte.length - 1];
  const geschafft = haupt.map((el) => el.classList.contains('geschafft'));
  let teilD = '';
  punkte.forEach(([x, y], i) => {
    if (i && geschafft[i - 1]) {
      const [px, py] = punkte[i - 1];
      const my = (py + y) / 2;
      teilD += ` M${px},${py} C${px},${my} ${x},${my} ${x},${y}`;
    }
  });
  svg.innerHTML = `<path class="pfad-linie" d="${d}"/><path class="pfad-geschafft" d="${teilD}"/>`
    + `<path class="pfad-abzweig" d="M${g[0]},${g[1]} C${g[0]},${(g[1] + z[1]) / 2} ${z[0]},${(g[1] + z[1]) / 2} ${z[0]},${z[1]}"/>`;
}

// ---------------------------------------------------------------- Lager

function zeigeLager(wid) {
  const w = welt(wid);
  if (!w || !weltOffen(daten, stand, wid)) { navigiere('#/karte'); return; }
  const merke = h('details', { class: 'merkkarte', open: true },
    h('summary', {}, h('span', { text: 'Merkkarte' })),
    h('ul', {}, ...w.merke.map((m) => t('li', m))));
  const kacheln = levelDerWelt(daten, wid).map((l) => {
    const st = stand.level[l.id]?.sterne || 0;
    return h('a', { class: `level-kachel ${st ? 'geschafft' : ''}`, href: `#/level/${l.id}`, dataset: { level: l.id } },
      h('span', { class: 'level-art', text: l.art }),
      h('span', { class: 'level-titel', text: l.titel }),
      h('span', { class: 'level-fuss' }, sterneZeile(st), st ? h('span', { class: 'chip chip-ok' }, haken(), 'geschafft') : h('span', { class: 'chip', text: `${l.teile.length} Teile` })));
  });
  const { erreicht, moeglich } = sterneWelt(daten, stand, wid);
  seite(`lager-seite`,
    lehrerLeiste(),
    kopfzeile({ href: '#/karte', text: 'Karte' }, null),
    h('div', { class: 'lager-kopf' },
      h('p', { class: 'lager-name', text: w.lager }),
      h('h1', { text: w.name === w.lager ? w.thema : w.name }),
      h('p', { class: 'lager-thema', text: w.name === w.lager ? '' : w.thema }),
      h('p', { class: 'lager-sterne' }, stern(erreicht > 0), h('span', { text: `${erreicht} von ${moeglich} Sternen` }))),
    merke,
    h('div', { class: 'level-liste' }, ...kacheln));
  app.querySelector('.seite').dataset.welt = wid;
}

// ---------------------------------------------------------------- Level

function zeigeLevel(lid) {
  const level = levelVon(lid);
  if (!level || !weltOffen(daten, stand, level.welt)) { navigiere('#/karte'); return; }
  const w = welt(level.welt);
  const kontextEl = t('p', level.kontext, { class: 'kontext' });
  const serieEl = h('span', { class: 'serie-anzeige', 'aria-live': 'polite' });
  const toast = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite', hidden: true });
  const teileEl = h('div', { class: 'teile' });
  const verlaeufe = [];
  const serieZeigen = () => {
    leeren(serieEl);
    serieEl.append(h('span', { class: 'serie-titel', text: 'Serie' }));
    for (let i = 0; i < SERIE_LAENGE; i++) serieEl.append(h('span', { class: `serie-punkt ${i < stand.serie.laufend ? 'an' : ''}` }));
    serieEl.setAttribute('aria-label', `Serie: ${stand.serie.laufend} von ${SERIE_LAENGE}`);
  };
  serieZeigen();

  const s = seite('level-seite',
    lehrerLeiste(),
    kopfzeile({ href: `#/lager/${w.id}`, text: w.lager }, null, serieEl),
    h('div', { class: 'level-kopf' },
      h('p', { class: 'level-art-gross', text: `${level.art} · ${level.id}` }),
      h('h1', { text: level.titel })),
    h('div', { class: 'aufgabe' }, kontextEl, zeichneAbbildung(level.abbildung)),
    teileEl, toast);
  s.dataset.welt = w.id;
  s.dataset.level = level.id;

  let i = 0;
  const naechster = () => {
    if (i >= level.teile.length) { abschluss(); return; }
    const teil = level.teile[i];
    const { el } = baueTeil(teil, {
      level, kontextEl, tol: daten.meta.toleranz_rel,
      onFertig: (v) => {
        verlaeufe.push(v);
        const r = serieNachTeil(stand, v.sauber);
        setze(r.stand);
        serieZeigen();
        if (r.neuerBonus) {
          toast.hidden = false;
          leeren(toast).append(stern(true, 'bonus-stern'), h('span', { text: 'Bonusstern: fünf Teile in Folge ohne Fehler und ohne Hilfe.' }));
          animiere(toast, 'erscheinen', 300);
          setTimeout(() => { toast.hidden = true; }, 4000);
        }
      },
      onWeiter: () => { i++; naechster(); },
    });
    teileEl.append(el);
    if (i > 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const abschluss = () => {
    const abzuege = verlaeufe.reduce((a, v) => a + v.abzuege, 0);
    const sterne = sterneFuer(abzuege);
    const offenVorher = Object.fromEntries(daten.welten.map((x) => [x.id, weltOffen(daten, stand, x.id)]));
    const gipfelVorher = gipfelErreicht(daten, stand);
    setze(levelAbschliessen(stand, level.id, sterne));
    const bestes = stand.level[level.id].sterne;
    const neuOffen = daten.welten.filter((x) => !offenVorher[x.id] && weltOffen(daten, stand, x.id));
    const gipfelNeu = !gipfelVorher && gipfelErreicht(daten, stand);
    const geschwister = levelDerWelt(daten, level.welt);
    const naechstes = geschwister.slice(geschwister.indexOf(level) + 1).find((l) => !levelGeschafft(stand, l.id))
      || geschwister.find((l) => !levelGeschafft(stand, l.id));

    const sterneEl = sterneZeile(sterne);
    sterneEl.classList.add('gross');
    const knoepfe = [];
    if (gipfelNeu) knoepfe.push(h('a', { class: 'knopf haupt', href: '#/gipfel', text: 'Zum Gipfel' }));
    if (naechstes) knoepfe.push(h('a', { class: `knopf ${knoepfe.length ? '' : 'haupt'}`, href: `#/level/${naechstes.id}`, text: 'Nächstes Level' }));
    knoepfe.push(h('a', { class: `knopf ${knoepfe.length ? '' : 'haupt'}`, href: neuOffen.length ? '#/karte' : `#/lager/${w.id}`, text: neuOffen.length ? 'Zur Karte' : 'Zur Levelübersicht' }));
    if (neuOffen.length && !gipfelNeu) knoepfe.push(h('a', { class: 'knopf', href: `#/lager/${w.id}`, text: 'Zur Levelübersicht' }));
    const box = h('section', { class: 'abschluss erscheinen', role: 'status' },
      h('h2', { text: 'Level geschafft' }),
      sterneEl,
      h('p', { text: abzuege ? `Fehlversuche und Hilfen: ${abzuege}` : 'Alles im ersten Versuch und ohne Hilfe.' }),
      bestes > sterne ? h('p', { class: 'leise', text: `Dein bestes Ergebnis bleibt: ${bestes} Sterne.` }) : null,
      ...neuOffen.map((x) => h('p', { class: 'freigeschaltet-text' }, zelt(), h('span', { text: `${x.lager} ist jetzt offen.` }))),
      h('div', { class: 'aktionen' }, ...knoepfe));
    teileEl.append(box);
    [...sterneEl.querySelectorAll('.stern.voll')].forEach((st, k) => setTimeout(() => st.classList.add('pop'), 120 * k));
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    box.querySelector('.knopf')?.focus({ preventScroll: true });
  };

  naechster();
}

// ---------------------------------------------------------------- Gipfel

function zeigeGipfel() {
  if (!gipfelErreicht(daten, stand) && !LEHRER) { navigiere('#/karte'); return; }
  const kern = daten.welten.filter((w) => w.id !== ZUSATZ);
  let summe = 0, max = 0;
  const zeilen = kern.map((w) => {
    const { erreicht, moeglich } = sterneWelt(daten, stand, w.id);
    summe += erreicht; max += moeglich;
    return h('li', { class: 'gipfel-zeile', dataset: { welt: w.id } },
      h('span', { class: 'gipfel-lager', text: w.lager }), h('span', { class: 'gipfel-name', text: w.name === w.lager ? w.thema : w.name }),
      h('span', { class: 'gipfel-sterne' }, stern(erreicht > 0), h('span', { text: `${erreicht} von ${moeglich}` })));
  });
  const z = sterneWelt(daten, stand, ZUSATZ);
  seite('gipfel-seite',
    lehrerLeiste(),
    kopfzeile({ href: '#/karte', text: 'Karte' }, null),
    h('div', { class: 'gipfel-buehne' }, bergSilhouette(), flagge('gipfel-flagge')),
    h('h1', { class: 'gipfel-titel', text: 'Gipfel erreicht' }),
    h('p', { class: 'gipfel-summe' }, stern(true), h('span', { text: `${summe} von ${max} Sternen` }),
      h('span', { class: 'gipfel-bonus' }, stern(stand.serie.bonus > 0, 'bonus-stern'), `Bonussterne: ${stand.serie.bonus}`)),
    h('ul', { class: 'gipfel-liste' }, ...zeilen,
      z.erreicht ? h('li', { class: 'gipfel-zeile', dataset: { welt: ZUSATZ } }, h('span', { class: 'gipfel-lager', text: 'Zusatzroute' }), h('span'),
        h('span', { class: 'gipfel-sterne' }, stern(true), h('span', { text: `${z.erreicht} von ${z.moeglich}` }))) : null),
    h('div', { class: 'zusatz-hinweis' },
      h('p', { text: 'Die Zusatzroute ist jetzt offen: drei Aufgaben mit mehreren Schritten wie in der Leistungskontrolle.' }),
      h('a', { class: 'knopf haupt', href: `#/lager/${ZUSATZ}`, text: 'Zur Zusatzroute' })));
}

// ---------------------------------------------------------------- Router

function route() {
  if (!daten) return;
  const [, art, id] = (location.hash || '').split('/');
  if (LEHRER && (!art || art === 'lehrer')) {
    zeigeLehrer(app, daten, () => stand, (s) => setze(s));
    return;
  }
  if (art === 'karte') zeigeKarte();
  else if (art === 'lager') zeigeLager(id);
  else if (art === 'level') zeigeLevel(id);
  else if (art === 'gipfel') zeigeGipfel();
  else zeigeStart();
}

function fehlerAnzeigen(fehler) {
  leeren(app).append(h('main', { class: 'seite fehler-seite' },
    h('h1', { text: 'Das Spiel kann nicht starten' }),
    h('p', { text: 'Beim Laden der Aufgaben ist ein Fehler aufgetreten:' }),
    h('ul', {}, ...fehler.map((f) => h('li', { text: f })))));
}

async function start() {
  const { daten: d, fehler } = await ladeDaten('spiel.json');
  if (!d) { fehlerAnzeigen(fehler); return; }
  daten = d;
  document.title = d.meta.titel;
  window.addEventListener('hashchange', route);
  route();
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

start();
