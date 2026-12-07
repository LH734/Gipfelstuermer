// Gemeinsame Helfer für die Playwright-Tests.
import { expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

export const daten = JSON.parse(readFileSync(new URL('../../spiel.json', import.meta.url), 'utf8'));
export const SCHLUESSEL = 'gipfelstuermer-k7';
export const deutsch = (x) => String(x).replace('.', ',');

/** Stand vor dem Laden der Seite setzen (null = leer). */
export async function setzeStand(page, stand) {
  await page.addInitScript(([k, s]) => {
    if (sessionStorage.getItem('pw-stand-gesetzt')) return;
    sessionStorage.setItem('pw-stand-gesetzt', '1');
    if (s) localStorage.setItem(k, JSON.stringify(s)); else localStorage.removeItem(k);
  }, [SCHLUESSEL, stand]);
}

export function standMit(levelIds, extra = {}) {
  const level = Object.fromEntries(levelIds.map((id) => [id, { sterne: 3 }]));
  return { version: 1, gestartet: true, level, serie: { laufend: 0, bonus: 0 }, frei: false, ...extra };
}
export const levelDer = (...welten) => daten.level.filter((l) => welten.includes(l.welt)).map((l) => l.id);

/** Klickt das n-te Element, dessen data-<key> genau value ist. */
export async function klickeDaten(scope, selector, key, value) {
  const loc = scope.locator(selector);
  const i = await loc.evaluateAll((els, [k, v]) => els.findIndex((e) => e.dataset[k] === v && !e.disabled), [key, value]);
  expect(i, `${selector} mit ${key}=${value}`).toBeGreaterThanOrEqual(0);
  await loc.nth(i).click();
}

export const aktiverTeil = (page) => page.locator('.teil:not(.zu)').last();

/** Kein waagerechtes Scrollen und alle Bedienelemente vollständig in der Breite sichtbar. */
export async function pruefeBreite(page, wo) {
  const r = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const zuBreit = [...document.querySelectorAll('button, a, input, .mkarte, .kachel, .station, svg.abbildung, .katex')]
      .filter((e) => e.offsetParent !== null)
      .map((e) => ({ e, b: e.getBoundingClientRect() }))
      .filter(({ b }) => b.width > 0 && (b.left < -1 || b.right > w + 1))
      .map(({ e }) => (e.className?.baseVal ?? e.className) + ': ' + (e.textContent || '').slice(0, 40));
    return { scroll: document.documentElement.scrollWidth, w, zuBreit };
  });
  expect(r.scroll, `waagerechtes Scrollen bei ${wo}`).toBeLessThanOrEqual(r.w);
  expect(r.zuBreit, `abgeschnitten bei ${wo}`).toEqual([]);
}

export async function keineKatexFehler(page, wo) {
  expect(await page.locator('.katex-error').count(), `KaTeX-Fehler bei ${wo}`).toBe(0);
}

/** Löst den aktiven Teil mit der Lösung aus der JSON. */
export async function loeseTeil(page, level, teil) {
  const p = teil.pruefung;
  const t = aktiverTeil(page);
  await expect(t).toHaveAttribute('data-teil', teil.id);
  const pruefen = () => t.getByRole('button', { name: 'Prüfen', exact: true }).click();
  switch (p.typ) {
    case 'zahl':
      await t.locator('.zahl-feld').fill(deutsch(p.wert));
      await pruefen();
      break;
    case 'auswahl':
      for (const i of p.richtig) await t.locator(`.option[data-index="${i}"]`).click();
      if (p.mehrfach) await pruefen();
      break;
    case 'zuordnen':
      for (const zeile of p.zeilen) {
        for (let s = 0; s < zeile.length; s++) await klickeDaten(t, `.mkarte[data-spalte="${s}"]`, 'wert', zeile[s]);
      }
      break;
    case 'geg_ges':
      for (let i = 0; i < p.angaben.length; i++) {
        await page.locator(`.angabe[data-angabe="${i}"]`).click();
        await klickeDaten(t, '.symbolwahl .symbol', 'symbol', p.angaben[i].groesse);
      }
      await klickeDaten(t, '.gesucht .symbol', 'gesucht', p.gesucht);
      await pruefen();
      break;
    case 'formel':
      for (const b of p.loesungen[0]) await klickeDaten(t, '.bausteine .kachel', 'baustein', b);
      await pruefen();
      break;
    case 'reihenfolge':
      for (const x of p.elemente) await klickeDaten(t, '.kettenbank .glied', 'element', x);
      await pruefen();
      break;
    case 'fehlersuche':
      await t.locator(`.rechenzeile[data-index="${p.falsch}"]`).click();
      break;
    default:
      throw new Error(`unbekannter Typ ${p.typ}`);
  }
  await expect(t.locator('.meldung.ok'), `${level.id}${teil.id} richtig gewertet`).toBeVisible();
  await expect(t.locator('.loesung')).toBeVisible();
}
