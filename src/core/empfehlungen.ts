// Leitet aus Messwerten konkrete Änderungen ab (Richtung + Betrag) und
// priorisiert sie: Cleats → Sattelhöhe → Versatz → Neigung → Reach/Überhöhung → Cockpit.
import type { Einstellungen, Messwert, MetrikId, Segmente } from './types';
import { abweichung, ampel, zielwert } from './bewertung';
import { GRAD, RAD, sehne } from './geometrie';
import { PRIORITAET, RECHNER, type Kategorie, type TypKonfiguration } from '../config/zielbereiche';

export interface Empfehlung {
  id: string;
  kategorie: Kategorie;
  /** Kurz und konkret, z. B. „Sattel ca. 5 mm höher" */
  titel: string;
  begruendung: string;
  hinweise?: string[];
  betragMm?: number;
  metriken: MetrikId[];
  schwere: 'rot' | 'gelb';
}

export interface EmpfehlungsEingabe {
  werte: Messwert[];
  ziele: TypKonfiguration;
  segmente?: Segmente;
  einstellungen?: Einstellungen;
  /** Winkel Schulter→Handgelenk unter der Horizontalen (für Reach-Umrechnung) */
  armWinkelGrad?: number;
  /** Sitzrohrwinkel für Versatz/Höhe-Kopplung */
  sitzwinkelGrad?: number;
}

/** Rundet mm sinnvoll: unter 4 mm auf 1 mm, sonst auf 5 mm. */
export function rundeMm(x: number): number {
  const a = Math.abs(x);
  const r = a < 4 ? Math.round(a) : Math.round(a / 5) * 5;
  return Math.sign(x) * r;
}

const fmtMm = (x: number) => `${Math.abs(rundeMm(x))} mm`;
const fmtGrad = (x: number) => `${Math.round(x)}°`;

/**
 * Sattelhöhenänderung (mm), die den Kniewinkel am UT von `ist` auf `soll` bringt.
 * Modell: Hüfte (Sattel) und Pedal fix, Abstand Hüfte–Knöchel nach Kosinussatz
 * aus den gemessenen Segmentlängen. Positiv = höher.
 */
export function sattelhoeheAusKniewinkel(istGrad: number, sollGrad: number, oberschenkelMm: number, unterschenkelMm: number): number {
  return sehne(oberschenkelMm, unterschenkelMm, sollGrad) - sehne(oberschenkelMm, unterschenkelMm, istGrad);
}

/**
 * Höhenänderung der Schulter (≈ nötige Lenkerhöhenänderung, mm), wenn der
 * Rückenwinkel von `ist` auf `soll` geht. Hüfte als Drehpunkt.
 */
export function lenkerhoeheAusRueckenwinkel(istGrad: number, sollGrad: number, rumpfMm: number): number {
  return rumpfMm * (Math.sin(sollGrad * RAD) - Math.sin(istGrad * RAD));
}

/**
 * Horizontale Verschiebung der Hand (≈ Reach-Änderung, mm), wenn der
 * Schulterwinkel um Δθ geändert wird. Arm dreht um die Schulter.
 */
export function reachAusSchulterwinkel(deltaGrad: number, armMm: number, armWinkelGrad = 60): number {
  return armMm * deltaGrad * RAD * Math.sin(armWinkelGrad * RAD);
}

export function empfehlungenBerechnen(e: EmpfehlungsEingabe): Empfehlung[] {
  const w = new Map(e.werte.map((x) => [x.metrik, x]));
  const B = e.ziele.bereiche;
  const seg = e.segmente ?? {};
  const out: Empfehlung[] = [];
  const status = (m: MetrikId) => {
    const x = w.get(m);
    return x ? ampel(x.wert, B[m]) : 'grau';
  };
  const schaetzHinweis = seg.geschaetzt
    ? 'Segmentlängen aus der Körpergröße geschätzt – für genauere mm-Werte kalibrieren.'
    : undefined;
  const hw = (...h: (string | undefined)[]) => h.filter((x): x is string => !!x);

  // ---------------- Sattelhöhe (Knie UT) ----------------
  const kUT = w.get('knieUT');
  const kOT = w.get('knieOT');
  const stUT = status('knieUT');
  const T = seg.oberschenkelMm;
  const S = seg.unterschenkelMm;
  let sattelGeaendert = false;
  if (kUT && (stUT === 'rot' || stUT === 'gelb') && T && S) {
    const soll = zielwert(kUT.wert, B.knieUT);
    const d = sattelhoeheAusKniewinkel(kUT.wert, soll, T, S);
    if (Math.abs(rundeMm(d)) >= 2) {
      sattelGeaendert = true;
      const hoeher = d > 0;
      out.push({
        id: 'sattelhoehe',
        kategorie: 'sattelhoehe',
        titel: `Sattel ca. ${fmtMm(d)} ${hoeher ? 'höher' : 'tiefer'}`,
        begruendung: `Kniewinkel unten ${fmtGrad(kUT.wert)} (${hoeher ? 'zu stark gebeugt' : 'zu stark gestreckt'}), Ziel ca. ${fmtGrad(soll)}. Umgerechnet über Oberschenkel ${Math.round(T)} mm und Unterschenkel ${Math.round(S)} mm.`,
        hinweise: hw(
          Math.abs(d) > 10 ? 'Größere Änderung in Schritten von max. 5 mm vornehmen und jeweils einige Ausfahrten testen.' : undefined,
          'Vorher Sattelhöhe markieren (Isolierband an der Stütze), damit du zurück kannst.',
          schaetzHinweis
        ),
        betragMm: rundeMm(d),
        metriken: ['knieUT'],
        schwere: stUT
      });
    }
  }

  // ---------------- Knie OT: Flexion zu stark ----------------
  const stOT = status('knieOT');
  if (kOT && (stOT === 'rot' || stOT === 'gelb') && T && S) {
    const utHatSpielraum = !kUT || kUT.wert <= (B.knieUT.max ?? 180);
    // Wenn der Sattel ohnehin höher soll, löst das meist auch das OT-Problem.
    const sattelHoeher = out.find((x) => x.id === 'sattelhoehe' && (x.betragMm ?? 0) > 0);
    if (!sattelHoeher && utHatSpielraum) {
      const soll = zielwert(kOT.wert, B.knieOT);
      // Kürzere Kurbel um c: Pedal am OT tiefer um c, bei gleichzeitig um c höherem Sattel → +2c Abstand am OT.
      const dOT = sehne(T, S, soll) - sehne(T, S, kOT.wert);
      const c = Math.max(2.5, Math.round(dOT / 2 / 2.5) * 2.5);
      const kurbel = e.einstellungen?.kurbellaengeMm;
      out.push({
        id: 'kurbel',
        kategorie: 'sattelhoehe',
        titel: `Kurbel ca. ${c.toString().replace('.', ',')} mm kürzer${kurbel ? ` (${kurbel} → ${kurbel - c} mm)` : ''}, Sattel um denselben Betrag höher`,
        begruendung: `Kniewinkel oben ${fmtGrad(kOT.wert)} – das Knie wird am oberen Totpunkt stark gebeugt. Eine kürzere Kurbel öffnet Knie- und Hüftwinkel oben, ohne die Streckung unten zu verändern.`,
        hinweise: hw('Alternativ zuerst prüfen, ob der Sattel nicht zu tief steht.', schaetzHinweis),
        betragMm: -c,
        metriken: ['knieOT'],
        schwere: stOT
      });
    }
  }

  // ---------------- Cleats / Fußhaltung ----------------
  const fuss = w.get('fussUT');
  const stF = status('fussUT');
  if (fuss && stF !== 'gruen' && stF !== 'grau') {
    const zuSteil = abweichung(fuss.wert, B.fussUT) > 0;
    // Bei gleichzeitig falscher Sattelhöhe zuerst diese behandeln
    if (!sattelGeaendert) {
      out.push({
        id: 'cleats',
        kategorie: 'cleats',
        titel: zuSteil ? 'Cleat-Position prüfen (evtl. 2–3 mm weiter nach hinten)' : 'Cleat-Position prüfen (evtl. 2–3 mm weiter nach vorn)',
        begruendung: zuSteil
          ? `Fußspitze am UT stark nach unten (${fmtGrad(fuss.wert)}). Das deutet auf ein „Greifen" nach dem Pedal hin – Fußballen sollte über der Pedalachse stehen.`
          : `Ferse am UT tiefer als die Fußspitze (${fmtGrad(fuss.wert)}). Oft steht der Fuß zu weit hinten auf dem Pedal oder der Sattel ist zu tief.`,
        hinweise: ['Großzehengrundgelenk (Fußballen) über oder knapp vor der Pedalachse ist der übliche Startpunkt.', 'Cleat-Drehung nach der natürlichen Fußstellung ausrichten (Fersen nicht nach innen/außen zwingen).'],
        metriken: ['fussUT'],
        schwere: stF
      });
    }
  }

  // ---------------- Versatz (Knielot) ----------------
  const lot = w.get('knielot');
  const stL = status('knielot');
  if (lot && (stL === 'rot' || stL === 'gelb')) {
    const soll = zielwert(lot.wert, B.knielot);
    const d = -(lot.wert - soll); // Sattel verschieben: positiv = nach vorn
    if (Math.abs(rundeMm(d)) >= 2) {
      const sitz = (e.sitzwinkelGrad ?? 73) * RAD;
      const hoehe = Math.abs(d) * Math.cos(sitz);
      out.push({
        id: 'versatz',
        kategorie: 'versatz',
        titel: `Sattel ca. ${fmtMm(d)} nach ${d > 0 ? 'vorn' : 'hinten'}`,
        begruendung: `Knie bei waagerechter Kurbel ${Math.round(Math.abs(lot.wert))} mm ${lot.wert > 0 ? 'vor' : 'hinter'} der Pedalachse.`,
        hinweise: [
          `Durch das Verschieben ändert sich die effektive Sattelhöhe um ca. ${Math.round(hoehe)} mm – ${d < 0 ? 'nach hinten: Sattel entsprechend etwas absenken' : 'nach vorn: Sattel entsprechend etwas anheben'}.`,
          'Das Knielot ist ein Startpunkt, kein Dogma – Komfort und Kraftübertragung entscheiden.'
        ],
        betragMm: rundeMm(d),
        metriken: ['knielot'],
        schwere: stL
      });
    }
  }

  // ---------------- Sattelneigung (aus Einstellungen) ----------------
  const neig = e.einstellungen?.sattelneigungGrad;
  if (neig !== undefined) {
    const st = ampel(neig, e.ziele.sattelneigung);
    if (st === 'rot' || st === 'gelb') {
      const soll = zielwert(neig, e.ziele.sattelneigung);
      out.push({
        id: 'neigung',
        kategorie: 'neigung',
        titel: `Sattelneigung von ${neig.toString().replace('.', ',')}° auf ca. ${soll.toFixed(1).replace('.', ',')}°`,
        begruendung: neig < soll ? 'Nase zeigt stark nach unten – du rutschst nach vorn und stützt dich mit den Händen ab.' : 'Nase zeigt nach oben – erhöhter Druck im Dammbereich.',
        hinweise: ['Mit Wasserwaage/Handy-App auf dem Sattel messen, Rad dabei waagerecht ausrichten.'],
        metriken: [],
        schwere: st
      });
    }
  }

  // ---------------- Lenkerhöhe aus Rücken- und Hüftwinkel ----------------
  const ru = w.get('ruecken');
  const hu = w.get('hueftOT');
  const stR = status('ruecken');
  const stH = status('hueftOT');
  let deltaRuecken = 0;
  const gruende: string[] = [];
  if (hu && (stH === 'rot' || stH === 'gelb')) {
    deltaRuecken = Math.max(deltaRuecken, zielwert(hu.wert, B.hueftOT) - hu.wert);
    gruende.push(`Hüftwinkel oben ${fmtGrad(hu.wert)} ist sehr geschlossen`);
  }
  if (ru && (stR === 'rot' || stR === 'gelb')) {
    const d = zielwert(ru.wert, B.ruecken) - ru.wert;
    if (d > 0) deltaRuecken = Math.max(deltaRuecken, d);
    else if (deltaRuecken === 0) deltaRuecken = d;
    gruende.push(`Rückenwinkel ${fmtGrad(ru.wert)} (${d > 0 ? 'zu flach' : 'zu aufrecht'})`);
  }
  if (deltaRuecken !== 0 && ru) {
    const rumpf = seg.rumpfMm ?? RECHNER.anthropometrie.rumpf * 1750;
    const dh = lenkerhoeheAusRueckenwinkel(ru.wert, ru.wert + deltaRuecken, rumpf);
    if (Math.abs(rundeMm(dh)) >= 3) {
      const hoeher = dh > 0;
      const spacer = e.einstellungen?.spacerMm;
      const hinweise = [
        hoeher
          ? `Umsetzung: ${spacer !== undefined ? `Spacer unter den Vorbau (aktuell ${spacer} mm) ` : 'Spacer unter den Vorbau '}oder Vorbau mit mehr Steigung bzw. umdrehen.`
          : `Umsetzung: Spacer über den Vorbau umsetzen oder flacheren Vorbau verwenden. Gabelschaft erst kürzen, wenn die Position sicher passt.`,
        'Ein Vorbauwechsel ändert auch den Reach – ggf. Reach danach erneut prüfen.'
      ];
      if (hoeher && hu && (stH === 'rot' || stH === 'gelb')) hinweise.push('Alternative bei geschlossenem Hüftwinkel: kürzere Kurbel.');
      if (seg.geschaetzt) hinweise.push(schaetzHinweis!);
      out.push({
        id: 'lenkerhoehe',
        kategorie: 'reach_ueberhoehung',
        titel: `Lenker ca. ${fmtMm(dh)} ${hoeher ? 'höher' : 'tiefer'} (${fmtMm(dh)} Spacer ${hoeher ? 'mehr' : 'weniger'})`,
        begruendung: `${gruende.join('; ')}. Zielt auf ca. ${deltaRuecken > 0 ? '+' : ''}${Math.round(deltaRuecken)}° Rückenwinkel, umgerechnet über die Rumpflänge ${Math.round(rumpf)} mm.`,
        hinweise,
        betragMm: rundeMm(dh),
        metriken: ['ruecken', 'hueftOT'],
        schwere: stR === 'rot' || stH === 'rot' ? 'rot' : 'gelb'
      });
    }
  }

  // ---------------- Reach aus Schulterwinkel ----------------
  const sch = w.get('schulter');
  const el = w.get('ellbogen');
  const stS = status('schulter');
  const stE = status('ellbogen');
  const U = seg.oberarmMm ?? RECHNER.anthropometrie.oberarm * 1750;
  const F = seg.unterarmMm ?? RECHNER.anthropometrie.unterarm * 1750;
  let reachEmpfohlen = false;
  if (sch && (stS === 'rot' || stS === 'gelb')) {
    const soll = zielwert(sch.wert, B.schulter);
    const arm = sehne(U, F, el?.wert ?? 158);
    const d = reachAusSchulterwinkel(soll - sch.wert, arm, e.armWinkelGrad);
    if (Math.abs(rundeMm(d)) >= 3) {
      reachEmpfohlen = true;
      const vorbau = e.einstellungen?.vorbaulaengeMm;
      out.push({
        id: 'reach',
        kategorie: 'reach_ueberhoehung',
        titel: `Reach ca. ${fmtMm(d)} ${d > 0 ? 'länger' : 'kürzer'}${vorbau ? ` (Vorbau ${vorbau} → ${vorbau + rundeMm(d)} mm)` : ''}`,
        begruendung: `Schulterwinkel ${fmtGrad(sch.wert)} – ${d > 0 ? 'Position wirkt gedrungen' : 'Arme zu weit gestreckt, Oberkörper überstreckt'}. Ziel ca. ${fmtGrad(soll)}.`,
        hinweise: hw(
          'Vorbaulänge in 10-mm-Schritten ändern; Sattel nicht zum Reach-Ausgleich verschieben (Versatz ist für die Beine da).',
          seg.geschaetzt ? schaetzHinweis : undefined
        ),
        betragMm: rundeMm(d),
        metriken: ['schulter'],
        schwere: stS
      });
    }
  }

  // ---------------- Cockpit (Ellbogen) ----------------
  if (el && (stE === 'rot' || stE === 'gelb')) {
    const soll = zielwert(el.wert, B.ellbogen);
    const d = sehne(U, F, soll) - sehne(U, F, el.wert);
    const zuGestreckt = el.wert > (B.ellbogen.max ?? 180);
    out.push({
      id: 'cockpit',
      kategorie: 'cockpit',
      titel: zuGestreckt
        ? reachEmpfohlen
          ? 'Ellbogen locker beugen – nach Reach-Änderung erneut prüfen'
          : `Griffe ca. ${fmtMm(d)} näher (Vorbau kürzer oder Hebel/Griffe nach hinten)`
        : reachEmpfohlen
          ? 'Ellbogen stark gebeugt – nach Reach-Änderung erneut prüfen'
          : `Griffe ca. ${fmtMm(d)} weiter weg (Vorbau länger oder Hebel weiter vorn)`,
      begruendung: `Ellbogenwinkel ${fmtGrad(el.wert)} – ${zuGestreckt ? 'durchgestreckte Arme leiten Stöße direkt in Schultern und Nacken' : 'stark gebeugte Arme ermüden Trizeps und Schultern'}.`,
      hinweise: ['Rennrad: Hebel (Hoods) leicht nach oben drehen verkürzt den effektiven Reach ohne neuen Vorbau.'],
      betragMm: reachEmpfohlen ? undefined : rundeMm(d),
      metriken: ['ellbogen'],
      schwere: stE
    });
  }

  return out;
}

export interface Priorisiert {
  /** Maximal zwei Änderungen, die jetzt umgesetzt werden sollen */
  jetzt: Empfehlung[];
  /** Weitere Punkte für spätere Durchgänge */
  danach: Empfehlung[];
}

/** Sortiert nach Fitting-Reihenfolge; rote vor gelben; höchstens 2 gleichzeitig. */
export function priorisieren(liste: Empfehlung[]): Priorisiert {
  const ordnung = (k: Kategorie) => PRIORITAET.indexOf(k);
  const sortiert = [...liste].sort((a, b) => {
    if (a.schwere !== b.schwere) return a.schwere === 'rot' ? -1 : 1;
    return ordnung(a.kategorie) - ordnung(b.kategorie);
  });
  const jetzt: Empfehlung[] = [];
  for (const e of sortiert) {
    if (jetzt.length >= 2) break;
    if (jetzt.some((j) => j.kategorie === e.kategorie)) continue;
    // Große Sattelhöhenänderung: erst allein testen
    if (jetzt[0]?.kategorie === 'sattelhoehe' && Math.abs(jetzt[0].betragMm ?? 0) >= 10) break;
    jetzt.push(e);
  }
  const danach = sortiert.filter((e) => !jetzt.includes(e));
  return { jetzt, danach };
}

/** Hilfsfunktion zur Anzeige: Gradzahl einer Sehnen-Umkehr, für Tests/Simulation. */
export function winkelAusSehne(a: number, b: number, c: number): number {
  const cos = (a * a + b * b - c * c) / (2 * a * b);
  return Math.acos(Math.min(1, Math.max(-1, cos))) * GRAD;
}
