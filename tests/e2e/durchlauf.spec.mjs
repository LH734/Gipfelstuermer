// Durchlauf über alle 21 Level mit den Lösungen aus spiel.json, über die echte Oberfläche.
import { test, expect } from '@playwright/test';
import { daten, setzeStand, loeseTeil, aktiverTeil, pruefeBreite, keineKatexFehler } from './hilfen.mjs';

test('alle 21 Level vom Basislager bis zum Gipfel und die Zusatzroute', async ({ page }) => {
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await setzeStand(page, null);
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Gipfelstürmer' })).toBeVisible();
  await page.getByRole('button', { name: 'Aufbruch' }).click();
  await expect(page).toHaveURL(/#\/karte$/);

  let teileGesamt = 0;
  for (const welt of daten.welten) {
    if (welt.id === 'Z') {
      // Zusatzroute erst nach dem Gipfel
      await page.goto('./#/gipfel');
      await expect(page.getByRole('heading', { name: 'Gipfel erreicht' })).toBeVisible();
      await page.getByRole('link', { name: 'Zur Zusatzroute' }).click();
    } else {
      await page.goto('./#/karte');
      await pruefeBreite(page, `Karte vor ${welt.id}`);
      const station = page.locator(`.station[data-welt="${welt.id}"]`);
      await expect(station, `${welt.lager} offen`).toHaveClass(/offen/);
      await station.click();
    }
    await expect(page.locator('.merkkarte')).toBeVisible();
    await keineKatexFehler(page, `Lager ${welt.id}`);

    for (const level of daten.level.filter((l) => l.welt === welt.id)) {
      await page.goto(`./#/lager/${welt.id}`);
      await page.locator(`.level-kachel[data-level="${level.id}"]`).click();
      await expect(page.locator('.level-seite')).toHaveAttribute('data-level', level.id);
      await keineKatexFehler(page, level.id);
      if (level.abbildung) {
        const abb = page.locator('figure.abbildung-rahmen svg');
        await expect(abb, `Abbildung ${level.id}`).toBeVisible();
        const b = await abb.boundingBox();
        expect(b.width).toBeGreaterThan(200);
        expect(b.height).toBeGreaterThan(100);
      }
      for (const teil of level.teile) {
        await pruefeBreite(page, `${level.id}${teil.id}`);
        await loeseTeil(page, level, teil);
        await keineKatexFehler(page, `${level.id}${teil.id}`);
        await aktiverTeil(page).getByRole('button', { name: 'Weiter' }).click();
        teileGesamt++;
      }
      const abschluss = page.locator('.abschluss');
      await expect(abschluss).toBeVisible();
      await expect(abschluss.locator('.sterne')).toHaveAttribute('aria-label', '3 von 3 Sternen');
      await pruefeBreite(page, `${level.id} Abschluss`);
    }
  }
  expect(teileGesamt).toBe(63);

  // Gipfel-Bildschirm mit allen Sternen
  await page.goto('./#/gipfel');
  await expect(page.getByRole('heading', { name: 'Gipfel erreicht' })).toBeVisible();
  await expect(page.locator('.gipfel-summe')).toContainText('54 von 54 Sternen');
  await expect(page.locator('.gipfel-summe')).toContainText(`Bonussterne: ${Math.floor(63 / 5)}`);
  await pruefeBreite(page, 'Gipfel');
  expect(fehler.filter((f) => !/service worker|serviceworker|sw\.js/i.test(f))).toEqual([]);
});
