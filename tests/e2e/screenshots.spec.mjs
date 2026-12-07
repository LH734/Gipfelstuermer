// Screenshots für die Abnahme in allen drei Bildschirmgrößen (abnahme/screenshots/<groesse>/…).
import { test, expect } from '@playwright/test';
import { daten, setzeStand, standMit, levelDer, aktiverTeil, loeseTeil, klickeDaten, pruefeBreite } from './hilfen.mjs';

const level = (id) => daten.level.find((l) => l.id === id);
const pfad = (info, name) => `abnahme/screenshots/${info.project.name}/${name}.png`;
const voll = { fullPage: true, animations: 'disabled' };
const alle = levelDer('G', 'A', 'E', 'N', 'L', 'X', 'Z');
const mitFrei = standMit(levelDer('G', 'A'), { frei: false });

async function bild(page, info, name) {
  await page.waitForTimeout(450); // Animationen (höchstens 400 ms) abwarten
  await pruefeBreite(page, name);
  await page.screenshot({ path: pfad(info, name), ...voll });
}

async function zuTeil(page, lid, index) {
  for (const teil of level(lid).teile.slice(0, index)) {
    await loeseTeil(page, level(lid), teil);
    await aktiverTeil(page).getByRole('button', { name: 'Weiter' }).click();
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

test('01 Start', async ({ page }, info) => {
  await setzeStand(page, null);
  await page.goto('./');
  await bild(page, info, '01-start');
});

test('02 Karte teilweise freigeschaltet', async ({ page }, info) => {
  await setzeStand(page, standMit([...levelDer('G'), 'A1', 'A2', 'A3'], { serie: { laufend: 3, bonus: 1 }, level: { G1: { sterne: 3 }, G2: { sterne: 2 }, G3: { sterne: 3 }, A1: { sterne: 3 }, A2: { sterne: 1 }, A3: { sterne: 2 }, E1: { sterne: 3 } } }));
  await page.goto('./#/karte');
  await bild(page, info, '02-karte');
});

test('03 Lager mit Merkkarte', async ({ page }, info) => {
  await setzeStand(page, mitFrei);
  await page.goto('./#/lager/E');
  await bild(page, info, '03-lager');
});

test('04 Memory (G1)', async ({ page }, info) => {
  await setzeStand(page, mitFrei);
  await page.goto('./#/level/G1');
  const p = level('G1').teile[0].pruefung;
  const t = aktiverTeil(page);
  for (let s = 0; s < 3; s++) await klickeDaten(t, `.mkarte[data-spalte="${s}"]`, 'wert', p.zeilen[1][s]);
  await klickeDaten(t, '.mkarte[data-spalte="0"]', 'wert', p.zeilen[0][0]);
  await bild(page, info, '04-memory');
});

test('05 Blitzrunde mit Fehler-Rückmeldung (G2)', async ({ page }, info) => {
  await setzeStand(page, mitFrei);
  await page.goto('./#/level/G2');
  const t = aktiverTeil(page);
  await t.locator('.zahl-feld').fill('60');
  await t.getByRole('button', { name: 'Prüfen', exact: true }).click();
  await t.locator('.zahl-feld').fill('6');
  await t.getByRole('button', { name: 'Prüfen', exact: true }).click();
  await bild(page, info, '05-fehler-rueckmeldung');
});

test('06 Konfusius (G3)', async ({ page }, info) => {
  await setzeStand(page, mitFrei);
  await page.goto('./#/level/G3');
  await aktiverTeil(page).locator('.rechenzeile[data-index="2"]').click();
  await bild(page, info, '06-konfusius');
});

test('07 Mission: Größen-Detektiv (A3)', async ({ page }, info) => {
  await setzeStand(page, mitFrei);
  await page.goto('./#/level/A3');
  const p = level('A3').teile[0].pruefung;
  const t = aktiverTeil(page);
  await page.locator('.angabe[data-angabe="0"]').click();
  await klickeDaten(t, '.symbolwahl .symbol', 'symbol', p.angaben[0].groesse);
  await page.locator('.angabe[data-angabe="2"]').click();
  await klickeDaten(t, '.symbolwahl .symbol', 'symbol', p.angaben[2].groesse);
  await page.locator('.angabe[data-angabe="1"]').click();
  await bild(page, info, '07-mission-geg-ges');
});

test('08 Formel legen (A1)', async ({ page }, info) => {
  await setzeStand(page, mitFrei);
  await page.goto('./#/level/A1');
  await zuTeil(page, 'A1', 2);
  const t = aktiverTeil(page);
  for (const b of ['$W$', '=', '$F$']) await klickeDaten(t, '.bausteine .kachel', 'baustein', b);
  await bild(page, info, '08-formel');
});

test('09 Bild: Achterbahn (E2)', async ({ page }, info) => {
  await setzeStand(page, standMit(levelDer('G', 'A')));
  await page.goto('./#/level/E2');
  await bild(page, info, '09-bild-achterbahn');
});

test('10 Kette (E3)', async ({ page }, info) => {
  await setzeStand(page, standMit(levelDer('G', 'A')));
  await page.goto('./#/level/E3');
  await klickeDaten(aktiverTeil(page), '.kettenbank .glied', 'element', level('E3').teile[0].pruefung.elemente[0]);
  await bild(page, info, '10-kette');
});

test('11 Bild: Energiefluss (N3)', async ({ page }, info) => {
  await setzeStand(page, standMit(levelDer('G', 'A', 'E')));
  await page.goto('./#/level/N3');
  await bild(page, info, '11-bild-fluss');
});

test('12 Mehrfachauswahl und Lösung nach drei Fehlversuchen (N1c)', async ({ page }, info) => {
  await setzeStand(page, standMit(levelDer('G', 'A', 'E')));
  await page.goto('./#/level/N1');
  await zuTeil(page, 'N1', 2);
  const t = aktiverTeil(page);
  for (let k = 0; k < 3; k++) {
    await t.locator('.option[data-index="2"]').click();
    await t.getByRole('button', { name: 'Prüfen', exact: true }).click();
    if (k < 2) await t.locator('.option[data-index="2"]').click();
  }
  await bild(page, info, '12-loesung-nach-drei-fehlversuchen');
});

test('13 Gipfel-Level (X1)', async ({ page }, info) => {
  await setzeStand(page, standMit(levelDer('G', 'A', 'E', 'N', 'L')));
  await page.goto('./#/level/X1');
  await zuTeil(page, 'X1', 3);
  await bild(page, info, '13-gipfel-level');
});

test('14 Level geschafft', async ({ page }, info) => {
  await setzeStand(page, standMit(levelDer('G', 'A', 'E', 'N')));
  await page.goto('./#/level/L2');
  await zuTeil(page, 'L2', 3);
  await expect(page.locator('.abschluss')).toBeVisible();
  await bild(page, info, '14-level-geschafft');
});

test('15 Gipfel erreicht', async ({ page }, info) => {
  await setzeStand(page, standMit(alle.filter((id) => !id.startsWith('Z')), { serie: { laufend: 2, bonus: 6 }, level: Object.fromEntries(alle.filter((id) => !id.startsWith('Z')).map((id, i) => [id, { sterne: i % 4 === 1 ? 2 : 3 }])) }));
  await page.goto('./#/gipfel');
  await bild(page, info, '15-gipfel-erreicht');
});

test('16 Lehreransicht', async ({ page }, info) => {
  await setzeStand(page, standMit([]));
  await page.goto('./?lehrer=1');
  await page.waitForTimeout(450);
  await page.screenshot({ path: pfad(info, '16-lehreransicht'), animations: 'disabled' });
});
