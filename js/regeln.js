// Spielregeln: Sterne, Serie, Freischalten, Ablauf eines Teils. Reine Funktionen, ohne DOM.

export const SERIE_LAENGE = 5;
export const LOESUNG_NACH = 3; // Fehlversuche, nach denen die Lösung gezeigt wird
export const HILFE_NACH = 2;   // Fehlversuch, nach dem zusätzlich die nächste Hilfe erscheint

/** Sterne je Level aus der Summe von Fehlversuchen und genutzten Hilfen über alle Teile. */
export function sterneFuer(abzuege) {
  if (abzuege <= 0) return 3;
  if (abzuege <= 2) return 2;
  return 1;
}

export function neuerStand() {
  return { version: 1, gestartet: false, level: {}, serie: { laufend: 0, bonus: 0 }, frei: false };
}

/** Repariert einen geladenen Stand (fehlende Felder, falsche Typen). */
export function standPruefen(s) {
  const n = neuerStand();
  if (!s || typeof s !== 'object') return n;
  n.gestartet = !!s.gestartet;
  n.frei = !!s.frei;
  if (s.level && typeof s.level === 'object') {
    for (const [id, e] of Object.entries(s.level)) {
      const st = Number(e && e.sterne);
      if (st >= 1 && st <= 3) n.level[id] = { sterne: Math.round(st) };
    }
  }
  if (s.serie) {
    n.serie.laufend = Math.max(0, Math.min(SERIE_LAENGE - 1, Number(s.serie.laufend) || 0));
    n.serie.bonus = Math.max(0, Number(s.serie.bonus) || 0);
  }
  return n;
}

/** Level abschließen: das beste Ergebnis zählt. Gibt einen neuen Stand zurück. */
export function levelAbschliessen(stand, levelId, sterne) {
  const alt = stand.level[levelId]?.sterne || 0;
  return { ...stand, level: { ...stand.level, [levelId]: { sterne: Math.max(alt, sterne) } } };
}

/**
 * Serie nach einem erledigten Teil fortschreiben.
 * sauber = im ersten Versuch richtig und ohne Hilfe.
 */
export function serieNachTeil(stand, sauber) {
  let { laufend, bonus } = stand.serie;
  let neuerBonus = false;
  if (sauber) {
    laufend += 1;
    if (laufend >= SERIE_LAENGE) { bonus += 1; laufend = 0; neuerBonus = true; }
  } else {
    laufend = 0;
  }
  return { stand: { ...stand, serie: { laufend, bonus } }, neuerBonus };
}

// ---------------------------------------------------------------- Welten und Freischalten

export const levelDerWelt = (daten, wid) => daten.level.filter((l) => l.welt === wid);
export const levelGeschafft = (stand, lid) => (stand.level[lid]?.sterne || 0) >= 1;

export function weltGeschafft(daten, stand, wid) {
  const ls = levelDerWelt(daten, wid);
  return ls.length > 0 && ls.every((l) => levelGeschafft(stand, l.id));
}

/** Ein Lager ist offen, wenn alle Level des vorigen Lagers geschafft sind. Das erste ist immer offen. */
export function weltOffen(daten, stand, wid) {
  if (stand.frei) return true;
  const i = daten.welten.findIndex((w) => w.id === wid);
  if (i < 0) return false;
  if (i === 0) return true;
  return weltGeschafft(daten, stand, daten.welten[i - 1].id);
}

export function weltZustand(daten, stand, wid) {
  if (weltGeschafft(daten, stand, wid)) return 'geschafft';
  return weltOffen(daten, stand, wid) ? 'offen' : 'gesperrt';
}

export function sterneWelt(daten, stand, wid) {
  const ls = levelDerWelt(daten, wid);
  return { erreicht: ls.reduce((s, l) => s + (stand.level[l.id]?.sterne || 0), 0), moeglich: 3 * ls.length };
}

export const GIPFEL = 'X';
export const ZUSATZ = 'Z';
export const gipfelErreicht = (daten, stand) => weltGeschafft(daten, stand, GIPFEL);

// ---------------------------------------------------------------- Ablauf eines Teils

/**
 * Verlauf eines Teils: zählt Fehlversuche und Hilfen und sagt, was nach einem Fehlversuch passiert.
 * memory = true für „zuordnen“: statt die ganze Lösung zu zeigen, rastet ab dem dritten
 * Fehlversuch bei jedem weiteren Fehlversuch eine richtige Zeile ein.
 */
export class TeilVerlauf {
  constructor(anzahlHilfen, { memory = false } = {}) {
    this.anzahlHilfen = anzahlHilfen;
    this.memory = memory;
    this.fehl = 0;          // Fehlversuche
    this.hilfen = 0;        // über den Knopf geholte Hilfen (zählen für die Sterne)
    this.gezeigt = 0;       // insgesamt sichtbare Hilfen (auch automatisch gezeigte)
    this.erledigt = false;
    this.aufgeloest = false; // Lösung wurde nach Fehlversuchen gezeigt
  }

  get abzuege() { return this.fehl + this.hilfen; }
  get sauber() { return this.erledigt && !this.aufgeloest && this.fehl === 0 && this.hilfen === 0; }
  get hilfeMoeglich() { return !this.erledigt && this.gezeigt < this.anzahlHilfen; }

  /** Hilfe-Knopf: gibt den Index der neuen Hilfe zurück oder -1. */
  hilfeHolen() {
    if (!this.hilfeMoeglich) return -1;
    this.hilfen += 1;
    return this.gezeigt++;
  }

  /** Fehlversuch: {autoHilfe: Index oder -1, loesung: bool, zeileEinrasten: bool} */
  fehlversuch() {
    if (this.erledigt) return { autoHilfe: -1, loesung: false, zeileEinrasten: false };
    this.fehl += 1;
    let autoHilfe = -1;
    if (this.fehl === HILFE_NACH && this.gezeigt < this.anzahlHilfen) autoHilfe = this.gezeigt++;
    const ab3 = this.fehl >= LOESUNG_NACH;
    if (ab3 && !this.memory) { this.erledigt = true; this.aufgeloest = true; }
    return { autoHilfe, loesung: ab3 && !this.memory, zeileEinrasten: ab3 && this.memory };
  }

  richtig() { this.erledigt = true; }

  /** Für Memory: alle Zeilen sind (auch durch Einrasten) gefunden. */
  memoryFertig() { this.erledigt = true; }
}

/** Fisher-Yates. zufall() liefert Werte in [0, 1). */
export function mischen(liste, zufall = Math.random) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mischen, aber nicht in der Ausgangsreihenfolge lassen (wenn mehr als ein Element). */
export function mischenUngleich(liste, zufall = Math.random) {
  if (liste.length < 2) return [...liste];
  for (let n = 0; n < 20; n++) {
    const a = mischen(liste, zufall);
    if (a.some((x, i) => x !== liste[i])) return a;
  }
  return [...liste.slice(1), liste[0]];
}
