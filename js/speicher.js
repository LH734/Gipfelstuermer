// Fortschritt nur im localStorage unter einem eigenen Schlüssel. Fällt der Speicher aus,
// läuft das Spiel ohne gespeicherten Fortschritt weiter.
import { neuerStand, standPruefen } from './regeln.js';

export const SCHLUESSEL = 'gipfelstuermer-k7';
let verfuegbar = true;

export function speicherVerfuegbar() { return verfuegbar; }

export function laden() {
  try {
    const roh = window.localStorage.getItem(SCHLUESSEL);
    return roh ? standPruefen(JSON.parse(roh)) : neuerStand();
  } catch (e) {
    verfuegbar = false;
    return neuerStand();
  }
}

export function speichern(stand) {
  try {
    window.localStorage.setItem(SCHLUESSEL, JSON.stringify(stand));
    return true;
  } catch (e) {
    verfuegbar = false;
    return false;
  }
}

/** Löscht nur den eigenen Schlüssel. */
export function loeschen() {
  try { window.localStorage.removeItem(SCHLUESSEL); } catch (e) { verfuegbar = false; }
}
