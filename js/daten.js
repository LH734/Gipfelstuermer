// spiel.json laden und prüfen.

export const NICHT = 'wird nicht gebraucht';
const TYPEN = ['zahl', 'auswahl', 'zuordnen', 'geg_ges', 'formel', 'reihenfolge', 'fehlersuche'];

function zaehle(text, teil) {
  let n = 0, i = text.indexOf(teil);
  while (i >= 0) { n++; i = text.indexOf(teil, i + 1); }
  return n;
}

/** Gibt eine Liste von Fehlermeldungen zurück (leer = alles in Ordnung). */
export function pruefeDaten(d) {
  const f = [];
  if (!d || typeof d !== 'object') return ['Die Datei enthält keine Daten.'];
  if (!d.meta) f.push('meta fehlt.');
  if (!Array.isArray(d.welten) || !d.welten.length) f.push('welten fehlt oder ist leer.');
  if (!Array.isArray(d.level) || !d.level.length) f.push('level fehlt oder ist leer.');
  if (f.length) return f;

  const doppelt = (ids, was) => {
    const s = new Set();
    for (const id of ids) { if (s.has(id)) f.push(`${was} ${id} kommt doppelt vor.`); s.add(id); }
  };
  doppelt(d.welten.map((w) => w.id), 'Welt');
  doppelt(d.level.map((l) => l.id), 'Level');
  doppelt((d.fehlerkatalog || []).map((x) => x.id), 'Fehlerbild');
  const welten = new Set(d.welten.map((w) => w.id));

  for (const l of d.level) {
    const wo = `Level ${l.id}`;
    if (!welten.has(l.welt)) f.push(`${wo}: Welt ${l.welt} gibt es nicht.`);
    if (!Array.isArray(l.teile) || !l.teile.length) { f.push(`${wo}: keine Teile.`); continue; }
    doppelt(l.teile.map((t) => `${l.id}${t.id}`), 'Teil');
    for (const t of l.teile) {
      const w = `${wo}${t.id}`;
      const p = t.pruefung || {};
      if (!TYPEN.includes(p.typ)) { f.push(`${w}: unbekannte Prüfungsart ${p.typ}.`); continue; }
      if (!Array.isArray(t.hilfen) || t.hilfen.length < 1 || t.hilfen.length > 2) f.push(`${w}: 1 oder 2 Hilfen erwartet.`);
      if (!Array.isArray(t.loesung) || !t.loesung.length) f.push(`${w}: Lösung fehlt.`);
      if (p.typ === 'zahl') {
        if (typeof p.wert !== 'number' || !isFinite(p.wert)) f.push(`${w}: wert ist keine Zahl.`);
        for (const x of p.fehler || []) if (typeof x.wert !== 'number') f.push(`${w}: Fehlerwert ist keine Zahl.`);
      }
      if (p.typ === 'auswahl') {
        const n = (p.optionen || []).length;
        if (n < 2) f.push(`${w}: zu wenige Optionen.`);
        if (!Array.isArray(p.richtig) || !p.richtig.length) f.push(`${w}: richtig fehlt.`);
        for (const i of p.richtig || []) if (!(Number.isInteger(i) && i >= 0 && i < n)) f.push(`${w}: richtig-Index ${i} ist ungültig.`);
        if (!p.mehrfach && (p.richtig || []).length !== 1) f.push(`${w}: ohne mehrfach genau eine richtige Option erwartet.`);
      }
      if (p.typ === 'fehlersuche') {
        const n = (p.zeilen || []).length;
        if (!(Number.isInteger(p.falsch) && p.falsch >= 0 && p.falsch < n)) f.push(`${w}: falsch-Index ${p.falsch} ist ungültig.`);
      }
      if (p.typ === 'zuordnen') {
        const k = (p.spalten || []).length;
        if (k < 2 || k > 3) f.push(`${w}: 2 oder 3 Spalten erwartet.`);
        for (const z of p.zeilen || []) if (z.length !== k) f.push(`${w}: Zeile passt nicht zu den Spalten.`);
      }
      if (p.typ === 'geg_ges') {
        for (const a of p.angaben || []) {
          const n = zaehle(l.kontext || '', a.text);
          if (n !== 1) f.push(`${w}: Angabe „${a.text}“ kommt im Kontext ${n}-mal statt genau einmal vor.`);
          if (a.groesse !== NICHT && !(p.symbole || []).includes(a.groesse)) f.push(`${w}: Größe ${a.groesse} fehlt in symbole.`);
        }
        if (!(p.symbole || []).includes(p.gesucht)) f.push(`${w}: gesucht fehlt in symbole.`);
      }
      if (p.typ === 'formel') {
        for (const lo of p.loesungen || []) for (const b of lo) if (!(p.bausteine || []).includes(b)) f.push(`${w}: Baustein ${b} fehlt.`);
        if (!(p.loesungen || []).length) f.push(`${w}: loesungen fehlt.`);
      }
      if (p.typ === 'reihenfolge' && (p.elemente || []).length < 2) f.push(`${w}: zu wenige Elemente.`);
    }
    const ab = l.abbildung;
    if (ab && !['achterbahn', 'fluss'].includes(ab.typ)) f.push(`${wo}: unbekannte Abbildung ${ab.typ}.`);
  }
  return f;
}

export async function ladeDaten(url = 'spiel.json') {
  let d;
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    d = await r.json();
  } catch (e) {
    return { daten: null, fehler: [`spiel.json konnte nicht geladen werden (${e.message}).`] };
  }
  const fehler = pruefeDaten(d);
  return { daten: fehler.length ? null : d, fehler };
}
