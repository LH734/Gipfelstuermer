// Lehreransicht (?lehrer=1): alle Level mit Lösungen und Fehlerhinweisen, Fehlerkatalog, Freischalten.
import { h, t, leeren } from './dom.js';
import { zeichneAbbildung } from './abbildungen.js';
import { zahlSchoen } from './teile.js';
import { levelDerWelt } from './regeln.js';

const ARTNAME = {
  zahl: 'Zahl', auswahl: 'Auswahl', zuordnen: 'Memory (Zuordnen)', geg_ges: 'Größen-Detektiv (geg./ges.)',
  formel: 'Formel legen', reihenfolge: 'Kette', fehlersuche: 'Konfusius (Fehlersuche)',
};

const REGELN = [
  ['Sterne', 'Gezählt werden Fehlversuche und genutzte Hilfen über alle Teile eines Levels. Keiner ergibt drei Sterne, einer oder zwei ergeben zwei Sterne, mehr ergeben einen Stern. Bei Wiederholung zählt das beste Ergebnis.'],
  ['Rückmeldung', 'Der erste und zweite Fehlversuch zeigen den passenden Hinweis. Nach dem zweiten erscheint zusätzlich die nächste Hilfe. Nach dem dritten wird die Lösung gezeigt.'],
  ['Freischalten', 'Ein Lager öffnet sich, wenn alle Level des vorigen Lagers geschafft sind. Die Zusatzroute öffnet sich nach dem Gipfel.'],
  ['Serie', 'Fünf Teile in Folge im ersten Versuch und ohne Hilfe geben einen Bonusstern.'],
];

function antwort(p) {
  switch (p.typ) {
    case 'zahl':
      return [h('p', {}, h('strong', { text: 'Richtig: ' }), `${zahlSchoen(p.wert)} ${p.einheit || '(ohne Einheit)'} (Toleranz ${Math.round(p.toleranz_rel * 100)} %)`),
        p.fehler.length ? h('table', { class: 'fehler-tabelle' },
          h('thead', {}, h('tr', {}, h('th', { text: 'Eingabe' }), h('th', { text: 'Rückmeldung' }))),
          h('tbody', {}, ...p.fehler.map((f) => h('tr', {}, h('td', { text: zahlSchoen(f.wert) }), t('td', f.hinweis))))) : null];
    case 'auswahl':
      return [h('ul', { class: 'optionen-liste' }, ...p.optionen.map((o, i) => t('li', o, { class: p.richtig.includes(i) ? 'richtig' : '' }))),
        p.mehrfach ? h('p', { class: 'leise', text: 'Mehrfachauswahl' }) : null];
    case 'zuordnen':
      return [h('table', { class: 'zuordnung' }, h('thead', {}, h('tr', {}, ...p.spalten.map((x) => h('th', { text: x })))),
        h('tbody', {}, ...p.zeilen.map((z) => h('tr', {}, ...z.map((x) => t('td', x))))))];
    case 'geg_ges':
      return [h('ul', {}, ...p.angaben.map((a) => t('li', `„${a.text}“: ${a.groesse}`))), t('p', `Gesucht: ${p.gesucht}`)];
    case 'formel':
      return [t('p', `Bausteine: ${p.bausteine.join('   ')}`), ...p.loesungen.map((l) => t('p', `Richtig: ${l.join(' ')}`))];
    case 'reihenfolge':
      return [h('ol', {}, ...p.elemente.map((x) => t('li', x)))];
    case 'fehlersuche':
      return [h('ol', { class: 'rechnung-liste' }, ...p.zeilen.map((z, i) => t('li', z, { class: `vorsatz ${i === p.falsch ? 'richtig' : ''}` })))];
    default: return [];
  }
}

export function zeigeLehrer(app, daten, holeStand, setzeStand) {
  leeren(app);
  const katalog = Object.fromEntries((daten.fehlerkatalog || []).map((f) => [f.id, f]));
  const schalter = h('input', { type: 'checkbox', id: 'frei', checked: holeStand().frei });
  schalter.addEventListener('change', () => setzeStand({ ...holeStand(), frei: schalter.checked }));

  const inhalt = h('nav', { class: 'lehrer-inhalt', 'aria-label': 'Inhalt' },
    ...daten.welten.map((w) => h('a', { href: `#lw-${w.id}`, text: w.lager, onclick: (e) => { e.preventDefault(); document.getElementById(`lw-${w.id}`).scrollIntoView(); } })),
    h('a', { href: '#fk', text: 'Fehlerkatalog', onclick: (e) => { e.preventDefault(); document.getElementById('fk').scrollIntoView(); } }));

  const welten = daten.welten.map((w) => h('section', { class: 'lehrer-welt', id: `lw-${w.id}`, dataset: { welt: w.id } },
    h('h2', { text: `${w.lager}: ${w.name}` }),
    h('ul', { class: 'merke-liste' }, ...w.merke.map((m) => t('li', m))),
    ...levelDerWelt(daten, w.id).map((l) => h('article', { class: 'lehrer-level', dataset: { level: l.id } },
      h('h3', { text: `${l.id} · ${l.art} · ${l.titel}` }),
      h('p', { class: 'leise' },
        `${String(l.minuten).replace('.', ',')} min · Fehlerbilder: `,
        ...l.fehlerbilder.flatMap((id, i) => [i ? ', ' : '', h('abbr', { title: katalog[id]?.kurz || '', text: id })]),
        ' · ', h('a', { href: `#/level/${l.id}`, text: 'Level spielen' })),
      t('p', l.kontext, { class: 'kontext' }),
      zeichneAbbildung(l.abbildung),
      ...l.teile.map((teil) => h('div', { class: 'lehrer-teil' },
        h('p', {}, h('strong', { text: `${teil.id}) ` }), t('span', teil.text), h('span', { class: 'chip', text: ARTNAME[teil.pruefung.typ] })),
        ...antwort(teil.pruefung),
        h('p', { class: 'lehrer-hilfen' }, h('strong', { text: 'Hilfen: ' }), ...teil.hilfen.flatMap((x, i) => [i ? ' | ' : '', t('span', x)])),
        h('div', { class: 'loesung' }, h('p', { class: 'loesung-titel', text: 'Lösung' }), ...teil.loesung.map((z) => t('p', z, { class: 'vorsatz' })))))))));

  const fk = h('section', { class: 'lehrer-welt', id: 'fk' },
    h('h2', { text: 'Fehlerkatalog' }),
    h('table', { class: 'fehler-tabelle' },
      h('thead', {}, h('tr', {}, h('th', { text: 'Nr.' }), h('th', { text: 'Fehler' }), h('th', { text: 'Beispiel' }), h('th', { text: 'Wo' }))),
      h('tbody', {}, ...(daten.fehlerkatalog || []).map((f) => h('tr', {}, h('td', { text: f.id }), t('td', f.kurz), t('td', f.beispiel), h('td', { text: f.wo }))))));

  app.append(h('main', { class: 'seite lehrer-seite' },
    h('header', { class: 'lehrer-kopf' },
      h('h1', { text: `${daten.meta.titel}: Lehreransicht` }),
      h('p', { class: 'leise', text: `${daten.meta.klasse} · Stand ${daten.meta.stand} · ${daten.level.length} Level` }),
      h('label', { class: 'schalter', for: 'frei' }, schalter, h('span', { text: 'Alles freischalten (nur auf diesem Gerät)' })),
      h('div', { class: 'aktionen' }, h('a', { class: 'knopf haupt', href: '#/start', text: 'Zum Spiel' }), h('a', { class: 'knopf', href: '#/karte', text: 'Zur Karte' })),
      h('details', { class: 'regeln' }, h('summary', { text: 'Spielregeln' }),
        ...REGELN.map(([k, v]) => h('p', {}, h('strong', { text: `${k}: ` }), v)),
        h('p', {}, h('strong', { text: 'Memory: ' }), 'Ab dem dritten Fehlversuch rastet bei jedem weiteren Fehlversuch eine richtige Zeile ein. Die ganze Lösung wird dort nicht auf einmal gezeigt.'),
        h('p', {}, h('strong', { text: 'Hilfen: ' }), 'Nur Hilfen über den Knopf zählen für die Sterne. Die Hilfe nach dem zweiten Fehlversuch erscheint von selbst und zählt nicht zusätzlich.')),
      h('p', { class: 'leise', text: 'Keine Auswertung über Geräte hinweg: Das Spiel speichert nur auf dem jeweiligen Gerät.' }),
      inhalt),
    ...welten, fk));
  window.scrollTo(0, 0);
}
