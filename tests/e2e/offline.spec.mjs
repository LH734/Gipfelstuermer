// Offline: Seite laden, Netzwerk aus, neu laden, das Spiel läuft (inklusive KaTeX).
import { test, expect } from '@playwright/test';
import { setzeStand, standMit, levelDer } from './hilfen.mjs';

test('Spiel läuft nach dem ersten Laden ohne Netz', async ({ page, context }) => {
  await setzeStand(page, standMit(levelDer('G')));
  await page.goto('./');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const caches = await page.evaluate(async () => (await window.caches.keys()));
  expect(caches.some((k) => k.startsWith('gipfelstuermer-'))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Gipfelstürmer' })).toBeVisible();
  await page.goto('./#/level/A1');
  await expect(page.locator('.mkarte.formel .katex').first()).toBeVisible();
  await expect(page.locator('.katex-error')).toHaveCount(0);
  // KaTeX-Schrift kommt aus dem Cache
  const schrift = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px KaTeX_Math'); });
  expect(schrift).toBe(true);
  await page.goto('./?lehrer=1');
  await expect(page.locator('.lehrer-level')).toHaveCount(21);
  await context.setOffline(false);
});

test('Service Worker löscht nur eigene alte Caches', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await caches.open('gipfelstuermer-0.0.1');
    await caches.open('lerntheke-gk12-v3');
  });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  // Aktivierung erneut auslösen: Registrierung aktualisieren ist nicht nötig, wir prüfen die Logik direkt
  const keys = await page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration();
    await r.unregister();
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    await new Promise((res) => setTimeout(res, 500));
    return caches.keys();
  });
  expect(keys).toContain('lerntheke-gk12-v3');
  expect(keys).not.toContain('gipfelstuermer-0.0.1');
  expect(keys.some((k) => /^gipfelstuermer-\d/.test(k))).toBe(true);
});
