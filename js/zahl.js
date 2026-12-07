// Zahleneingabe lesen und prüfen (Prüfungsart „zahl“). Reine Funktionen, ohne DOM.

export const EINHEITEN_HINWEIS =
  'Prüfe die Einheiten: Minuten in Sekunden, Kilo in die Grundeinheit, Gramm in Kilogramm.';
export const NICHT_RICHTIG = 'Noch nicht richtig.';
export const LEER = 'Gib zuerst eine Zahl ein.';
export const FAKTOREN = [10, 60, 100, 1000, 3600];

/**
 * Liest eine Eingabe und gibt alle möglichen Lesarten als Zahlen zurück.
 * [] = keine Zahl, [x] = eindeutig, [a, b] = mehrdeutiger Punkt (Tausenderpunkt und Dezimalpunkt).
 */
export function leseZahl(eingabe) {
  if (typeof eingabe !== 'string') return [];
  let s = eingabe.replace(/[−–‒]/g, '-'); // Minuszeichen vereinheitlichen
  s = s.replace(/[^0-9.,\s+-]/g, ' ');                 // mitgetippte Einheit (N, kg, %, …) ignorieren
  s = s.trim();
  let vorzeichen = 1;
  if (s.startsWith('-') || s.startsWith('+')) {
    if (s[0] === '-') vorzeichen = -1;
    s = s.slice(1).trim();
  }
  s = s.replace(/\s+/g, '');                           // Leerzeichen als Tausendertrennung
  if (!/^[0-9.,]+$/.test(s) || !/[0-9]/.test(s)) return [];

  const punkte = (s.match(/\./g) || []).length;
  const kommas = (s.match(/,/g) || []).length;
  const zahl = (t) => vorzeichen * Number(t);
  const dreierGruppen = (t, z) => t.split(z).every((g, i) => (i === 0 ? /^\d{1,3}$/.test(g) : /^\d{3}$/.test(g)));

  if (punkte && kommas) {
    // Das spätere Zeichen ist das Dezimalzeichen, das andere trennt Tausender.
    const dez = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
    const tau = dez === ',' ? '.' : ',';
    const [vorn, hinten, ...rest] = s.split(dez);
    if (rest.length || !/^\d*$/.test(hinten) || !dreierGruppen(vorn, tau)) return [];
    return [zahl(vorn.split(tau).join('') + '.' + hinten)];
  }
  if (kommas) {
    if (kommas === 1) return /^\d*,\d*$/.test(s) && s !== ',' ? [zahl(s.replace(',', '.'))] : [];
    return dreierGruppen(s, ',') ? [zahl(s.split(',').join(''))] : [];
  }
  if (punkte === 1) {
    if (!/^\d*\.\d*$/.test(s) || s === '.') return [];
    const [vorn, hinten] = s.split('.');
    const dezimal = zahl(s);
    // Mehrdeutig: Punkt vor genau drei Ziffern, davor 1 bis 3 Ziffern ohne führende Null.
    if (hinten.length === 3 && /^[1-9]\d{0,2}$/.test(vorn)) return [zahl(vorn + hinten), dezimal];
    return [dezimal];
  }
  if (punkte > 1) return dreierGruppen(s, '.') ? [zahl(s.split('.').join(''))] : [];
  return [zahl(s)];
}

export function nahe(x, ziel, tolRel) {
  return Math.abs(x - ziel) <= tolRel * Math.abs(ziel) + 1e-12;
}

/**
 * Prüft eine Eingabe gegen pruefung {wert, toleranz_rel, fehler[]}.
 * Ergebnis: {status: 'richtig'|'fehler'|'einheit'|'falsch'|'leer', hinweis}
 */
export function pruefeZahl(pruefung, eingabe, tolStandard = 0.01) {
  const lesarten = leseZahl(eingabe);
  if (!lesarten.length) return { status: 'leer', hinweis: LEER };
  const tol = pruefung.toleranz_rel ?? tolStandard;
  if (lesarten.some((x) => nahe(x, pruefung.wert, tol))) return { status: 'richtig', hinweis: '' };
  for (const f of pruefung.fehler || []) {
    if (lesarten.some((x) => nahe(x, f.wert, tol))) return { status: 'fehler', hinweis: f.hinweis, fehlerwert: f.wert };
  }
  for (const k of FAKTOREN) {
    for (const ziel of [pruefung.wert * k, pruefung.wert / k]) {
      if (lesarten.some((x) => nahe(x, ziel, tol))) return { status: 'einheit', hinweis: EINHEITEN_HINWEIS };
    }
  }
  return { status: 'falsch', hinweis: NICHT_RICHTIG };
}

/** Zahl deutsch schreiben (Komma, ohne Tausendertrennung), z. B. für Tests. */
export function deutsch(x) {
  return String(x).replace('.', ',');
}
