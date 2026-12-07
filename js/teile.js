// Ein Teil einer Aufgabe: Rahmen (Hilfe, Rückmeldung, Lösung) und die sieben Prüfungsarten.
import { h, t, mathe, leeren, animiere, haken, kreuz } from './dom.js';
import { TeilVerlauf, mischen, mischenUngleich, LOESUNG_NACH } from './regeln.js';
import { pruefeZahl, NICHT_RICHTIG } from './zahl.js';
import { NICHT } from './daten.js';

/** 19620 → „19 620“, 2207.25 → „2 207,25“ */
export function zahlSchoen(x) {
  const [g, d] = String(Math.abs(x)).split('.');
  return (x < 0 ? '-' : '') + g.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d ? ',' + d : '');
}

const istFormel = (text) => /^\$[^$]+\$$/.test(text.trim());
const OPERATOREN = ['=', '·', ':'];

/**
 * Baut einen Teil. ctx: {level, kontextEl, tol, onFertig(verlauf), onWeiter()}
 * Gibt {el, verlauf} zurück.
 */
export function baueTeil(teil, ctx) {
  const typ = teil.pruefung.typ;
  const verlauf = new TeilVerlauf(teil.hilfen.length, { memory: typ === 'zuordnen' });
  let eingerastet = false;

  const el = h('section', { class: 'teil erscheinen', dataset: { teil: teil.id, typ }, 'aria-label': `Teil ${teil.id}` });
  const kopf = h('div', { class: 'teil-kopf' },
    h('span', { class: 'teil-nr', text: `${teil.id})` }), t('p', teil.text, { class: 'teil-text' }));
  const zusammenfassung = h('button', { class: 'teil-zu', type: 'button', 'aria-expanded': 'false', hidden: true });
  const koerper = h('div', { class: 'teil-koerper' });
  const hilfenEl = h('div', { class: 'hilfen' });
  const meldungEl = h('div', { class: 'meldung', role: 'status', 'aria-live': 'polite' });
  const loesungEl = h('div', { class: 'loesung', hidden: true },
    h('p', { class: 'loesung-titel', text: 'Lösung' }), ...teil.loesung.map((z) => t('p', z, { class: 'vorsatz' })));
  const hilfeKnopf = h('button', { class: 'knopf hilfe-knopf', type: 'button' });
  const weiterKnopf = h('button', { class: 'knopf haupt weiter-knopf', type: 'button', text: 'Weiter', hidden: true });
  const fuss = h('div', { class: 'teil-fuss' }, hilfeKnopf, weiterKnopf);

  function hilfeKnopfAktualisieren() {
    const n = teil.hilfen.length;
    hilfeKnopf.hidden = verlauf.erledigt;
    hilfeKnopf.disabled = !verlauf.hilfeMoeglich;
    hilfeKnopf.textContent = verlauf.hilfeMoeglich
      ? (n > 1 ? `Hilfe (${verlauf.gezeigt + 1} von ${n})` : 'Hilfe')
      : 'Keine weitere Hilfe';
  }

  function zeigeHilfe(i) {
    if (i < 0) return;
    const box = h('div', { class: 'hilfe erscheinen' }, h('span', { class: 'hilfe-titel', text: 'Hilfe: ' }), t('span', teil.hilfen[i]));
    hilfenEl.append(box);
  }

  function meldung(art, titel, text = '') {
    leeren(meldungEl);
    meldungEl.className = `meldung ${art}`;
    if (art === 'ok') meldungEl.append(haken());
    if (art === 'falsch') meldungEl.append(kreuz());
    const inhalt = h('div', { class: 'meldung-inhalt' });
    if (titel) inhalt.append(h('strong', { text: titel }));
    if (text) inhalt.append(t('p', text));
    meldungEl.append(inhalt);
    animiere(meldungEl, 'erscheinen', 300);
  }

  function fertig() {
    art.sperren?.();
    hilfeKnopfAktualisieren();
    loesungEl.hidden = false;
    animiere(loesungEl, 'erscheinen', 300);
    weiterKnopf.hidden = false;
    el.classList.add('erledigt');
    ctx.onFertig?.(verlauf);
    setTimeout(() => weiterKnopf.focus({ preventScroll: false }), 50);
  }

  const api = {
    richtig() {
      if (verlauf.erledigt) return;
      verlauf.richtig();
      meldung('ok', 'Richtig.');
      fertig();
    },
    memoryFertig() {
      if (verlauf.erledigt) return;
      verlauf.memoryFertig();
      meldung('ok', eingerastet ? 'Alle Zeilen stehen jetzt richtig.' : 'Richtig. Alle Zeilen gefunden.');
      fertig();
    },
    fehlversuch(hinweis) {
      const r = verlauf.fehlversuch();
      const rest = LOESUNG_NACH - verlauf.fehl;
      const titel = hinweis === NICHT_RICHTIG ? NICHT_RICHTIG : 'Nicht richtig.';
      let text = hinweis === NICHT_RICHTIG ? '' : hinweis;
      if (r.loesung) text = `${text} Hier ist die Lösung.`.trim();
      else if (typ !== 'zuordnen') text = `${text} Noch ${rest} ${rest === 1 ? 'Versuch' : 'Versuche'}.`.trim();
      else if (r.zeileEinrasten) text = `${text} Eine richtige Zeile rastet ein.`.trim();
      meldung('falsch', titel, text);
      zeigeHilfe(r.autoHilfe);
      if (r.loesung) { art.aufloesen(); fertig(); }
      else if (r.zeileEinrasten) { eingerastet = true; art.zeileEinrasten(); }
      hilfeKnopfAktualisieren();
    },
    info(text) { meldung('info', '', text); },
  };

  const art = ARTEN[typ](teil.pruefung, api, ctx);
  koerper.append(art.el);
  hilfeKnopf.addEventListener('click', () => { zeigeHilfe(verlauf.hilfeHolen()); hilfeKnopfAktualisieren(); });
  weiterKnopf.addEventListener('click', () => {
    weiterKnopf.hidden = true;
    zuklappen();
    ctx.onWeiter?.();
  });
  hilfeKnopfAktualisieren();

  function zuklappen() {
    leeren(zusammenfassung);
    zusammenfassung.append(
      h('span', { class: 'teil-nr', text: `${teil.id})` }),
      t('span', teil.text, { class: 'teil-zu-text' }),
      h('span', { class: `chip ${verlauf.aufgeloest ? 'chip-loesung' : 'chip-ok'}` },
        verlauf.aufgeloest ? null : haken(), verlauf.aufgeloest ? 'mit Lösung' : 'geschafft'));
    zusammenfassung.hidden = false;
    el.classList.add('zu');
  }
  zusammenfassung.addEventListener('click', () => {
    const offen = el.classList.toggle('zu-offen');
    zusammenfassung.setAttribute('aria-expanded', String(offen));
  });

  el.append(zusammenfassung, kopf, koerper, hilfenEl, meldungEl, loesungEl, fuss);
  return { el, verlauf };
}

// ============================================================================ Prüfungsarten

function zahl(p, api, ctx) {
  const feld = h('input', {
    type: 'text', inputmode: 'decimal', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off',
    spellcheck: 'false', class: 'zahl-feld', 'aria-label': 'Dein Ergebnis', enterkeyhint: 'done',
  });
  const einheit = h('span', { class: `einheit ${p.einheit ? '' : 'ohne'}`, text: p.einheit || '(ohne Einheit)' });
  const knopf = h('button', { class: 'knopf haupt', type: 'button', text: 'Prüfen' });
  const pruefe = () => {
    if (feld.disabled) return;
    const r = pruefeZahl(p, feld.value, ctx.tol);
    if (r.status === 'leer') { api.info(r.hinweis); feld.focus(); return; }
    if (r.status === 'richtig') { feld.classList.add('ist-richtig'); api.richtig(); return; }
    feld.classList.add('ist-falsch');
    animiere(feld, 'wackeln');
    api.fehlversuch(r.hinweis);
  };
  feld.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); pruefe(); } });
  feld.addEventListener('input', () => feld.classList.remove('ist-falsch'));
  knopf.addEventListener('click', pruefe);
  return {
    el: h('div', { class: 'zahl-zeile' }, h('label', { class: 'zahl-label' }, feld, einheit), knopf),
    sperren() { feld.disabled = true; knopf.hidden = true; },
    aufloesen() { feld.value = zahlSchoen(p.wert); feld.classList.remove('ist-falsch'); feld.classList.add('aufgeloest'); },
  };
}

function marke(btn, art, text) {
  btn.querySelector('.marke-text')?.remove();
  btn.classList.add(art === 'ok' ? 'ist-richtig' : 'ist-falsch');
  btn.append(h('span', { class: 'marke-text' }, art === 'ok' ? haken() : kreuz(), text));
}

function auswahl(p, api) {
  const idx = p.optionen.map((_, i) => i);
  const buchstaben = p.optionen.every((o) => /^[A-Z]$/.test(o));
  const reihe = buchstaben ? idx.sort((a, b) => p.optionen[a].localeCompare(p.optionen[b])) : mischen(idx);
  const liste = h('div', { class: `optionen ${buchstaben ? 'buchstaben' : ''}`, role: p.mehrfach ? 'group' : 'list' });
  const knoepfe = [];
  let gesperrt = false;
  for (const i of reihe) {
    const b = h('button', { type: 'button', class: 'option', dataset: { index: i } });
    if (p.mehrfach) {
      b.setAttribute('role', 'checkbox');
      b.setAttribute('aria-checked', 'false');
      b.append(h('span', { class: 'kaestchen', 'aria-hidden': 'true' }));
    }
    b.append(t('span', p.optionen[i], { class: 'option-text' }));
    b.addEventListener('click', () => {
      if (gesperrt) return;
      if (p.mehrfach) {
        const an = b.getAttribute('aria-checked') !== 'true';
        b.setAttribute('aria-checked', String(an));
        return;
      }
      if (p.richtig.includes(i)) { marke(b, 'ok', 'richtig'); api.richtig(); }
      else { marke(b, 'falsch', 'nicht richtig'); b.disabled = true; animiere(b, 'wackeln'); api.fehlversuch(NICHT_RICHTIG); }
    });
    knoepfe[i] = b;
    liste.append(b);
  }
  const teile = [liste];
  let pruefKnopf = null;
  if (p.mehrfach) {
    const pruefen = h('button', { class: 'knopf haupt', type: 'button', text: 'Prüfen' });
    pruefen.addEventListener('click', () => {
      if (gesperrt) return;
      const gewaehlt = knoepfe.map((b, i) => (b.getAttribute('aria-checked') === 'true' ? i : -1)).filter((i) => i >= 0);
      if (!gewaehlt.length) { api.info('Wähle mindestens eine Antwort aus.'); return; }
      const soll = [...p.richtig].sort();
      if (gewaehlt.length === soll.length && gewaehlt.every((x, k) => x === soll[k])) {
        for (const i of gewaehlt) marke(knoepfe[i], 'ok', 'richtig');
        api.richtig();
      } else {
        animiere(liste, 'wackeln');
        api.fehlversuch('Wähle alle passenden Antworten und keine andere.');
      }
    });
    teile.push(h('div', { class: 'aktionen' }, pruefen));
    pruefKnopf = pruefen;
  }
  return {
    el: h('div', { class: 'auswahl' }, ...teile),
    sperren() { gesperrt = true; knoepfe.forEach((b) => { b.disabled = true; }); if (pruefKnopf) pruefKnopf.hidden = true; },
    aufloesen() {
      if (p.mehrfach) knoepfe.forEach((b, i) => b.setAttribute('aria-checked', String(p.richtig.includes(i))));
      for (const i of p.richtig) if (!knoepfe[i].classList.contains('ist-richtig')) marke(knoepfe[i], 'ok', 'richtig');
    },
  };
}

function zuordnen(p, api) {
  const k = p.spalten.length;
  const offen = p.zeilen.map((z) => [...z]);
  const auswahl = new Array(k).fill(null);
  const gefundenEl = h('div', { class: `gefunden k${k}`, 'aria-label': 'Gefundene Zeilen' });
  const spaltenEl = h('div', { class: `spalten k${k}` });
  const stapel = p.spalten.map((titel, s) => {
    const liste = h('div', { class: 'stapel' });
    for (const text of mischen(p.zeilen.map((z) => z[s]))) {
      const karte = t('button', text, {
        type: 'button', class: `mkarte ${istFormel(text) ? 'formel' : ''}`, 'aria-pressed': 'false',
        dataset: { spalte: s, wert: text },
      });
      karte.addEventListener('click', () => waehle(s, karte));
      liste.append(karte);
    }
    spaltenEl.append(h('div', { class: 'spalte' }, t('div', titel, { class: 'spalten-titel' }), liste));
    return liste;
  });

  function setzeAuswahl(s, karte) {
    if (auswahl[s]) auswahl[s].setAttribute('aria-pressed', 'false');
    auswahl[s] = karte;
    if (karte) karte.setAttribute('aria-pressed', 'true');
  }

  function waehle(s, karte) {
    if (auswahl[s] === karte) { setzeAuswahl(s, null); return; }
    setzeAuswahl(s, karte);
    if (auswahl.every(Boolean)) pruefe();
  }

  function pruefe() {
    const texte = auswahl.map((c) => c.dataset.wert);
    const i = offen.findIndex((z) => z.every((x, j) => x === texte[j]));
    const karten = [...auswahl];
    auswahl.forEach((_, s) => setzeAuswahl(s, null));
    if (i >= 0) { einrasten(i, karten, false); return; }
    for (const c of karten) { c.classList.add('ist-falsch'); animiere(c, 'wackeln'); setTimeout(() => c.classList.remove('ist-falsch'), 400); }
    api.fehlversuch('Diese Karten gehören nicht zusammen.');
  }

  function einrasten(i, karten, auto) {
    const zeile = offen.splice(i, 1)[0];
    karten.forEach((c) => c.remove());
    const z = h('div', { class: `mzeile ist-richtig ${auto ? 'auto' : ''}`, role: 'group', 'aria-label': 'richtig zugeordnet' },
      ...zeile.map((x) => t('span', x, { class: `mzelle ${istFormel(x) ? 'formel' : ''}` })),
      h('span', { class: 'mzeile-marke' }, haken(), auto ? 'eingerastet' : 'richtig'));
    gefundenEl.append(z);
    animiere(z, 'einrasten', 350);
    if (!offen.length) api.memoryFertig();
  }

  function karteFuer(s, text) {
    return [...stapel[s].children].find((c) => c.dataset.wert === text);
  }

  return {
    el: h('div', { class: 'memory' }, gefundenEl, spaltenEl),
    zeileEinrasten() {
      if (!offen.length) return;
      einrasten(0, offen[0].map((x, s) => karteFuer(s, x)), true);
    },
    aufloesen() { while (offen.length) this.zeileEinrasten(); },
    sperren() { stapel.forEach((l) => [...l.children].forEach((c) => { c.disabled = true; })); },
  };
}

function gegGes(p, api, ctx) {
  const kontext = ctx.level.kontext;
  const n = p.angaben.length;
  const zuordnung = new Array(n).fill(null);
  let gesucht = null;
  let aktiv = -1;
  let gesperrt = false;
  const optionen = [...p.symbole, ...(p.angaben.some((a) => a.groesse === NICHT) ? [NICHT] : [])];
  const stellen = p.angaben.map((a, i) => ({ ...a, i, pos: kontext.indexOf(a.text) })).sort((a, b) => a.pos - b.pos);

  // Kontext mit antippbaren Markierungen
  const marken = [];
  if (ctx.kontextEl) {
    leeren(ctx.kontextEl);
    let ende = 0;
    for (const st of stellen) {
      ctx.kontextEl.append(document.createTextNode(kontext.slice(ende, st.pos)));
      const m = h('button', { type: 'button', class: 'angabe', dataset: { angabe: st.i }, 'aria-label': `${st.text}: Größe wählen` },
        h('span', { class: 'angabe-text', text: st.text }), h('span', { class: 'angabe-symbol' }));
      m.addEventListener('click', () => oeffne(st.i));
      marken[st.i] = m;
      ctx.kontextEl.append(m);
      ende = st.pos + st.text.length;
    }
    ctx.kontextEl.append(document.createTextNode(kontext.slice(ende)));
    mathe(ctx.kontextEl);
    ctx.kontextEl.classList.add('mit-angaben');
  }

  const wahlTitel = h('p', { class: 'wahl-titel' });
  const wahl = h('div', { class: 'symbolwahl', hidden: true, role: 'dialog', 'aria-label': 'Größe wählen' }, wahlTitel,
    h('div', { class: 'symbole' }, ...optionen.map((o) => {
      const b = t('button', o, { type: 'button', class: `symbol ${o === NICHT ? 'nicht' : 'formel'}`, dataset: { symbol: o } });
      b.addEventListener('click', () => setze(o));
      return b;
    })));

  const gesKnoepfe = p.symbole.map((o) => {
    const b = t('button', o, { type: 'button', class: 'symbol formel', 'aria-pressed': 'false', dataset: { gesucht: o } });
    b.addEventListener('click', () => {
      if (gesperrt) return;
      gesucht = o;
      gesKnoepfe.forEach((x) => { x.setAttribute('aria-pressed', String(x === b)); x.classList.remove('ist-falsch'); });
      zeile();
    });
    return b;
  });

  const zeileEl = h('p', { class: 'geggesZeile vorsatz', 'aria-live': 'polite' });
  const pruefen = h('button', { class: 'knopf haupt', type: 'button', text: 'Prüfen' });

  function oeffne(i) {
    if (gesperrt) return;
    aktiv = i;
    marken.forEach((m, j) => m.classList.toggle('aktiv', j === i));
    wahlTitel.textContent = `„${p.angaben[i].text}“ ist:`;
    wahl.hidden = false;
    wahl.querySelectorAll('.symbol').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.symbol === zuordnung[i])));
    animiere(wahl, 'erscheinen', 250);
    wahl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function zeigeSymbol(i) {
    const ziel = marken[i]?.querySelector('.angabe-symbol');
    if (!ziel) return;
    leeren(ziel);
    const g = zuordnung[i];
    if (g === NICHT) ziel.append(h('span', { class: 'nicht-klein', text: 'nicht gebraucht' }));
    else if (g) ziel.append(mathe(h('span', { text: g })));
    marken[i].classList.toggle('belegt', !!g);
  }

  function setze(o) {
    if (aktiv < 0 || gesperrt) return;
    zuordnung[aktiv] = o;
    marken[aktiv].classList.remove('ist-falsch', 'aktiv');
    zeigeSymbol(aktiv);
    const naechste = stellen.find((st) => zuordnung[st.i] === null);
    aktiv = -1;
    wahl.hidden = true;
    zeile();
    if (naechste) oeffne(naechste.i);
  }

  function zeile() {
    const geg = stellen.filter((st) => zuordnung[st.i] && zuordnung[st.i] !== NICHT)
      .map((st) => `${zuordnung[st.i]} = ${st.text}`);
    zeileEl.textContent = `geg.: ${geg.length ? geg.join(', ') : '…'}     ges.: ${gesucht || '…'}`;
    mathe(zeileEl);
  }

  pruefen.addEventListener('click', () => {
    if (gesperrt) return;
    if (zuordnung.some((x) => x === null) || !gesucht) {
      api.info('Ordne zuerst jeder markierten Angabe eine Größe zu und wähle die gesuchte Größe.');
      return;
    }
    let ok = true;
    p.angaben.forEach((a, i) => {
      const r = zuordnung[i] === a.groesse;
      marken[i]?.classList.toggle('ist-falsch', !r);
      if (!r) ok = false;
    });
    const gb = gesKnoepfe.find((b) => b.dataset.gesucht === gesucht);
    if (gesucht !== p.gesucht) { ok = false; gb.classList.add('ist-falsch'); }
    if (ok) { marken.forEach((m) => m.classList.add('ist-richtig')); gb.classList.add('ist-richtig'); api.richtig(); }
    else api.fehlversuch('Die rot markierten Zuordnungen stimmen nicht.');
  });

  zeile();
  return {
    el: h('div', { class: 'gegges' }, wahl, zeileEl,
      h('div', { class: 'gesucht' }, h('p', { class: 'wahl-titel', text: 'Gesucht ist:' }), h('div', { class: 'symbole' }, ...gesKnoepfe)),
      h('div', { class: 'aktionen' }, pruefen)),
    sperren() {
      gesperrt = true;
      wahl.hidden = true;
      pruefen.hidden = true;
      marken.forEach((m) => { m.disabled = true; m.classList.remove('aktiv'); });
      gesKnoepfe.forEach((b) => { b.disabled = true; });
    },
    aufloesen() {
      p.angaben.forEach((a, i) => { zuordnung[i] = a.groesse; marken[i]?.classList.remove('ist-falsch'); marken[i]?.classList.add('ist-richtig'); zeigeSymbol(i); });
      gesucht = p.gesucht;
      gesKnoepfe.forEach((b) => { const r = b.dataset.gesucht === gesucht; b.setAttribute('aria-pressed', String(r)); b.classList.toggle('ist-richtig', r); b.classList.remove('ist-falsch'); });
      zeile();
    },
  };
}

function kachel(text, onclick, attrs = {}) {
  const op = OPERATOREN.includes(text);
  const b = op ? h('button', { type: 'button', class: 'kachel op', text, ...attrs }) : t('button', text, { type: 'button', class: 'kachel', ...attrs });
  if (op) b.setAttribute('aria-label', { '=': 'gleich', '·': 'mal', ':': 'geteilt durch' }[text]);
  b.addEventListener('click', onclick);
  return b;
}

function formel(p, api) {
  const zeile = [];
  let gesperrt = false;
  const zeileEl = h('div', { class: 'formelzeile', 'aria-label': 'Deine Formel' });
  const bank = h('div', { class: 'bausteine', 'aria-label': 'Bausteine' },
    ...p.bausteine.map((b) => kachel(b, () => { if (!gesperrt) { zeile.push(b); zeichne(); } }, { 'data-baustein': b })));
  const pruefen = h('button', { class: 'knopf haupt', type: 'button', text: 'Prüfen' });

  function zeichne() {
    leeren(zeileEl);
    zeileEl.classList.remove('ist-falsch');
    if (!zeile.length) { zeileEl.append(h('span', { class: 'platzhalter', text: 'Tippe unten auf die Bausteine.' })); return; }
    zeile.forEach((b, i) => zeileEl.append(kachel(b, () => { if (!gesperrt) { zeile.splice(i, 1); zeichne(); } }, { 'data-gelegt': i })));
  }
  pruefen.addEventListener('click', () => {
    if (gesperrt) return;
    if (!zeile.length) { api.info('Lege zuerst eine Formel.'); return; }
    const ok = p.loesungen.some((l) => l.length === zeile.length && l.every((x, i) => x === zeile[i]));
    if (ok) { zeileEl.classList.add('ist-richtig'); api.richtig(); }
    else { zeileEl.classList.add('ist-falsch'); animiere(zeileEl, 'wackeln'); api.fehlversuch(NICHT_RICHTIG); }
  });
  zeichne();
  return {
    el: h('div', { class: 'formel' }, zeileEl, bank, h('div', { class: 'aktionen' }, pruefen)),
    sperren() { gesperrt = true; pruefen.hidden = true; bank.hidden = true; zeileEl.querySelectorAll('button').forEach((b) => { b.disabled = true; }); },
    aufloesen() { zeile.splice(0, zeile.length, ...p.loesungen[0]); zeichne(); zeileEl.classList.add('ist-richtig'); },
  };
}

function reihenfolge(p, api) {
  let bank = mischenUngleich(p.elemente);
  let kette = [];
  let gesperrt = false;
  const kettenEl = h('ol', { class: 'kette', 'aria-label': 'Deine Kette' });
  const bankEl = h('div', { class: 'kettenbank', 'aria-label': 'Elemente' });
  const pruefen = h('button', { class: 'knopf haupt', type: 'button', text: 'Prüfen' });

  function zeichne() {
    leeren(kettenEl); leeren(bankEl);
    kettenEl.classList.remove('ist-falsch');
    if (!kette.length) kettenEl.append(h('li', { class: 'platzhalter', text: 'Tippe die Elemente in der richtigen Reihenfolge an.' }));
    kette.forEach((x, i) => {
      if (i > 0) kettenEl.append(h('li', { class: 'kettenpfeil', 'aria-hidden': 'true', text: '↓' }));
      const b = t('button', x, { type: 'button', class: 'glied', dataset: { element: x } });
      b.addEventListener('click', () => { if (gesperrt) return; kette = kette.filter((y) => y !== x); bank.push(x); zeichne(); });
      kettenEl.append(h('li', {}, b));
    });
    for (const x of bank) {
      const b = t('button', x, { type: 'button', class: 'glied frei', dataset: { element: x } });
      b.addEventListener('click', () => { if (gesperrt) return; bank = bank.filter((y) => y !== x); kette.push(x); zeichne(); });
      bankEl.append(b);
    }
    bankEl.hidden = !bank.length;
  }
  pruefen.addEventListener('click', () => {
    if (gesperrt) return;
    if (bank.length) { api.info('Lege zuerst alle Elemente in die Kette.'); return; }
    if (kette.every((x, i) => x === p.elemente[i])) { kettenEl.classList.add('ist-richtig'); api.richtig(); }
    else { kettenEl.classList.add('ist-falsch'); animiere(kettenEl, 'wackeln'); api.fehlversuch(NICHT_RICHTIG); }
  });
  zeichne();
  return {
    el: h('div', { class: 'reihenfolge' }, bankEl, h('p', { class: 'wahl-titel kette-titel', text: 'Deine Reihenfolge:' }), kettenEl, h('div', { class: 'aktionen' }, pruefen)),
    sperren() { gesperrt = true; pruefen.hidden = true; kettenEl.querySelectorAll('button').forEach((b) => { b.disabled = true; }); },
    aufloesen() { kette = [...p.elemente]; bank = []; zeichne(); kettenEl.classList.add('ist-richtig'); },
  };
}

function fehlersuche(p, api) {
  let gesperrt = false;
  const zeilen = p.zeilen.map((z, i) => {
    const b = h('button', { type: 'button', class: 'rechenzeile', dataset: { index: i } }, t('span', z, { class: 'vorsatz rechentext' }));
    b.addEventListener('click', () => {
      if (gesperrt) return;
      if (i === p.falsch) { marke(b, 'ok', 'Hier steht der Fehler.'); api.richtig(); }
      else { marke(b, 'falsch', 'Diese Zeile stimmt.'); b.disabled = true; animiere(b, 'wackeln'); api.fehlversuch('Diese Zeile stimmt. Suche weiter.'); }
    });
    return b;
  });
  return {
    el: h('div', { class: 'rechnung', role: 'list', 'aria-label': 'Rechnung von Konfusius' }, ...zeilen),
    sperren() { gesperrt = true; zeilen.forEach((b) => { b.disabled = true; }); },
    aufloesen() { marke(zeilen[p.falsch], 'ok', 'Hier steht der Fehler.'); },
  };
}

const ARTEN = { zahl, auswahl, zuordnen, geg_ges: gegGes, formel, reihenfolge, fehlersuche };
