import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const wurzel = new URL('../../', import.meta.url);
const sw = readFileSync(new URL('sw.js', wurzel), 'utf8');
const liste = [...sw.match(/const DATEIEN = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('Service Worker: jede gelistete Datei existiert', () => {
  for (const d of liste.filter((x) => x !== './')) assert.ok(existsSync(new URL(d, wurzel)), d);
});

test('Service Worker: alle Dateien des Spiels sind gelistet', () => {
  const noetig = ['index.html', 'spiel.json', 'manifest.webmanifest', 'icon.svg',
    ...readdirSync(new URL('js/', wurzel)).map((f) => `js/${f}`),
    ...readdirSync(new URL('css/', wurzel)).map((f) => `css/${f}`),
    ...readdirSync(new URL('lib/katex/fonts/', wurzel)).map((f) => `lib/katex/fonts/${f}`),
    'lib/katex/katex.min.js', 'lib/katex/katex.min.css', 'lib/katex/contrib/auto-render.min.js'];
  for (const d of noetig) assert.ok(liste.includes(d), `${d} fehlt in sw.js`);
});

test('Service Worker: eigener Cache-Name und nur eigene Caches löschen', () => {
  assert.match(sw, /const CACHE = `gipfelstuermer-\$\{VERSION\}`/);
  assert.match(sw, /k\.startsWith\(PRAEFIX\) && k !== CACHE/);
});
