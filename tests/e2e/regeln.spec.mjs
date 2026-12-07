// Rückmeldungen, Hilfen, Lösung nach drei Fehlversuchen, Memory-Einrasten, Sterne, Freischalten.
import { test, expect } from '@playwright/test';
import { daten, setzeStand, standMit, levelDer, aktiverTeil, loeseTeil } from './hilfen.mjs';

test.describe.configure({ mode: 'serial' });
const level = (id) => daten.level.find((l) => l.id === id);

test('Zahl: Fehlerhinweise, automatische Hilfe, Lösung nach dem dritten Fehlversuch', async ({ page }) => {
  await setzeStand(page, standMit([]));
  await page.goto('./#/level/G2');
  const t = aktiverTeil(page);
  const feld = t.locator('.zahl-feld');
  const pruefen = t.getByRole('button', { name: 'Prüfen', exact: true });

  await pruefen.click();
  await expect(t.locator('.meldung.info')).toContainText('Gib zuerst eine Zahl ein.');

  await feld.fill('60');
  await pruefen.click();
  await expect(t.locator('.meldung.falsch')).toContainText('Fast: Rechne mit g = 9,81 N/kg.');
  await expect(t.locator('.meldung.falsch')).toContainText('Noch 2 Versuche.');
  await expect(t.locator('.hilfe')).toHaveCount(0);

  await feld.fill('588,6');
  await pruefen.click();
  await expect(t.locator('.meldung.falsch')).toContainText('Prüfe die Einheiten');
  await expect(t.locator('.hilfe'), 'Hilfe nach dem zweiten Fehlversuch').toHaveCount(1);

  await feld.fill('6');
  await pruefen.click();
  await expect(t.locator('.meldung.falsch')).toContainText('Du hast die Masse abgeschrieben.');
  await expect(t.locator('.loesung')).toBeVisible();
  await expect(feld).toBeDisabled();
  await expect(feld).toHaveValue('58,86');
  await t.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.locator('.teil.zu .chip-loesung')).toContainText('mit Lösung');
});

test('Mitgetippte Einheit und Tausenderpunkt werden angenommen', async ({ page }) => {
  await setzeStand(page, standMit(levelDer('G')));
  await page.goto('./#/level/A3');
  for (const teil of level('A3').teile.slice(0, 4)) {
    await loeseTeil(page, level('A3'), teil);
    await aktiverTeil(page).getByRole('button', { name: 'Weiter' }).click();
  }
  const t = aktiverTeil(page);
  await t.locator('.zahl-feld').fill('19.620 J');
  await t.getByRole('button', { name: 'Prüfen', exact: true }).click();
  await expect(t.locator('.meldung.ok')).toBeVisible();
});

test('Hilfe-Knopf zählt, Sterne nach Fehlversuchen und bestes Ergebnis', async ({ page }) => {
  await setzeStand(page, standMit([], { level: { G3: { sterne: 3 } } }));
  await page.goto('./#/level/G3');
  let t = aktiverTeil(page);
  await t.getByRole('button', { name: 'Hilfe' }).click();
  await expect(t.locator('.hilfe')).toContainText('Prüfe die Einheit im Ergebnis.');
  await expect(t.getByRole('button', { name: 'Keine weitere Hilfe' })).toBeDisabled();
  await t.locator('.rechenzeile[data-index="1"]').click();
  await expect(t.locator('.meldung.falsch')).toContainText('Diese Zeile stimmt. Suche weiter.');
  await t.locator('.rechenzeile[data-index="3"]').click();
  await expect(t.locator('.meldung.ok')).toBeVisible();
  await t.getByRole('button', { name: 'Weiter' }).click();
  await loeseTeil(page, level('G3'), level('G3').teile[1]);
  await aktiverTeil(page).getByRole('button', { name: 'Weiter' }).click();
  // 1 Hilfe + 1 Fehlversuch = 2 Abzüge → 2 Sterne, bestes Ergebnis bleibt 3
  await expect(page.locator('.abschluss .sterne')).toHaveAttribute('aria-label', '2 von 3 Sternen');
  await expect(page.locator('.abschluss')).toContainText('Fehlversuche und Hilfen: 2');
  await expect(page.locator('.abschluss')).toContainText('Dein bestes Ergebnis bleibt: 3 Sterne.');
});

test('Memory: falsche Kombination wackelt, ab dem dritten Fehlversuch rastet eine Zeile ein', async ({ page }) => {
  await setzeStand(page, standMit([]));
  await page.goto('./#/level/G1');
  const t = aktiverTeil(page);
  const p = level('G1').teile[0].pruefung;
  const falsch = async () => {
    // Größe aus Zeile 0, Formelzeichen aus Zeile 1, Einheit aus Zeile 2 passen nie zusammen
    const reste = await t.locator('.mkarte').evaluateAll((els) => els.map((e) => [e.dataset.spalte, e.dataset.wert]));
    const zeilen = p.zeilen.filter((z) => z.every((x, s) => reste.some(([sp, w]) => sp === String(s) && w === x)));
    const [a, b] = zeilen;
    await t.locator('.mkarte').filter({ hasText: a[0] }).first().click();
    const idx = await t.locator('.mkarte').evaluateAll((els, v) => els.findIndex((e) => e.dataset.spalte === '1' && e.dataset.wert === v), b[1]);
    await t.locator('.mkarte').nth(idx).click();
    const idx2 = await t.locator('.mkarte').evaluateAll((els, v) => els.findIndex((e) => e.dataset.spalte === '2' && e.dataset.wert === v), b[2]);
    await t.locator('.mkarte').nth(idx2).click();
  };
  await falsch();
  await expect(t.locator('.meldung.falsch')).toContainText('Diese Karten gehören nicht zusammen.');
  await expect(t.locator('.mzeile')).toHaveCount(0);
  await falsch();
  await expect(t.locator('.hilfe')).toHaveCount(1);
  await falsch();
  await expect(t.locator('.mzeile.auto')).toHaveCount(1);
  await expect(t.locator('.meldung.falsch')).toContainText('Eine richtige Zeile rastet ein.');
  await expect(t.locator('.loesung')).toBeHidden();
});

test('Gesperrte Lager lassen sich nicht öffnen, Zusatzroute erst nach dem Gipfel', async ({ page }) => {
  await setzeStand(page, standMit(levelDer('G', 'A', 'E', 'N', 'L')));
  await page.goto('./#/karte');
  await expect(page.locator('.station[data-welt="X"]')).toHaveClass(/offen/);
  await expect(page.locator('.station[data-welt="Z"]')).toHaveClass(/gesperrt/);
  await page.goto('./#/lager/Z');
  await expect(page).toHaveURL(/#\/karte$/);
  await page.goto('./#/level/Z1');
  await expect(page).toHaveURL(/#\/karte$/);
});

test('Neu starten fragt nach und löscht nur den eigenen Schlüssel', async ({ page }) => {
  await setzeStand(page, standMit(levelDer('G')));
  await page.addInitScript(() => localStorage.setItem('anderes-spiel', 'bleibt'));
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Weiter' })).toBeVisible();
  await page.getByRole('button', { name: 'Neu starten' }).click();
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  expect(await page.evaluate(() => localStorage.getItem('gipfelstuermer-k7'))).not.toBeNull();
  await page.getByRole('button', { name: 'Neu starten' }).click();
  await page.getByRole('button', { name: 'Ja, neu starten' }).click();
  await expect(page.getByRole('button', { name: 'Aufbruch' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('gipfelstuermer-k7'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('anderes-spiel'))).toBe('bleibt');
});

test('Lehreransicht zeigt alle Level und schaltet frei', async ({ page }) => {
  await setzeStand(page, standMit([]));
  await page.goto('./?lehrer=1');
  await expect(page.locator('.lehrer-level')).toHaveCount(21);
  await expect(page.locator('#fk tbody tr')).toHaveCount(daten.fehlerkatalog.length);
  await expect(page.locator('.katex-error')).toHaveCount(0);
  await page.getByLabel('Alles freischalten (nur auf diesem Gerät)').check();
  await page.goto('./?lehrer=1#/karte');
  await expect(page.locator('.station.gesperrt')).toHaveCount(0);
});

test('Fehlerhafte spiel.json zeigt eine sichtbare Fehlermeldung', async ({ page }) => {
  await page.route('**/spiel.json', async (route) => {
    const d = structuredClone(daten);
    d.level[1].id = 'G1';
    await route.fulfill({ json: d });
  });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Das Spiel kann nicht starten' })).toBeVisible();
  await expect(page.locator('.fehler-seite')).toContainText('Level G1 kommt doppelt vor.');
});

test('Fortschritt ohne localStorage: Spiel läuft trotzdem', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('gesperrt'); } });
  });
  await page.goto('./');
  await expect(page.locator('.warnung-text')).toBeVisible();
  await page.getByRole('button', { name: 'Aufbruch' }).click();
  await page.locator('.station[data-welt="G"]').click();
  await expect(page.locator('.level-kachel')).toHaveCount(3);
});

test('Testseite zeigt jede Prüfungsart einzeln', async ({ page }) => {
  const anzahl = { zahl: 25, auswahl: 17, zuordnen: 7, geg_ges: 4, formel: 7, reihenfolge: 1, fehlersuche: 2 };
  for (const [typ, n] of Object.entries(anzahl)) {
    await page.goto(`./tests/seiten/pruefungsarten.html?typ=${typ}`);
    await expect(page.locator(`.teil[data-typ="${typ}"]`)).toHaveCount(n);
    await expect(page.locator('.katex-error')).toHaveCount(0);
  }
});
