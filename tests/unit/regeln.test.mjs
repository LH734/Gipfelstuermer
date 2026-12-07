import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  sterneFuer, neuerStand, standPruefen, levelAbschliessen, serieNachTeil, weltOffen, weltZustand,
  weltGeschafft, sterneWelt, gipfelErreicht, TeilVerlauf, mischenUngleich, levelDerWelt,
} from '../../js/regeln.js';
import { pruefeDaten } from '../../js/daten.js';

const daten = JSON.parse(readFileSync(new URL('../../spiel.json', import.meta.url), 'utf8'));
const alleSchaffen = (stand, wid, sterne = 1) =>
  levelDerWelt(daten, wid).reduce((s, l) => levelAbschliessen(s, l.id, sterne), stand);

test('Sterne: 0 → 3, 1 und 2 → 2, 3 und mehr → 1', () => {
  assert.equal(sterneFuer(0), 3);
  assert.equal(sterneFuer(1), 2);
  assert.equal(sterneFuer(2), 2);
  assert.equal(sterneFuer(3), 1);
  assert.equal(sterneFuer(12), 1);
});

test('bestes Ergebnis bei Wiederholung', () => {
  let s = levelAbschliessen(neuerStand(), 'G1', 2);
  s = levelAbschliessen(s, 'G1', 1);
  assert.equal(s.level.G1.sterne, 2);
  s = levelAbschliessen(s, 'G1', 3);
  assert.equal(s.level.G1.sterne, 3);
});

test('Serie: fünf saubere Teile geben einen Bonusstern, dann neu zählen', () => {
  let s = neuerStand(), r;
  for (let i = 0; i < 4; i++) { r = serieNachTeil(s, true); s = r.stand; assert.equal(r.neuerBonus, false); }
  assert.equal(s.serie.laufend, 4);
  r = serieNachTeil(s, true); s = r.stand;
  assert.equal(r.neuerBonus, true);
  assert.deepEqual(s.serie, { laufend: 0, bonus: 1 });
  for (let i = 0; i < 3; i++) s = serieNachTeil(s, true).stand;
  s = serieNachTeil(s, false).stand;
  assert.deepEqual(s.serie, { laufend: 0, bonus: 1 });
  for (let i = 0; i < 10; i++) s = serieNachTeil(s, true).stand;
  assert.deepEqual(s.serie, { laufend: 0, bonus: 3 });
});

test('Freischalten: nur das Basislager ist am Anfang offen', () => {
  const s = neuerStand();
  assert.equal(weltOffen(daten, s, 'G'), true);
  for (const w of ['A', 'E', 'N', 'L', 'X', 'Z']) assert.equal(weltOffen(daten, s, w), false, w);
});

test('Freischalten: ein Lager öffnet sich erst, wenn alle Level des vorigen geschafft sind', () => {
  let s = levelAbschliessen(neuerStand(), 'G1', 3);
  s = levelAbschliessen(s, 'G2', 3);
  assert.equal(weltOffen(daten, s, 'A'), false);
  s = levelAbschliessen(s, 'G3', 1);
  assert.equal(weltOffen(daten, s, 'A'), true);
  assert.equal(weltZustand(daten, s, 'G'), 'geschafft');
  assert.equal(weltZustand(daten, s, 'A'), 'offen');
  assert.equal(weltZustand(daten, s, 'E'), 'gesperrt');
  assert.equal(weltOffen(daten, s, 'E'), false);
});

test('Zusatzroute erst nach dem Gipfel', () => {
  let s = neuerStand();
  for (const w of ['G', 'A', 'E', 'N', 'L']) s = alleSchaffen(s, w);
  assert.equal(weltOffen(daten, s, 'X'), true);
  assert.equal(weltOffen(daten, s, 'Z'), false);
  assert.equal(gipfelErreicht(daten, s), false);
  s = alleSchaffen(s, 'X');
  assert.equal(gipfelErreicht(daten, s), true);
  assert.equal(weltOffen(daten, s, 'Z'), true);
});

test('Lehrerschalter schaltet alles frei', () => {
  const s = { ...neuerStand(), frei: true };
  for (const w of daten.welten) assert.equal(weltOffen(daten, s, w.id), true);
});

test('Sterne je Lager', () => {
  let s = levelAbschliessen(neuerStand(), 'G1', 3);
  s = levelAbschliessen(s, 'G3', 1);
  assert.deepEqual(sterneWelt(daten, s, 'G'), { erreicht: 4, moeglich: 9 });
  assert.equal(weltGeschafft(daten, s, 'G'), false);
});

test('Stand reparieren', () => {
  assert.deepEqual(standPruefen(null), neuerStand());
  const s = standPruefen({ gestartet: true, level: { G1: { sterne: 5 }, G2: { sterne: 2 }, G3: 'x' }, serie: { laufend: 9, bonus: -1 } });
  assert.deepEqual(s.level, { G2: { sterne: 2 } });
  assert.deepEqual(s.serie, { laufend: 4, bonus: 0 });
});

test('Teil: Fehlversuche, automatische Hilfe nach dem zweiten, Lösung nach dem dritten', () => {
  const v = new TeilVerlauf(2);
  let r = v.fehlversuch();
  assert.deepEqual(r, { autoHilfe: -1, loesung: false, zeileEinrasten: false });
  r = v.fehlversuch();
  assert.deepEqual(r, { autoHilfe: 0, loesung: false, zeileEinrasten: false });
  assert.equal(v.hilfen, 0, 'automatische Hilfe zählt nicht');
  r = v.fehlversuch();
  assert.equal(r.loesung, true);
  assert.equal(v.erledigt, true);
  assert.equal(v.aufgeloest, true);
  assert.equal(v.abzuege, 3);
  assert.equal(v.sauber, false);
});

test('Teil: Hilfe-Knopf zählt und ist begrenzt', () => {
  const v = new TeilVerlauf(1);
  assert.equal(v.hilfeHolen(), 0);
  assert.equal(v.hilfeHolen(), -1);
  assert.equal(v.hilfen, 1);
  assert.equal(v.fehlversuch().autoHilfe, -1);
  assert.equal(v.fehlversuch().autoHilfe, -1, 'keine weitere Hilfe vorhanden');
  v.richtig();
  assert.equal(v.abzuege, 3);
  assert.equal(v.sauber, false);
});

test('Teil: sauber im ersten Versuch ohne Hilfe', () => {
  const v = new TeilVerlauf(2);
  v.richtig();
  assert.equal(v.sauber, true);
  assert.equal(v.abzuege, 0);
});

test('Memory: ab dem dritten Fehlversuch rastet je eine Zeile ein, keine Gesamtlösung', () => {
  const v = new TeilVerlauf(1, { memory: true });
  assert.equal(v.fehlversuch().zeileEinrasten, false);
  assert.equal(v.fehlversuch().zeileEinrasten, false);
  let r = v.fehlversuch();
  assert.equal(r.zeileEinrasten, true);
  assert.equal(r.loesung, false);
  assert.equal(v.erledigt, false);
  assert.equal(v.fehlversuch().zeileEinrasten, true);
  v.memoryFertig();
  assert.equal(v.erledigt, true);
  assert.equal(v.abzuege, 4);
});

test('Mischen ändert die Reihenfolge', () => {
  for (let i = 0; i < 50; i++) assert.notDeepEqual(mischenUngleich([1, 2, 3, 4]), [1, 2, 3, 4]);
  assert.deepEqual(mischenUngleich([1]), [1]);
});

test('Datenprüfung: spiel.json ist fehlerfrei', () => {
  assert.deepEqual(pruefeDaten(daten), []);
  assert.equal(daten.level.length, 21);
  assert.equal(daten.level.reduce((s, l) => s + l.teile.length, 0), 63);
});

test('Datenprüfung findet Fehler', () => {
  const d = structuredClone(daten);
  d.level[1].id = 'G1';
  d.level[2].welt = 'Q';
  d.level[2].teile[1].pruefung.richtig = [7];
  d.level[2].teile[0].pruefung.falsch = 9;
  d.level[5].kontext = d.level[5].kontext.replace('250 kg', '');
  const f = pruefeDaten(d);
  assert.ok(f.some((x) => x.includes('G1 kommt doppelt')), f.join('\n'));
  assert.ok(f.some((x) => x.includes('Welt Q')));
  assert.ok(f.some((x) => x.includes('richtig-Index 7')));
  assert.ok(f.some((x) => x.includes('falsch-Index 9')));
  assert.ok(f.some((x) => x.includes('250 kg')));
  assert.deepEqual(pruefeDaten(null), ['Die Datei enthält keine Daten.']);
});
