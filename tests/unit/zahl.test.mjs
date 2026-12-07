import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leseZahl, pruefeZahl, deutsch, EINHEITEN_HINWEIS, NICHT_RICHTIG } from '../../js/zahl.js';

const daten = JSON.parse(readFileSync(new URL('../../spiel.json', import.meta.url), 'utf8'));

test('Komma und Punkt als Dezimalzeichen', () => {
  assert.deepEqual(leseZahl('58,86'), [58.86]);
  assert.deepEqual(leseZahl('58.86'), [58.86]);
  assert.deepEqual(leseZahl('0,98'), [0.98]);
  assert.deepEqual(leseZahl(',5'), [0.5]);
  assert.deepEqual(leseZahl('12'), [12]);
});

test('Leerzeichen als Tausendertrennung', () => {
  assert.deepEqual(leseZahl('19 620'), [19620]);
  assert.deepEqual(leseZahl('470 880'), [470880]);
  assert.deepEqual(leseZahl('2 207,25'), [2207.25]);
  assert.deepEqual(leseZahl(' 360 000 '), [360000]);
});

test('negative Zahlen', () => {
  assert.deepEqual(leseZahl('-5'), [-5]);
  assert.deepEqual(leseZahl('−2,5'), [-2.5]);
  assert.deepEqual(leseZahl('- 3'), [-3]);
});

test('mehrdeutiger Punkt: beide Lesarten', () => {
  assert.deepEqual(leseZahl('19.620'), [19620, 19.62]);
  assert.deepEqual(leseZahl('2.500'), [2500, 2.5]);
  assert.deepEqual(leseZahl('0.980'), [0.98]);       // führende Null: kein Tausenderpunkt
  assert.deepEqual(leseZahl('1.5'), [1.5]);          // nicht drei Ziffern
  assert.deepEqual(leseZahl('1234.567'), [1234.567]); // vier Ziffern vor dem Punkt
});

test('Punkt mit Komma und mehrere Punkte', () => {
  assert.deepEqual(leseZahl('2.207,25'), [2207.25]);
  assert.deepEqual(leseZahl('2,207.25'), [2207.25]);
  assert.deepEqual(leseZahl('470.880.000'), [470880000]);
  assert.deepEqual(leseZahl('1.2.3'), []);
});

test('mitgetippte Einheit wird ignoriert', () => {
  assert.deepEqual(leseZahl('90 %'), [90]);
  assert.deepEqual(leseZahl('58,86 N'), [58.86]);
  assert.deepEqual(leseZahl('58,86N'), [58.86]);
  assert.deepEqual(leseZahl('9,81 N/kg'), [9.81]);
  assert.deepEqual(leseZahl('19 620 J'), [19620]);
  assert.deepEqual(leseZahl('2,5 kW'), [2.5]);
});

test('keine Zahl', () => {
  for (const s of ['', '   ', 'N', ',', '.', 'abc', '1,2,3']) assert.deepEqual(leseZahl(s), [], s);
});

const P = { wert: 19620, toleranz_rel: 0.01, fehler: [{ wert: 2000, hinweis: 'Masse' }, { wert: 20000, hinweis: 'g10' }] };

test('mehrdeutiger Punkt wird richtig gewertet, wenn eine Lesart stimmt', () => {
  assert.equal(pruefeZahl(P, '19.620').status, 'richtig');
  assert.equal(pruefeZahl({ wert: 19.62, toleranz_rel: 0.01 }, '19.620').status, 'richtig');
  assert.equal(pruefeZahl({ wert: 2207.25, toleranz_rel: 0.01 }, '2.207,25').status, 'richtig');
});

test('Toleranz 1 %', () => {
  assert.equal(pruefeZahl(P, '19620').status, 'richtig');
  assert.equal(pruefeZahl(P, '19816').status, 'richtig');   // +0,999 %
  assert.equal(pruefeZahl(P, '19424').status, 'richtig');   // −0,999 %
  assert.equal(pruefeZahl(P, '19400').status, 'falsch');    // −1,12 %
  assert.equal(pruefeZahl({ wert: 58.86, toleranz_rel: 0.01 }, '58,9').status, 'richtig');
  assert.equal(pruefeZahl({ wert: 58.86, toleranz_rel: 0.01 }, '-58,86').status, 'falsch');
});

test('fehler[]-Werte liefern ihren Hinweis (auch innerhalb der Toleranz)', () => {
  assert.deepEqual(pruefeZahl(P, '2000').hinweis, 'Masse');
  assert.deepEqual(pruefeZahl(P, '2010').hinweis, 'Masse');
  assert.deepEqual(pruefeZahl(P, '20 000').hinweis, 'g10');
  assert.equal(pruefeZahl(P, '20.000').hinweis, 'g10');
});

test('Einheitenfehler: Faktor 10, 60, 100, 1000, 3600 und Kehrwerte', () => {
  const p = { wert: 50, toleranz_rel: 0.01, fehler: [] };
  for (const k of [10, 60, 100, 1000, 3600]) {
    assert.equal(pruefeZahl(p, deutsch(50 * k)).status, 'einheit', `mal ${k}`);
    assert.equal(pruefeZahl(p, deutsch(50 / k)).status, 'einheit', `durch ${k}`);
    assert.equal(pruefeZahl(p, deutsch(50 / k)).hinweis, EINHEITEN_HINWEIS);
  }
  assert.equal(pruefeZahl(p, '51').status, 'falsch'); // 2 % daneben, kein Faktor
  assert.equal(pruefeZahl(p, '7').hinweis, NICHT_RICHTIG);
  assert.equal(pruefeZahl(p, '').status, 'leer');
});

test('fehler[] hat Vorrang vor dem Einheitenfehler', () => {
  const p = { wert: 0.9, toleranz_rel: 0.01, fehler: [{ wert: 9, hinweis: 'unten' }] };
  assert.equal(pruefeZahl(p, '9').hinweis, 'unten');
  assert.equal(pruefeZahl(p, '90').status, 'einheit');
});

// ---------------------------------------------------------------- alle zahl-Teile aus spiel.json
const zahlTeile = daten.level.flatMap((l) => l.teile.filter((t) => t.pruefung.typ === 'zahl').map((t) => [`${l.id}${t.id}`, t.pruefung]));

test('spiel.json enthält 25 zahl-Teile', () => assert.equal(zahlTeile.length, 25));

for (const [id, p] of zahlTeile) {
  test(`${id}: richtiger Wert wird angenommen`, () => {
    assert.equal(pruefeZahl(p, deutsch(p.wert)).status, 'richtig');
    assert.equal(pruefeZahl(p, String(p.wert)).status, 'richtig');
    if (p.einheit) assert.equal(pruefeZahl(p, `${deutsch(p.wert)} ${p.einheit}`).status, 'richtig');
  });
  for (const f of p.fehler) {
    test(`${id}: Fehlerwert ${f.wert} liefert genau seinen Hinweis`, () => {
      const r = pruefeZahl(p, deutsch(f.wert));
      assert.equal(r.status, 'fehler');
      assert.equal(r.hinweis, f.hinweis);
      assert.equal(r.fehlerwert, f.wert);
    });
  }
}
