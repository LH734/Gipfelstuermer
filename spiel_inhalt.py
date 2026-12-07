# -*- coding: utf-8 -*-
"""Inhalt des Lernspiels „Gipfelstürmer“ (Physik Klasse 7): Gewichtskraft, Arbeit, Energie,
Wirkungsgrad, Leistung. Stand 07.12.2026, von Lukas abgenommen.

Einzige Quelle der Inhalte. Erzeugt spiel.json für die Web-App (Bau mit Claude Code wie die
Lerntheke GK 12). Alle Zahlen werden hier nachgerechnet (assert), die JSON-Werte stammen
aus denselben Rechnungen.

Entscheidungen Lukas 07.12.2026: g = 9,81 N/kg, Name und Rahmen „Gipfelstürmer“ (Bergtour),
Lager werden nacheinander frei, keine Experten-Figur.

Festlegungen:
- Einsatz auf den Tablets im Unterricht, gut 30 Minuten plus Zusatzroute für Schnelle.
- Aufgabentypen der Lerntheke (zahl, auswahl), dazu spieltaugliche Typen: zuordnen,
  geg_ges, formel, reihenfolge, fehlersuche. Keine Diagnose, kein Probetest.
- Jede Rechenaufgabe kennt die typischen Falschergebnisse (fehler[]) und gibt dazu eine
  gezielte Rückmeldung. Das ist der Kern des Spiels.
- g = 9,81 N/kg wie in der LK 1 (Taschenrechner, zwei Nachkommastellen). Ergebnisse mit
  g = 10 N/kg werden erkannt und mit Hinweis zurückgegeben.
- Lage- und Bewegungsenergie nur qualitativ (Festlegung 08.11.2026), dazu W = ΔE.
- Schreibweise nach Hefter: F_G, m, g, W, F, s, E, E_auf, E_nutz, η, P, t.
- Schreibregeln: keine Gedankenstriche, kein Komma vor „und“, keine Semikolons,
  nichts Umgangssprachliches, Operatoren am Satzanfang, nie „Hausaufgabe“.
"""
import json
import math
import sys

G = 9.81          # Ortsfaktor wie in der LK 1
TOL = 0.01        # relative Toleranz der Zahleneingabe


def r2(x):
    return round(x + 0.0, 2)


def nahe(a, b, tol=TOL):
    return abs(a - b) <= tol * abs(b)


# ---------------------------------------------------------------- Bausteine
FG, M_, GO, W_, F_, S_, E_, T_, P_ = "$F_G$", "$m$", "$g$", "$W$", "$F$", "$s$", "$E$", "$t$", "$P$"
EAUF, ENUTZ, ETH, ETA = "$E_{auf}$", "$E_{nutz}$", "$E_{therm}$", "$\\eta$"
NICHT = "wird nicht gebraucht"


def ZAHL(text, wert, einheit, hilfen, loesung, fehler=(), tol=TOL):
    """fehler: Liste (Falschwert, Hinweis). Falschwerte dürfen den richtigen Wert nicht treffen."""
    for w, h in fehler:
        assert not nahe(w, wert, tol), (text, w, wert)
    return {"text": text, "pruefung": {"typ": "zahl", "wert": wert, "einheit": einheit,
                                       "toleranz_rel": tol,
                                       "fehler": [{"wert": w, "hinweis": h} for w, h in fehler]},
            "hilfen": list(hilfen), "loesung": list(loesung)}


def WAHL(text, optionen, richtig, hilfen, loesung, mehrfach=False):
    return {"text": text, "pruefung": {"typ": "auswahl", "optionen": optionen, "richtig": richtig,
                                       "mehrfach": mehrfach},
            "hilfen": list(hilfen), "loesung": list(loesung)}


def ZUORDNEN(text, spalten, zeilen, hilfen, loesung):
    assert all(len(z) == len(spalten) for z in zeilen)
    return {"text": text, "pruefung": {"typ": "zuordnen", "spalten": spalten, "zeilen": zeilen},
            "hilfen": list(hilfen), "loesung": list(loesung)}


def GEGGES(text, angaben, symbole, gesucht, hilfen, loesung):
    """angaben: Liste (Textstelle im Kontext, Formelzeichen oder NICHT)."""
    assert gesucht in symbole
    for _, g in angaben:
        assert g in symbole + [NICHT], g
    return {"text": text, "pruefung": {"typ": "geg_ges",
                                       "angaben": [{"text": a, "groesse": g} for a, g in angaben],
                                       "symbole": symbole, "gesucht": gesucht},
            "hilfen": list(hilfen), "loesung": list(loesung)}


def FORMEL(text, bausteine, loesungen, hilfen, loesung):
    for l in loesungen:
        assert all(b in bausteine for b in l), l
    return {"text": text, "pruefung": {"typ": "formel", "bausteine": bausteine, "loesungen": loesungen},
            "hilfen": list(hilfen), "loesung": list(loesung)}


def KETTE(text, elemente, hilfen, loesung):
    return {"text": text, "pruefung": {"typ": "reihenfolge", "elemente": elemente},
            "hilfen": list(hilfen), "loesung": list(loesung)}


def SUCHE(text, zeilen, falsch, hilfen, loesung):
    return {"text": text, "pruefung": {"typ": "fehlersuche", "zeilen": zeilen, "falsch": falsch},
            "hilfen": list(hilfen), "loesung": list(loesung)}


WELTEN = []
LEVEL = []
FEHLERKATALOG = []


def welt(wid, name, lager, thema, merke):
    WELTEN.append({"id": wid, "name": name, "lager": lager, "thema": thema, "merke": merke})


def level(lid, wid, art, titel, minuten, kontext, teile, abbildung=None, fehler_ids=()):
    for i, t in enumerate(teile):
        t["id"] = "abcdefgh"[i]
        if t["pruefung"]["typ"] == "geg_ges":
            for a in t["pruefung"]["angaben"]:
                assert kontext.count(a["text"]) == 1, (lid, a["text"])
    LEVEL.append({"id": lid, "welt": wid, "art": art, "titel": titel, "minuten": minuten,
                  "kontext": kontext, "abbildung": abbildung, "teile": teile,
                  "fehlerbilder": list(fehler_ids)})


def fehlerbild(fid, kurz, beispiel, wo):
    FEHLERKATALOG.append({"id": fid, "kurz": kurz, "beispiel": beispiel, "wo": wo})


# ============================================================================ Fehlerkatalog
fehlerbild("F1", "Formelzeichen und Einheit verwechselt, vor allem das doppelte W",
           "W für die Arbeit und W für die Einheit Watt; J und W; N und J",
           "G1, A1, L1, Gipfel a")
fehlerbild("F2", "Größe und Einheit passen nicht zusammen",
           "Gewichtskraft in kg, Arbeit in N, Wirkungsgrad mit Einheit",
           "G1, G3, A1, N1, Gipfel a")
fehlerbild("F3", "Masse statt Gewichtskraft in die Formel eingesetzt",
           "W = 250 kg · 8 m = 2 000 J statt 19 620 J",
           "A3, E4, L3, Z1, Z2")
fehlerbild("F4", "Einheiten nicht umgerechnet",
           "45 min statt 2 700 s, 6 kJ statt 6 000 J, 100 g statt 0,1 kg, kW statt W",
           "G2, A3, L2, L3, Gipfel d, Z3")
fehlerbild("F5", "Formel falsch umgestellt",
           "t = P : W statt t = W : P, m = F_G · g statt m = F_G : g",
           "G2, N4, Z1")
fehlerbild("F6", "Beim Wirkungsgrad die falschen Größen genommen",
           "Werte vertauscht (η > 1), Abwärme statt nutzbarer Energie eingesetzt, "
           "nutzbare Energie durch die Abwärme statt durch die aufgewandte Energie geteilt",
           "N2, N3, N4, Z2")
fehlerbild("F7", "Gegebene und gesuchte Größen nicht aus dem Text erkannt",
           "„um 8 m nach oben“ ist der Weg s, „in 20 s“ wird für die Arbeit nicht gebraucht, "
           "„mit der Leistung 400 W“ ist P",
           "A3, N2, L3, Z1")
fehlerbild("F8", "Arbeit ohne Weg oder Kraft quer zum Weg",
           "Tasche halten, Tasche waagerecht tragen (keine Hubarbeit)",
           "A2")
fehlerbild("F9", "Arbeit und Leistung verwechselt",
           "„Der Schnellere verrichtet mehr Arbeit.“",
           "Gipfel b und c")
fehlerbild("F10", "Energie verbraucht statt umgewandelt, Energieformen verwechselt",
           "„Die Bewegungsenergie ist weg.“ Wo die Lage- und wo die Bewegungsenergie maximal ist",
           "E1, E2, E3, E4")
fehlerbild("F11", "Mit g = 10 N/kg statt 9,81 N/kg gerechnet",
           "W = 20 000 J statt 19 620 J",
           "alle Aufgaben mit Masse: Rückmeldung „Rechne mit g = 9,81 N/kg.“")

G10 = "Fast: Rechne mit g = 9,81 N/kg."
MASSE = "Du hast die Masse eingesetzt. In die Formel gehört eine Kraft: erst $F_G = m \\cdot g$ berechnen."
MIN = "Rechne die Minuten zuerst in Sekunden um: 1 min = 60 s."
KILO = "Prüfe die Einheit: 1 kJ = 1 000 J und 1 kW = 1 000 W."

SYM_ARBEIT = [M_, FG, S_, T_, W_, P_]
SYM_ENERGIE = [EAUF, ENUTZ, ETH, ETA, W_, P_]

# ============================================================================ Welt 1 Gewichtskraft
welt("G", "Gewichtskraft", "Basislager",
     "Masse, Gewichtskraft und Ortsfaktor",
     ["$F_G = m \\cdot g$ mit $g = 9{,}81\\,\\tfrac{N}{kg}$",
      "Die Masse in kg, die Gewichtskraft in N."])

level("G1", "G", "Memory", "Drei Größen, drei Einheiten", 1.5,
      "Für die Gewichtskraft brauchst du drei Größen.",
      [ZUORDNEN("Ordne jeder Größe ihr Formelzeichen und ihre Einheit zu.",
                ["Größe", "Formelzeichen", "Einheit"],
                [["Masse", M_, "kg"], ["Gewichtskraft", FG, "N"], ["Ortsfaktor", GO, "N/kg"]],
                ["Die Kraft misst man in Newton."],
                ["Masse: $m$ in kg · Gewichtskraft: $F_G$ in N · Ortsfaktor: $g$ in N/kg"]),
       FORMEL("Lege die Formel für die Gewichtskraft.",
              [FG, M_, GO, "=", "·", ":"],
              [[FG, "=", M_, "·", GO], [FG, "=", GO, "·", M_]],
              ["Die Gewichtskraft ist das Produkt aus zwei Größen."],
              ["$F_G = m \\cdot g$"])],
      fehler_ids=["F1", "F2"])

V_FG_RANZEN = r2(6 * G)
V_FG_SCHOKO = r2(0.1 * G)
V_M_KISTE = r2(490.5 / G)
assert (V_FG_RANZEN, V_FG_SCHOKO, V_M_KISTE) == (58.86, 0.98, 50.0)
level("G2", "G", "Blitzrunde", "Drei schnelle Rechnungen", 2,
      "Rechne mit $g = 9{,}81\\,\\tfrac{N}{kg}$ und runde auf zwei Nachkommastellen. Nutze den "
      "Taschenrechner.",
      [ZAHL("Ein Schulranzen hat die Masse 6 kg. Berechne seine Gewichtskraft.",
            V_FG_RANZEN, "N",
            ["$F_G = m \\cdot g$"],
            ["$F_G = 6\\,kg \\cdot 9{,}81\\,\\tfrac{N}{kg} = 58{,}86\\,N$"],
            [(60, G10), (6, "Du hast die Masse abgeschrieben. Masse und Gewichtskraft sind "
                            "verschiedene Größen: $F_G = m \\cdot g$."),
             (r2(6 / G), "Du hast geteilt. Bei der Gewichtskraft wird multipliziert.")]),
       ZAHL("Eine Tafel Schokolade hat die Masse 100 g. Berechne ihre Gewichtskraft.",
            V_FG_SCHOKO, "N",
            ["Rechne die Masse zuerst in Kilogramm um.", "100 g = 0,1 kg"],
            ["$F_G = 0{,}1\\,kg \\cdot 9{,}81\\,\\tfrac{N}{kg} = 0{,}98\\,N$"],
            [(981, "Die Masse muss in Kilogramm stehen: 100 g = 0,1 kg."), (1, G10)]),
       ZAHL("Auf eine Kiste wirkt die Gewichtskraft 490,5 N. Berechne ihre Masse.",
            V_M_KISTE, "kg",
            ["Stelle $F_G = m \\cdot g$ nach $m$ um.", "$m = F_G : g$"],
            ["$m = \\dfrac{F_G}{g} = \\dfrac{490{,}5\\,N}{9{,}81\\,\\tfrac{N}{kg}} = 50\\,kg$"],
            [(r2(490.5 * G), "Du hast multipliziert. Gesucht ist die Masse: $m = F_G : g$."),
             (49.05, G10)])],
      fehler_ids=["F4", "F5", "F11"])

level("G3", "G", "Konfusius", "Konfusius rechnet", 1,
      "Konfusius berechnet die Gewichtskraft eines Fahrrads mit der Masse 15 kg.",
      [SUCHE("Tippe auf die Zeile, in der der Fehler steht.",
             ["geg.:  $m = 15\\,kg$     ges.:  $F_G$",
              "$F_G = m \\cdot g$",
              "$F_G = 15\\,kg \\cdot 9{,}81\\,\\tfrac{N}{kg}$",
              "$F_G = 147{,}15\\,kg$"], 3,
             ["Prüfe die Einheit im Ergebnis."],
             ["Die letzte Zeile: Eine Kraft hat die Einheit Newton. Richtig ist $F_G = 147{,}15\\,N$."]),
       WAHL("Gib an, was Konfusius falsch gemacht hat.",
            ["Die Einheit muss N heißen, nicht kg.", "Er hätte durch g teilen müssen.",
             "Die Masse muss in Gramm eingesetzt werden.", "Er hätte mit 10 rechnen müssen."], [0],
            ["Welche Einheit hat eine Kraft?"],
            ["Die Rechnung stimmt, nur die Einheit nicht: Kräfte werden in Newton angegeben."])],
      fehler_ids=["F2"])

# ============================================================================ Welt 2 Arbeit
welt("A", "Arbeit", "Lager 1",
     "Mechanische Arbeit und ihre Arten",
     ["Mechanische Arbeit wird verrichtet, wenn ein Körper durch eine Kraft bewegt, "
      "gebremst oder verformt wird.",
      "$W = F \\cdot s$, Einheit 1 Nm = 1 J",
      "Ohne Weg in Richtung der Kraft wird keine Arbeit verrichtet."])

level("A1", "A", "Memory", "Die Größen der Arbeit", 1.5,
      "Für die mechanische Arbeit brauchst du drei Größen.",
      [ZUORDNEN("Ordne jeder Größe ihr Formelzeichen und ihre Einheit zu.",
                ["Größe", "Formelzeichen", "Einheit"],
                [["Arbeit", W_, "J"], ["Kraft", F_, "N"], ["Weg", S_, "m"]],
                ["Die Arbeit hat dieselbe Einheit wie die Energie."],
                ["Arbeit: $W$ in J · Kraft: $F$ in N · Weg: $s$ in m"]),
       WAHL("Gib an, welche Einheit dasselbe ist wie 1 J.",
            ["1 Nm", "1 N/m", "1 W", "1 kg · m"], [0],
            ["Setze die Einheiten in $W = F \\cdot s$ ein."],
            ["1 J = 1 N · 1 m = 1 Nm"]),
       FORMEL("Lege die Formel für die Arbeit.",
              [W_, F_, S_, "=", "·", ":"],
              [[W_, "=", F_, "·", S_], [W_, "=", S_, "·", F_]],
              ["Kraft und Weg werden multipliziert."],
              ["$W = F \\cdot s$"])],
      fehler_ids=["F1", "F2"])

ARTEN = ["Hubarbeit", "Reibungsarbeit", "Verformungsarbeit", "Beschleunigungsarbeit", "keine Arbeit"]
level("A2", "A", "Memory", "Arbeit oder nicht?", 1.5,
      "Nicht jede Anstrengung ist mechanische Arbeit.",
      [ZUORDNEN("Ordne jedem Vorgang die Art der Arbeit zu.",
                ["Vorgang", "Art der Arbeit"],
                [["Ein Koffer wird auf die Gepäckablage gehoben.", "Hubarbeit"],
                 ["Ein Schlitten wird über ebenen Schnee gezogen.", "Reibungsarbeit"],
                 ["Eine Feder wird zusammengedrückt.", "Verformungsarbeit"],
                 ["Ein Radfahrer fährt an der Ampel an.", "Beschleunigungsarbeit"],
                 ["Du hältst eine schwere Tasche ruhig in der Hand.", "keine Arbeit"]],
                ["Wozu wird die Kraft gebraucht: zum Heben, gegen Reibung, zum Verformen oder "
                 "zum Schnellerwerden?", "Ohne Weg wird keine Arbeit verrichtet."],
                ["Heben: Hubarbeit · Ziehen gegen die Reibung: Reibungsarbeit · Zusammendrücken: "
                 "Verformungsarbeit · Anfahren: Beschleunigungsarbeit · Halten: keine Arbeit, "
                 "kein Weg"]),
       WAHL("Du trägst die Tasche waagerecht über den Schulhof. Entscheide, ob du dabei "
            "Hubarbeit verrichtest.",
            ["Nein, die Kraft wirkt nach oben, der Weg verläuft waagerecht.",
             "Ja, weil eine Kraft wirkt.", "Ja, weil ein Weg zurückgelegt wird.",
             "Nein, weil die Tasche zu leicht ist."], [0],
            ["In welche Richtung wirkt deine Haltekraft? In welche Richtung bewegst du die Tasche?"],
            ["Keine Hubarbeit: Die Haltekraft wirkt nach oben, die Tasche bewegt sich waagerecht. "
             "Arbeit braucht Kraft und Weg in dieselbe Richtung."])],
      fehler_ids=["F8"])

V_A3_FG = r2(250 * G)
V_A3_W = r2(V_A3_FG * 8)
assert (V_A3_FG, V_A3_W) == (2452.5, 19620.0)
level("A3", "A", "Mission", "Der Baukran", 3.5,
      "Ein Baukran hebt eine Palette mit der Masse 250 kg in 20 s um 8 m nach oben. "
      "Berechne die verrichtete Arbeit.",
      [GEGGES("Tippe auf die markierten Angaben und ordne jeder ihr Formelzeichen zu. "
              "Gib dann die gesuchte Größe an.",
              [("250 kg", M_), ("20 s", T_), ("8 m", S_)], SYM_ARBEIT, W_,
              ["„um 8 m nach oben“ ist der Weg."],
              ["geg.: $m = 250\\,kg$, $t = 20\\,s$, $s = 8\\,m$     ges.: $W$"]),
       WAHL("Gib an, welche Angabe du für die Arbeit nicht brauchst.",
            ["die Zeit 20 s", "die Masse 250 kg", "den Weg 8 m"], [0],
            ["Welche Größen stehen in $W = F \\cdot s$?"],
            ["Die Zeit: Für die Arbeit zählen nur Kraft und Weg. Die Zeit braucht man erst für "
             "die Leistung."]),
       WAHL("Gib an, welche Kraft du in $W = F \\cdot s$ einsetzt.",
            ["die Gewichtskraft der Palette", "die Masse der Palette", "den Ortsfaktor",
             "die Zeit"], [0],
            ["Beim Heben muss der Kran die Palette gegen ihre Gewichtskraft nach oben ziehen."],
            ["Die Hubkraft ist so groß wie die Gewichtskraft. Also zuerst $F_G$ berechnen."]),
       ZAHL("Berechne die Gewichtskraft der Palette.", V_A3_FG, "N",
            ["$F_G = m \\cdot g$"],
            ["$F_G = 250\\,kg \\cdot 9{,}81\\,\\tfrac{N}{kg} = 2\\,452{,}5\\,N$"],
            [(2500, G10), (r2(250 / G), "Du hast geteilt. $F_G = m \\cdot g$.")]),
       ZAHL("Berechne die Arbeit.", V_A3_W, "J",
            ["$W = F_G \\cdot s$"],
            ["$W = 2\\,452{,}5\\,N \\cdot 8\\,m = 19\\,620\\,J$"],
            [(2000, MASSE), (20000, G10), (r2(V_A3_FG * 20), "Du hast die Zeit statt des Wegs "
                                                             "eingesetzt. Der Weg ist die Höhe: 8 m.")]),
       ZAHL("Gib die Arbeit in Kilojoule an.", r2(V_A3_W / 1000), "kJ",
            ["1 kJ = 1 000 J"],
            ["$19\\,620\\,J = 19{,}62\\,kJ$"],
            [(V_A3_W, "Teile durch 1 000: 1 kJ = 1 000 J.")])],
      fehler_ids=["F3", "F7", "F4", "F11"])

# ============================================================================ Welt 3 Energie
welt("E", "Energie", "Lager 2",
     "Energie, Energieformen und Energieerhaltung",
     ["Energie ist die Fähigkeit, Arbeit zu verrichten, Wärme abzugeben oder Licht auszusenden.",
      "Formelzeichen $E$, Einheit 1 J. Verrichtete Arbeit ist übertragene Energie: "
      "$W = \\Delta E$.",
      "Energie kann weder erzeugt noch vernichtet werden. Sie wird nur umgewandelt."])

level("E1", "E", "Memory", "Energieformen erkennen", 1.5,
      "In jedem Beispiel steckt Energie in einer bestimmten Form.",
      [ZUORDNEN("Ordne jedem Beispiel die Energieform zu.",
                ["Beispiel", "Energieform"],
                [["Wasser im Stausee", "Lageenergie"], ["gespannte Feder", "Spannenergie"],
                 ["rollender Ball", "Bewegungsenergie"], ["heißer Tee", "thermische Energie"],
                 ["Benzin im Tank", "chemische Energie"], ["Sonnenlicht", "Strahlungsenergie"]],
                ["Lage, Spannung und Bewegung gehören zur mechanischen Energie."],
                ["Stausee: Lageenergie · Feder: Spannenergie · Ball: Bewegungsenergie · Tee: "
                 "thermische Energie · Benzin: chemische Energie · Sonnenlicht: Strahlungsenergie"]),
       WAHL("Gib Formelzeichen und Einheit der Energie an.",
            ["$E$ und J", "$E$ und N", "$W$ und W", "$P$ und J"], [0],
            ["Arbeit und Energie haben dieselbe Einheit."],
            ["Formelzeichen $E$, Einheit 1 J (Joule)"])],
      fehler_ids=["F10", "F1"])

level("E2", "E", "Bild", "Die Achterbahn", 1.5,
      "Ein Wagen startet ohne Antrieb oben am ersten Hügel (A), fährt hinunter in die Senke (B) "
      "und auf einen zweiten, niedrigeren Hügel (C). Die Reibung wird nicht beachtet.",
      [WAHL("Gib an, an welcher Stelle die Lageenergie am größten ist.",
            ["A", "B", "C"], [0],
            ["Wo ist der Wagen am höchsten?"],
            ["Bei A: Dort ist der Wagen am höchsten."]),
       WAHL("Gib an, an welcher Stelle die Bewegungsenergie am größten ist.",
            ["B", "A", "C"], [0],
            ["Wo ist der Wagen am schnellsten?"],
            ["Bei B: Die Lageenergie ist dort vollständig in Bewegungsenergie umgewandelt."]),
       WAHL("Beschreibe, welche Energie der Wagen bei C hat.",
            ["Lageenergie und Bewegungsenergie", "nur Lageenergie", "nur Bewegungsenergie",
             "keine Energie"], [0],
            ["Der Wagen ist bei C oben, aber noch nicht so hoch wie bei A."],
            ["Lageenergie und Bewegungsenergie: Nur ein Teil ist wieder in Lageenergie "
             "umgewandelt, der Wagen rollt weiter."])],
      abbildung={"typ": "achterbahn", "punkte": {"A": "erster Hügel, am höchsten",
                                                 "B": "Senke, am tiefsten",
                                                 "C": "zweiter Hügel, niedriger als A"}},
      fehler_ids=["F10"])

level("E3", "E", "Kette", "Licht vom Fahrrad", 1.5,
      "Beim Fahrradfahren treibt das Rad einen Dynamo an. Der Dynamo versorgt die Lampe.",
      [KETTE("Bringe die Energieformen in die richtige Reihenfolge.",
             ["chemische Energie (Muskeln)", "Bewegungsenergie (Rad)", "elektrische Energie (Dynamo)",
              "Strahlungsenergie (Lampe)"],
             ["Womit beginnt alles? Woher bekommt der Körper seine Energie?"],
             ["chemische Energie → Bewegungsenergie → elektrische Energie → Strahlungsenergie"]),
       WAHL("Vor der Ampel bremst du bis zum Stillstand. Gib an, was mit der Bewegungsenergie "
            "geschieht.",
            ["Sie wird in thermische Energie umgewandelt.", "Sie ist verbraucht.",
             "Sie ist vernichtet.", "Sie bleibt im Fahrrad gespeichert."], [0],
            ["Energie kann weder erzeugt noch vernichtet werden.",
             "Bremse und Reifen werden beim Bremsen warm."],
            ["Sie wird in thermische Energie umgewandelt. Bremse und Reifen werden warm."])],
      fehler_ids=["F10"])

V_E4_W = r2(r2(8 * G) * 1.5)
assert V_E4_W == 117.72
level("E4", "E", "Mission", "Der Rucksack auf dem Schrank", 1.5,
      "Ein Schüler hebt seinen Rucksack mit der Masse 8 kg auf einen 1,5 m hohen Schrank.",
      [ZAHL("Berechne die verrichtete Hubarbeit.", V_E4_W, "J",
            ["Zuerst die Gewichtskraft: $F_G = m \\cdot g$.", "Dann $W = F_G \\cdot s$."],
            ["$F_G = 8\\,kg \\cdot 9{,}81\\,\\tfrac{N}{kg} = 78{,}48\\,N$",
             "$W = 78{,}48\\,N \\cdot 1{,}5\\,m = 117{,}72\\,J$"],
            [(12, MASSE), (120, G10), (78.48, "Das ist erst die Gewichtskraft. Multipliziere "
                                              "noch mit dem Weg.")]),
       WAHL("Gib an, um wie viel die Lageenergie des Rucksacks zunimmt.",
            ["um 117,72 J", "um 0 J", "um 78,48 N", "um 8 kg"], [0],
            ["Verrichtete Arbeit ist übertragene Energie: $W = \\Delta E$."],
            ["Um 117,72 J: Die Hubarbeit steckt jetzt als Lageenergie im Rucksack."])],
      fehler_ids=["F3", "F10", "F11"])

# ============================================================================ Welt 4 Wirkungsgrad
welt("N", "Wirkungsgrad", "Lager 3",
     "Nutzbare und aufgewandte Energie",
     ["Der Wirkungsgrad gibt das Verhältnis aus nutzbarer zu aufgewandter Energie an.",
      "$\\eta = \\dfrac{E_{nutz}}{E_{auf}}$, keine Einheit oder in Prozent",
      "Der Wirkungsgrad liegt immer zwischen 0 und 100 %."])

level("N1", "N", "Memory", "Die Größen des Wirkungsgrads", 1.5,
      "Beim Wirkungsgrad kommt es darauf an, welche Energie oben und welche unten steht.",
      [ZUORDNEN("Ordne jeder Größe ihr Formelzeichen und ihre Einheit zu.",
                ["Größe", "Formelzeichen", "Einheit"],
                [["aufgewandte Energie", EAUF, "J"], ["nutzbare Energie", ENUTZ, "J"],
                 ["Wirkungsgrad", ETA, "keine Einheit"]],
                ["Beide Energien haben die Einheit Joule. Beim Teilen kürzt sie sich weg."],
                ["aufgewandte Energie: $E_{auf}$ in J · nutzbare Energie: $E_{nutz}$ in J · "
                 "Wirkungsgrad: $\\eta$ ohne Einheit oder in Prozent"]),
       FORMEL("Lege die Formel für den Wirkungsgrad.",
              [ETA, ENUTZ, EAUF, ETH, "=", ":", "·"],
              [[ETA, "=", ENUTZ, ":", EAUF]],
              ["Die nutzbare Energie steht oben.", "Unten steht alles, was hineingeht."],
              ["$\\eta = E_{nutz} : E_{auf}$"]),
       WAHL("Wähle alle Werte aus, die als Wirkungsgrad möglich sind.",
            ["0,35", "35 %", "1,4", "140 %", "35 J"], [0, 1],
            ["Der Wirkungsgrad liegt zwischen 0 und 1, also zwischen 0 und 100 %."],
            ["0,35 und 35 % bedeuten dasselbe. Werte über 1 widersprechen dem "
             "Energieerhaltungssatz, Joule ist keine Einheit des Wirkungsgrads."], mehrfach=True)],
      fehler_ids=["F2", "F6"])

V_N2 = 180 / 200
assert V_N2 == 0.9
level("N2", "N", "Mission", "Der Wasserkocher", 2,
      "Ein Wasserkocher nimmt 200 kJ elektrische Energie auf. Davon erwärmen 180 kJ das Wasser. "
      "Die übrigen 20 kJ gehen an die Umgebung. Berechne den Wirkungsgrad.",
      [GEGGES("Tippe auf die markierten Angaben und ordne jeder ihr Formelzeichen zu. "
              "Gib dann die gesuchte Größe an.",
              [("200 kJ", EAUF), ("180 kJ", ENUTZ), ("20 kJ", ETH)], SYM_ENERGIE, ETA,
              ["Aufgewandt ist alles, was hineingeht. Nutzbar ist, was dem Zweck dient.",
               "Wozu ist ein Wasserkocher da?"],
              ["geg.: $E_{auf} = 200\\,kJ$, $E_{nutz} = 180\\,kJ$, $E_{therm} = 20\\,kJ$     "
               "ges.: $\\eta$"]),
       ZAHL("Berechne den Wirkungsgrad als Dezimalzahl.", V_N2, "",
            ["$\\eta = E_{nutz} : E_{auf}$"],
            ["$\\eta = \\dfrac{180\\,kJ}{200\\,kJ} = 0{,}9$"],
            [(r2(200 / 180), "Du hast die Werte vertauscht. Oben steht die nutzbare Energie, "
                             "der Wirkungsgrad ist immer kleiner als 1."),
             (0.1, "Du hast die Energie eingesetzt, die an die Umgebung geht. Oben steht die "
                   "nutzbare Energie."),
             (9, "Unten steht die aufgewandte Energie, also alles, was hineingeht.")]),
       ZAHL("Gib den Wirkungsgrad in Prozent an.", 90, "%",
            ["Multipliziere mit 100 %."],
            ["$0{,}9 = 90\\,\\%$"],
            [(0.9, "Das ist die Dezimalzahl. Für Prozent mit 100 multiplizieren.")])],
      fehler_ids=["F6", "F7"])

level("N3", "N", "Bild", "Die LED-Lampe", 1.5,
      "Eine LED-Lampe gibt in jeder Sekunde 30 J als Licht ab. 70 J werden in thermische "
      "Energie umgewandelt.",
      [ZAHL("Bestimme die aufgewandte elektrische Energie je Sekunde.", 100, "J",
            ["Nach dem Energieerhaltungssatz geht keine Energie verloren.",
             "Die aufgewandte Energie ist die Summe aus Licht und Wärme."],
            ["$E_{auf} = 30\\,J + 70\\,J = 100\\,J$"],
            [(40, "Die Energien werden addiert: Alles, was herauskommt, ist vorher "
                  "hineingegangen.")]),
       ZAHL("Berechne den Wirkungsgrad als Dezimalzahl.", 0.3, "",
            ["Nutzbar ist bei einer Lampe das Licht."],
            ["$\\eta = \\dfrac{30\\,J}{100\\,J} = 0{,}3$"],
            [(r2(30 / 70), "Unten steht die gesamte aufgewandte Energie, nicht nur die Wärme."),
             (0.7, "Die Wärme ist hier nicht nutzbar. Nutzbar ist das Licht."),
             (r2(100 / 30), "Du hast vertauscht. Der Wirkungsgrad ist immer kleiner als 1.")])],
      abbildung={"typ": "fluss", "auf": "?", "nutz": "Licht: 30 J", "rest": "Wärme: 70 J"},
      fehler_ids=["F6"])

V_N4 = 0.8 * 5
assert V_N4 == 4.0
level("N4", "N", "Blitzrunde", "Der Elektromotor", 1,
      "Ein Elektromotor hat den Wirkungsgrad 0,8. Er nimmt 5 kJ elektrische Energie auf.",
      [FORMEL("Stelle die Formel nach der nutzbaren Energie um.",
              [ETA, ENUTZ, EAUF, "=", ":", "·"],
              [[ENUTZ, "=", ETA, "·", EAUF], [ENUTZ, "=", EAUF, "·", ETA]],
              ["Multipliziere beide Seiten von $\\eta = E_{nutz} : E_{auf}$ mit $E_{auf}$."],
              ["$E_{nutz} = \\eta \\cdot E_{auf}$"]),
       ZAHL("Berechne die nutzbare Energie.", V_N4, "kJ",
            ["$E_{nutz} = \\eta \\cdot E_{auf}$"],
            ["$E_{nutz} = 0{,}8 \\cdot 5\\,kJ = 4\\,kJ$"],
            [(6.25, "Du hast geteilt. Die nutzbare Energie ist kleiner als die aufgewandte: "
                    "multiplizieren."), (1, "Das ist die Energie, die nicht nutzbar ist.")])],
      fehler_ids=["F5", "F6"])

# ============================================================================ Welt 5 Leistung
welt("L", "Leistung", "Lager 4",
     "Mechanische Leistung",
     ["Die mechanische Leistung gibt an, wie viel mechanische Arbeit in jeder Sekunde "
      "verrichtet wird.",
      "$P = W : t$, Einheit 1 W = 1 J/s, 1 kW = 1 000 W",
      "Achtung: $W$ ist das Formelzeichen der Arbeit, W (Watt) die Einheit der Leistung."])

level("L1", "L", "Memory", "Das doppelte W", 2,
      "Der Buchstabe W kommt zweimal vor: einmal als Formelzeichen, einmal als Einheit.",
      [ZUORDNEN("Ordne jeder Größe ihr Formelzeichen und ihre Einheit zu.",
                ["Größe", "Formelzeichen", "Einheit"],
                [["Leistung", P_, "W"], ["Arbeit", W_, "J"], ["Zeit", T_, "s"]],
                ["Die Leistung wird in Watt gemessen, die Arbeit in Joule."],
                ["Leistung: $P$ in W (Watt) · Arbeit: $W$ in J (Joule) · Zeit: $t$ in s"]),
       WAHL("Ein Mixer hat die Leistung $P = 500\\,W$. Gib an, was W hier bedeutet.",
            ["die Einheit Watt", "die Arbeit", "den Weg", "die Gewichtskraft"], [0],
            ["Steht W nach einer Zahl, ist es eine Einheit."],
            ["Hinter der Zahl steht die Einheit: W heißt hier Watt."]),
       WAHL("Ein Kran verrichtet $W = 300\\,J$. Gib an, was W hier bedeutet.",
            ["die Arbeit", "die Einheit Watt", "den Wirkungsgrad", "die Leistung"], [0],
            ["Steht W vor dem Gleichheitszeichen, ist es eine Größe."],
            ["Vor dem Gleichheitszeichen steht das Formelzeichen: $W$ ist die Arbeit, "
             "ihre Einheit ist J."]),
       FORMEL("Lege die Formel für die Leistung.",
              [P_, W_, T_, "=", ":", "·"],
              [[P_, "=", W_, ":", T_]],
              ["Leistung ist Arbeit je Sekunde."],
              ["$P = W : t$"])],
      fehler_ids=["F1"])

level("L2", "L", "Blitzrunde", "Umrechnen", 1,
      "Gib die Ergebnisse in der angegebenen Einheit an.",
      [ZAHL("Rechne 2,5 kW in W um.", 2500, "W", ["1 kW = 1 000 W"], ["$2{,}5\\,kW = 2\\,500\\,W$"],
            [(250, KILO), (25, KILO)]),
       ZAHL("Rechne 4 min in s um.", 240, "s", ["1 min = 60 s"], ["$4\\,min = 240\\,s$"],
            [(400, MIN), (4, MIN)]),
       ZAHL("Rechne 1 500 W in kW um.", 1.5, "kW", ["1 000 W = 1 kW"], ["$1\\,500\\,W = 1{,}5\\,kW$"],
            [(15, KILO), (150, KILO)])],
      fehler_ids=["F4"])

V_L3_T = 50 * 60
V_L3_FG = r2(80 * G)
V_L3_W = r2(V_L3_FG * 600)
V_L3_P = r2(V_L3_W / V_L3_T)
assert (V_L3_T, V_L3_FG, V_L3_W, V_L3_P) == (3000, 784.8, 470880.0, 156.96)
level("L3", "L", "Mission", "Der Bergsteiger", 3,
      "Ein Bergsteiger hat mit Rucksack die Masse 80 kg. Er steigt in 50 min auf einen 600 m "
      "höher gelegenen Gipfel. Berechne seine mittlere Leistung.",
      [GEGGES("Tippe auf die markierten Angaben und ordne jeder ihr Formelzeichen zu. "
              "Gib dann die gesuchte Größe an.",
              [("80 kg", M_), ("50 min", T_), ("600 m", S_)], SYM_ARBEIT, P_,
              ["„600 m höher“ ist der Weg, gegen die Gewichtskraft nach oben."],
              ["geg.: $m = 80\\,kg$, $t = 50\\,min$, $s = 600\\,m$     ges.: $P$"]),
       ZAHL("Rechne die Zeit in Sekunden um.", V_L3_T, "s", ["1 min = 60 s"],
            ["$t = 50\\,min = 3\\,000\\,s$"], [(50, MIN), (5000, MIN)]),
       ZAHL("Berechne die Gewichtskraft.", V_L3_FG, "N", ["$F_G = m \\cdot g$"],
            ["$F_G = 80\\,kg \\cdot 9{,}81\\,\\tfrac{N}{kg} = 784{,}8\\,N$"], [(800, G10)]),
       ZAHL("Berechne die Arbeit.", V_L3_W, "J", ["$W = F_G \\cdot s$"],
            ["$W = 784{,}8\\,N \\cdot 600\\,m = 470\\,880\\,J$"],
            [(48000, MASSE), (480000, G10)]),
       ZAHL("Berechne die mittlere Leistung.", V_L3_P, "W", ["$P = W : t$"],
            ["$P = \\dfrac{470\\,880\\,J}{3\\,000\\,s} = 156{,}96\\,W$"],
            [(r2(V_L3_W / 50), "Du hast die Zeit in Minuten eingesetzt. Rechne mit 3 000 s."),
             (160, G10)])],
      fehler_ids=["F7", "F4", "F3", "F11"])

# ============================================================================ Gipfel (gemischt)
welt("X", "Gipfel", "Gipfel",
     "Alles gemischt", ["Kraft in N, Arbeit und Energie in J, Leistung in W, Wirkungsgrad ohne "
                        "Einheit."])

level("X1", "X", "Gipfel", "Größen-Chaos", 4,
      "Am Gipfel wird alles gemischt.",
      [ZUORDNEN("Ordne jeder Einheit die passende Größe zu.",
                ["Einheit", "Größe"],
                [["N", "Kraft"], ["J", "Arbeit oder Energie"], ["W", "Leistung"],
                 ["kg", "Masse"], ["N/kg", "Ortsfaktor"], ["keine Einheit", "Wirkungsgrad"]],
                ["Joule passt zu zwei Größen."],
                ["N: Kraft · J: Arbeit oder Energie · W: Leistung · kg: Masse · N/kg: Ortsfaktor · "
                 "ohne Einheit: Wirkungsgrad"]),
       WAHL("Anna und Ben tragen gleich schwere Kisten in den zweiten Stock. Anna braucht "
            "30 s, Ben 50 s. Gib an, wer die größere Arbeit verrichtet.",
            ["Beide verrichten die gleiche Arbeit.", "Anna", "Ben"], [0],
            ["Arbeit ist Kraft mal Weg. Spielt die Zeit eine Rolle?"],
            ["Gleiche Kraft, gleicher Weg, also gleiche Arbeit."]),
       WAHL("Gib an, wer die größere Leistung hat.", ["Anna", "Ben", "Beide gleich"], [0],
            ["Leistung ist Arbeit je Sekunde."],
            ["Anna: Sie verrichtet dieselbe Arbeit in kürzerer Zeit."]),
       SUCHE("Konfusius berechnet die Leistung eines Motors, der in 2 min die Arbeit 6 kJ "
             "verrichtet. Tippe auf die Zeile, in der der Fehler steht.",
             ["geg.:  $W = 6\\,kJ$, $t = 2\\,min$     ges.:  $P$",
              "$P = W : t$",
              "$P = 6\\,kJ : 2\\,min$",
              "$P = 3\\,W$"], 3,
             ["Rechne 6 kJ und 2 min um und prüfe das Ergebnis."],
             ["Die letzte Zeile: 6 kJ : 2 min ergibt 3 kJ je Minute, nicht 3 W. Vor dem Teilen "
              "umrechnen: 6 000 J : 120 s."]),
       ZAHL("Berechne die richtige Leistung.", 50, "W",
            ["6 kJ = 6 000 J, 2 min = 120 s"],
            ["$P = \\dfrac{6\\,000\\,J}{120\\,s} = 50\\,W$"],
            [(3, "Rechne zuerst um: 6 kJ = 6 000 J und 2 min = 120 s."),
             (3000, MIN), (0.05, KILO)])],
      fehler_ids=["F2", "F9", "F4"])

# ============================================================================ Zusatzroute (Profi)
welt("Z", "Zusatzroute", "Zusatzroute",
     "Für alle, die oben angekommen sind", ["Mehrere Schritte nacheinander, wie in der "
                                            "Leistungskontrolle."])

V_Z1_FG = r2(45 * G)
V_Z1_W = r2(V_Z1_FG * 5)
V_Z1_T = r2(V_Z1_W / 400)
assert (V_Z1_FG, V_Z1_W, V_Z1_T) == (441.45, 2207.25, 5.52)
level("Z1", "Z", "Mission", "Seilklettern", 3,
      "Lena hat die Masse 45 kg. Sie klettert mit der Leistung 400 W ein 5 m hohes Seil hinauf. "
      "Berechne die Zeit, die sie dafür braucht.",
      [GEGGES("Tippe auf die markierten Angaben und ordne jeder ihr Formelzeichen zu. "
              "Gib dann die gesuchte Größe an.",
              [("45 kg", M_), ("400 W", P_), ("5 m", S_)], SYM_ARBEIT, T_,
              ["Hier ist W eine Einheit. Welche Größe wird in Watt gemessen?"],
              ["geg.: $m = 45\\,kg$, $P = 400\\,W$, $s = 5\\,m$     ges.: $t$"]),
       ZAHL("Berechne die Arbeit.", V_Z1_W, "J",
            ["Zuerst $F_G = m \\cdot g$, dann $W = F_G \\cdot s$."],
            ["$F_G = 45\\,kg \\cdot 9{,}81\\,\\tfrac{N}{kg} = 441{,}45\\,N$",
             "$W = 441{,}45\\,N \\cdot 5\\,m = 2\\,207{,}25\\,J$"],
            [(225, MASSE), (2250, G10), (V_Z1_FG, "Das ist erst die Gewichtskraft.")]),
       FORMEL("Stelle die Formel für die Leistung nach der Zeit um.",
              [T_, W_, P_, "=", ":", "·"],
              [[T_, "=", W_, ":", P_]],
              ["Aus $P = W : t$ wird durch Umstellen $t = \\dots$"],
              ["$t = W : P$"]),
       ZAHL("Berechne die Zeit.", V_Z1_T, "s", ["$t = W : P$"],
            ["$t = \\dfrac{2\\,207{,}25\\,J}{400\\,W} = 5{,}52\\,s$"],
            [(r2(400 / V_Z1_W), "Du hast vertauscht: $t = W : P$, die Arbeit steht oben."),
             (r2(V_Z1_W * 400), "Du hast multipliziert. Stelle $P = W : t$ nach $t$ um."),
             (5.63, G10)])],
      fehler_ids=["F7", "F5", "F3", "F11"])

V_Z2_FG = r2(300 * G)
V_Z2_W = r2(V_Z2_FG * 12)
V_Z2_ETA = round(V_Z2_W / 50000, 3)
assert (V_Z2_FG, V_Z2_W, V_Z2_ETA) == (2943.0, 35316.0, 0.706)
level("Z2", "Z", "Mission", "Der Aufzug", 3,
      "Der Motor eines Lastenaufzugs nimmt 50 kJ elektrische Energie auf. Damit hebt der Aufzug "
      "eine Last mit der Masse 300 kg um 12 m nach oben. Berechne den Wirkungsgrad.",
      [WAHL("Gib an, welche Energie hier nutzbar ist.",
            ["die Hubarbeit an der Last", "die 50 kJ elektrische Energie",
             "die thermische Energie im Motor", "die Gewichtskraft der Last"], [0],
            ["Wozu ist ein Aufzug da?"],
            ["Nutzbar ist die Hubarbeit an der Last. Die 50 kJ sind die aufgewandte Energie."]),
       ZAHL("Berechne die nutzbare Energie.", V_Z2_W, "J",
            ["Hubarbeit: zuerst $F_G = m \\cdot g$, dann $W = F_G \\cdot s$."],
            ["$F_G = 300\\,kg \\cdot 9{,}81\\,\\tfrac{N}{kg} = 2\\,943\\,N$",
             "$E_{nutz} = W = 2\\,943\\,N \\cdot 12\\,m = 35\\,316\\,J$"],
            [(3600, MASSE), (36000, G10)]),
       ZAHL("Berechne den Wirkungsgrad als Dezimalzahl.", V_Z2_ETA, "",
            ["$\\eta = E_{nutz} : E_{auf}$, rechne 50 kJ in J um."],
            ["$\\eta = \\dfrac{35\\,316\\,J}{50\\,000\\,J} \\approx 0{,}71$"],
            [(r2(50000 / V_Z2_W), "Du hast vertauscht. Oben steht die nutzbare Energie."),
             (0.72, G10), (r2(V_Z2_W / 50), "Rechne 50 kJ zuerst in 50 000 J um.")])],
      fehler_ids=["F6", "F3", "F4"])

V_Z3 = 1500 * 240
assert V_Z3 == 360000
level("Z3", "Z", "Blitzrunde", "Die Pumpe", 2,
      "Eine Pumpe mit der Leistung 1,5 kW läuft 4 min lang.",
      [FORMEL("Stelle die Formel für die Leistung nach der Arbeit um.",
              [W_, P_, T_, "=", ":", "·"],
              [[W_, "=", P_, "·", T_], [W_, "=", T_, "·", P_]],
              ["Multipliziere beide Seiten von $P = W : t$ mit $t$."],
              ["$W = P \\cdot t$"]),
       ZAHL("Berechne die Arbeit der Pumpe.", V_Z3, "J",
            ["Rechne zuerst um: 1,5 kW = 1 500 W und 4 min = 240 s."],
            ["$W = 1\\,500\\,W \\cdot 240\\,s = 360\\,000\\,J$"],
            [(6, "Rechne beide Angaben zuerst um: 1,5 kW = 1 500 W und 4 min = 240 s."),
             (6000, MIN), (360, KILO)])],
      fehler_ids=["F5", "F4"])

# ============================================================================ Spielregeln
REGELN = {
    "sterne": "Je Level drei Sterne: alle Teile im ersten Versuch ohne Hilfe; zwei Sterne: "
              "höchstens zwei Fehlversuche oder Hilfen; ein Stern: geschafft.",
    "freischalten": "Die Lager werden nacheinander frei: Ein Lager öffnet sich, wenn alle Level "
                    "des vorigen Lagers geschafft sind. Die Zusatzroute öffnet sich nach dem "
                    "Gipfel. Lukas kann über ?lehrer=1 alles freischalten.",
    "rueckmeldung": "Trifft eine Eingabe einen Wert aus fehler[], erscheint dessen Hinweis. "
                    "Liegt sie um den Faktor 10, 60, 100, 1000 oder 3600 daneben, erscheint "
                    "„Prüfe die Einheiten.“ Sonst: „Noch nicht richtig.“ Beim zweiten Fehlversuch "
                    "die nächste Hilfe, nach dem dritten die Lösung.",
    "serie": "Fünf richtige Teile in Folge ohne Hilfe geben einen Bonusstern.",
}

VERBOTEN = (" – ", "–", ";", ", und ", "Hausaufgabe", "Takt", "Energieverlust")


def texte():
    for w in WELTEN:
        yield w["id"], " ".join([w["name"], w["thema"]] + w["merke"])
    for l in LEVEL:
        teile = []
        for t in l["teile"]:
            p = t["pruefung"]
            teile += [t["text"]] + t["hilfen"] + t["loesung"]
            teile += [str(o) for o in p.get("optionen", [])] + p.get("elemente", []) + p.get("zeilen", []) \
                if p["typ"] != "zuordnen" else [x for z in p["zeilen"] for x in z]
            teile += [f["hinweis"] for f in p.get("fehler", [])]
        yield l["id"], " ".join([l["titel"], l["kontext"]] + teile)


def pruefen():
    ids = [l["id"] for l in LEVEL]
    assert len(ids) == len(set(ids))
    for l in LEVEL:
        assert l["welt"] in {w["id"] for w in WELTEN}
        for t in l["teile"]:
            assert 1 <= len(t["hilfen"]) <= 2, (l["id"], t["id"])
            assert t["loesung"], l["id"]
            p = t["pruefung"]
            if p["typ"] == "auswahl":
                assert all(0 <= i < len(p["optionen"]) for i in p["richtig"])
                assert len(set(p["optionen"])) == len(p["optionen"])
            if p["typ"] == "fehlersuche":
                assert 0 <= p["falsch"] < len(p["zeilen"])
    for wid, text in texte():
        for v in VERBOTEN:
            assert v not in text, (wid, v, text[max(0, text.find(v) - 40):text.find(v) + 40])
    kern = sum(l["minuten"] for l in LEVEL if l["welt"] != "Z")
    zusatz = sum(l["minuten"] for l in LEVEL if l["welt"] == "Z")
    assert 28 <= kern <= 34, kern
    return kern, zusatz


EINHEITEN = ("kJ", "kW", "kg", "min", "N", "J", "W", "s", "m")


def einheiten_aufrecht(o):
    """Setzt Einheiten in Formeln aufrecht (\\mathrm), damit KaTeX sie nicht kursiv setzt wie
    Formelzeichen. Regel: In Formeln steht vor jeder Einheit ein \\, (nach der Zahl).
    Beispiel: $P = 500\\,W$ wird $P = 500\\,\\mathrm{W}$, \\tfrac{N}{kg} wird \\tfrac{\\mathrm{N}}{\\mathrm{kg}}."""
    import re
    e = "|".join(EINHEITEN)

    def formel(m):
        f = m.group(0)
        f = re.sub(r"\\tfrac\{(%s)\}\{(%s)\}" % (e, e), r"\\tfrac{\\mathrm{\1}}{\\mathrm{\2}}", f)
        return re.sub(r"\\,(%s)(?![A-Za-z{])" % e, r"\\,\\mathrm{\1}", f)

    if isinstance(o, str):
        return re.sub(r"\$[^$]*\$", formel, o)
    if isinstance(o, list):
        return [einheiten_aufrecht(x) for x in o]
    if isinstance(o, dict):
        return {k: einheiten_aufrecht(v) for k, v in o.items()}
    return o


if __name__ == "__main__":
    kern, zusatz = pruefen()
    teile = sum(len(l["teile"]) for l in LEVEL)
    typen = {}
    for l in LEVEL:
        for t in l["teile"]:
            typen[t["pruefung"]["typ"]] = typen.get(t["pruefung"]["typ"], 0) + 1
    print("Welten:", len(WELTEN), "Level:", len(LEVEL), "Teile:", teile)
    print("Minuten: Kern %.1f, Zusatzroute %.1f" % (kern, zusatz))
    print("Typen:", typen)
    daten = {"meta": {"titel": "Gipfelstürmer", "untertitel": "Arbeit, Energie und Leistung",
                      "klasse": "Physik Klasse 7", "stand": "2026-12-07", "ortsfaktor": G,
                      "toleranz_rel": TOL, "regeln": REGELN,
                      "hinweis_rechnen": "Rechne mit g = 9,81 N/kg und runde auf zwei Nachkommastellen. "
                                         "Rechnungen im Hefter, das Ergebnis in die App."},
             "welten": WELTEN, "level": LEVEL, "fehlerkatalog": FEHLERKATALOG}
    daten = einheiten_aufrecht(daten)
    ziel = sys.argv[1] if len(sys.argv) > 1 else "spiel.json"
    with open(ziel, "w", encoding="utf8") as f:
        json.dump(daten, f, ensure_ascii=False, indent=1)
    print(ziel, "geschrieben")
