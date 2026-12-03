// Modus A: Startwerte aus Körpermaßen und Ist/Soll-Vergleich.
import type { Beweglichkeit, Einstellungen, Koerpermasse } from './types';
import { RECHNER, type TypKonfiguration } from '../config/zielbereiche';
import { rundeMm, type Empfehlung } from './empfehlungen';

export interface Formelergebnis {
  name: string;
  formel: string;
  /** Tretlagermitte – Satteloberkante in mm, inkl. Korrekturen */
  sattelhoeheMm: number;
  /** ohne Korrekturen */
  rohMm: number;
}

export interface Korrekturen {
  kurbelMm: number;
  stackMm: number;
  typMm: number;
}

/** Beweglichkeit aus dem Finger-Boden-Test (cm; ≤ 0 = Boden erreicht). */
export function beweglichkeitAusFingerBoden(cm?: number): Beweglichkeit | undefined {
  if (cm === undefined || !Number.isFinite(cm)) return undefined;
  if (cm <= 0) return 'gut';
  if (cm <= 15) return 'mittel';
  return 'gering';
}

export function empfohleneKurbel(schrittlaengeCm: number): number {
  for (const [bis, mm] of RECHNER.kurbelTabelle) if (schrittlaengeCm <= bis) return mm;
  return 175;
}

export function korrekturen(kurbelMm: number, stackMm: number | undefined, ziele: TypKonfiguration): Korrekturen {
  return {
    // kürzere Kurbel → Pedal am UT höher → Sattel höher (gleiche Beinstreckung)
    kurbelMm: RECHNER.referenzKurbelMm - kurbelMm,
    // dickerer Pedal-/Sohlenaufbau → Fuß höher → Sattel höher
    stackMm: stackMm !== undefined ? stackMm - RECHNER.referenzStackMm : 0,
    typMm: ziele.sattelhoeheKorrekturMm
  };
}

/** Sattelhöhen nach mehreren Formeln. */
export function sattelhoehen(schrittlaengeCm: number, kurbelMm: number, stackMm: number | undefined, ziele: TypKonfiguration): { formeln: Formelergebnis[]; korrektur: Korrekturen } {
  const sl = schrittlaengeCm * 10;
  const k = korrekturen(kurbelMm, stackMm, ziele);
  const summe = k.kurbelMm + k.stackMm + k.typMm;
  const lemond = RECHNER.lemondFaktor * sl;
  // Hamley: 109 % = Satteloberkante bis Pedalachse (Kurbel unten) → minus Kurbellänge = bis Tretlager
  const hamleyPedal = RECHNER.hamleyFaktor * sl;
  const hamley = hamleyPedal - kurbelMm;
  const faust = RECHNER.faustregelFaktor * sl;
  return {
    korrektur: k,
    formeln: [
      { name: 'LeMond', formel: `0,883 × ${schrittlaengeCm} cm`, rohMm: lemond, sattelhoeheMm: lemond + summe },
      {
        name: 'Hamley (109 %)',
        formel: `1,09 × ${schrittlaengeCm} cm = ${Math.round(hamleyPedal)} mm bis Pedalachse − ${kurbelMm} mm Kurbel`,
        rohMm: hamley,
        // Kurbellänge ist hier bereits direkt enthalten, nur Stack und Typ korrigieren
        sattelhoeheMm: hamley + k.stackMm + k.typMm
      },
      { name: 'Faustregel', formel: `0,885 × ${schrittlaengeCm} cm`, rohMm: faust, sattelhoeheMm: faust + summe }
    ]
  };
}

export function rahmengroesse(schrittlaengeCm: number, ziele: TypKonfiguration): { wert: number; einheit: 'cm' | 'zoll'; text: string } {
  const w = schrittlaengeCm * ziele.rahmen.faktor;
  if (ziele.rahmen.einheit === 'zoll') {
    const r = Math.round(w * 2) / 2;
    const groesse = r < 15.5 ? 'XS' : r < 17 ? 'S' : r < 18.5 ? 'M' : r < 20 ? 'L' : 'XL';
    return { wert: r, einheit: 'zoll', text: `ca. ${String(r).replace('.', ',')}" (≈ ${groesse})` };
  }
  const r = Math.round(w);
  const groesse = r < 50 ? 'XS' : r < 53 ? 'S' : r < 56 ? 'M' : r < 59 ? 'L' : 'XL';
  return { wert: r, einheit: 'cm', text: `ca. ${r} cm Sitzrohr (≈ ${groesse})` };
}

export function lenkerbreite(k: Koerpermasse, ziele: TypKonfiguration): [number, number] | undefined {
  const lb = ziele.lenkerbreite;
  if (lb.art === 'mtb') {
    const g = k.groesseCm ?? 175;
    const c = RECHNER.mtbLenker;
    const w = Math.min(c.maxMm, Math.max(c.minMm, c.basisMm + (g - 175) * c.proCmMm));
    return [Math.round((w - 20) / 10) * 10, Math.round((w + 20) / 10) * 10];
  }
  if (!k.schulterbreiteCm) return undefined;
  const s = k.schulterbreiteCm * 10;
  return [Math.round((s + lb.zuschlagMm[0]) / 10) * 10, Math.round((s + lb.zuschlagMm[1]) / 10) * 10];
}

export function reachSattelLenker(k: Koerpermasse, ziele: TypKonfiguration): number | undefined {
  if (!k.groesseCm || !k.schrittlaengeCm || !k.armlaengeCm) return undefined;
  const rumpf = (k.groesseCm - k.schrittlaengeCm) * 10 * RECHNER.reach.rumpfAnteil;
  const arm = k.armlaengeCm * 10;
  const bew = RECHNER.reach.beweglichkeit[k.beweglichkeit ?? 'mittel'];
  return Math.round((((rumpf + arm) / 2 + RECHNER.reach.zuschlagMm) * ziele.reachFaktor + bew) / 5) * 5;
}

export interface Sollwerte {
  sattelhoeheMm?: number;
  sattelhoeheSpanne?: [number, number];
  formeln?: Formelergebnis[];
  korrektur?: Korrekturen;
  kurbellaengeMm?: number;
  ueberhoehungMm?: [number, number];
  reachSattelLenkerMm?: number;
  lenkerbreiteMm?: [number, number];
  rahmen?: ReturnType<typeof rahmengroesse>;
  sattelneigung: [number, number];
  hinweise: string[];
}

export function sollwerte(k: Koerpermasse, e: Einstellungen, ziele: TypKonfiguration): Sollwerte {
  const hinweise: string[] = [];
  const bew = k.beweglichkeit ?? beweglichkeitAusFingerBoden(k.fingerBodenCm) ?? 'mittel';
  const kurbelEmpf = k.schrittlaengeCm ? empfohleneKurbel(k.schrittlaengeCm) : undefined;
  const kurbel = e.kurbellaengeMm ?? kurbelEmpf ?? 170;
  const s: Sollwerte = {
    kurbellaengeMm: kurbelEmpf,
    ueberhoehungMm: ziele.ueberhoehung[bew],
    reachSattelLenkerMm: reachSattelLenker({ ...k, beweglichkeit: bew }, ziele),
    lenkerbreiteMm: lenkerbreite(k, ziele),
    sattelneigung: [ziele.sattelneigung.min ?? -2, ziele.sattelneigung.max ?? 1],
    hinweise
  };
  if (k.schrittlaengeCm) {
    const r = sattelhoehen(k.schrittlaengeCm, kurbel, e.stackPedalSchuhMm, ziele);
    const hs = r.formeln.map((f) => f.sattelhoeheMm);
    s.formeln = r.formeln;
    s.korrektur = r.korrektur;
    s.sattelhoeheMm = Math.round(hs.reduce((a, b) => a + b, 0) / hs.length);
    s.sattelhoeheSpanne = [Math.round(Math.min(...hs)), Math.round(Math.max(...hs))];
    s.rahmen = rahmengroesse(k.schrittlaengeCm, ziele);
  }
  if (k.schuhgroesseEU && k.schuhgroesseEU >= 46) hinweise.push('Große Füße: Cleats eher etwas weiter hinten (Richtung Mittelfuß) montieren, das entlastet Wade und Achillessehne.');
  if (k.schuhgroesseEU && k.schuhgroesseEU <= 38) hinweise.push('Kleine Füße: Kurbellänge eher kürzer wählen; Cleats meist im vorderen Bereich der Langlöcher.');
  if (bew === 'gering') hinweise.push('Geringe Beweglichkeit: lieber etwas weniger Überhöhung und kürzerer Reach – Dehnung der hinteren Oberschenkel lohnt sich.');
  hinweise.push('Die Formeln liefern Startwerte. Die Feinabstimmung erfolgt über den Kniewinkel (Foto/Video) und dein Gefühl.');
  return s;
}

/** Vergleicht Ist-Einstellungen mit Sollwerten und erzeugt priorisierbare Empfehlungen. */
export function istSollVergleich(ist: Einstellungen, soll: Sollwerte): Empfehlung[] {
  const out: Empfehlung[] = [];
  if (ist.sattelhoeheMm !== undefined && soll.sattelhoeheSpanne) {
    const [lo, hi] = soll.sattelhoeheSpanne;
    const tol = 5;
    let d = 0;
    if (ist.sattelhoeheMm < lo - tol) d = lo - ist.sattelhoeheMm;
    else if (ist.sattelhoeheMm > hi + tol) d = hi - ist.sattelhoeheMm;
    if (d !== 0) {
      out.push({
        id: 'a-sattelhoehe',
        kategorie: 'sattelhoehe',
        titel: `Sattel ca. ${Math.abs(rundeMm(d))} mm ${d > 0 ? 'höher' : 'tiefer'}`,
        begruendung: `Ist ${ist.sattelhoeheMm} mm, Formeln ergeben ${lo}–${hi} mm.`,
        hinweise: ['Formeln sind Näherungen – vor großen Änderungen per Foto/Video den Kniewinkel prüfen.', ...(Math.abs(d) > 10 ? ['In Schritten von max. 5 mm ändern.'] : [])],
        betragMm: rundeMm(d),
        metriken: [],
        schwere: Math.abs(d) > 15 ? 'rot' : 'gelb'
      });
    }
  }
  if (ist.sattelneigungGrad !== undefined) {
    const [lo, hi] = soll.sattelneigung;
    if (ist.sattelneigungGrad < lo - 0.5 || ist.sattelneigungGrad > hi + 0.5) {
      const ziel = ist.sattelneigungGrad < lo ? lo : hi;
      out.push({
        id: 'a-neigung',
        kategorie: 'neigung',
        titel: `Sattelneigung auf ca. ${String(ziel).replace('.', ',')}°`,
        begruendung: `Ist ${String(ist.sattelneigungGrad).replace('.', ',')}°, empfohlen ${lo}° bis ${hi}°.`,
        metriken: [],
        schwere: Math.abs(ist.sattelneigungGrad - ziel) > 2 ? 'rot' : 'gelb'
      });
    }
  }
  if (ist.ueberhoehungMm !== undefined && soll.ueberhoehungMm) {
    const [lo, hi] = soll.ueberhoehungMm;
    let d = 0;
    if (ist.ueberhoehungMm < lo - 10) d = lo - ist.ueberhoehungMm;
    else if (ist.ueberhoehungMm > hi + 10) d = hi - ist.ueberhoehungMm;
    if (d !== 0) {
      // mehr Überhöhung = Lenker tiefer
      out.push({
        id: 'a-ueberhoehung',
        kategorie: 'reach_ueberhoehung',
        titel: `Lenker ca. ${Math.abs(rundeMm(d))} mm ${d > 0 ? 'tiefer' : 'höher'} (${Math.abs(rundeMm(d))} mm Spacer ${d > 0 ? 'weniger' : 'mehr'})`,
        begruendung: `Überhöhung ist ${ist.ueberhoehungMm} mm, für deine Beweglichkeit passen ${lo}–${hi} mm.`,
        betragMm: -rundeMm(d),
        metriken: [],
        schwere: Math.abs(d) > 30 ? 'rot' : 'gelb'
      });
    }
  }
  if (ist.reachSattelLenkerMm !== undefined && soll.reachSattelLenkerMm) {
    const d = soll.reachSattelLenkerMm - ist.reachSattelLenkerMm;
    if (Math.abs(d) > 20) {
      out.push({
        id: 'a-reach',
        kategorie: 'reach_ueberhoehung',
        titel: `Reach ca. ${Math.abs(rundeMm(d))} mm ${d > 0 ? 'länger' : 'kürzer'}`,
        begruendung: `Sattelspitze–Lenker ist ${ist.reachSattelLenkerMm} mm, Schätzung aus Rumpf- und Armlänge ≈ ${soll.reachSattelLenkerMm} mm (grobe Faustregel!).`,
        hinweise: ['Diese Schätzung ist ungenau – Foto der Griffposition (Schulter- und Ellbogenwinkel) ist aussagekräftiger.'],
        betragMm: rundeMm(d),
        metriken: [],
        schwere: Math.abs(d) > 40 ? 'rot' : 'gelb'
      });
    }
  }
  if (ist.lenkerbreiteMm !== undefined && soll.lenkerbreiteMm) {
    const [lo, hi] = soll.lenkerbreiteMm;
    if (ist.lenkerbreiteMm < lo - 20 || ist.lenkerbreiteMm > hi + 20) {
      out.push({
        id: 'a-lenkerbreite',
        kategorie: 'cockpit',
        titel: `Lenkerbreite ${lo}–${hi} mm erwägen (ist ${ist.lenkerbreiteMm} mm)`,
        begruendung: 'Lenkerbreite passend zur Schulterbreite entlastet Schultern und Nacken.',
        metriken: [],
        schwere: 'gelb'
      });
    }
  }
  if (ist.kurbellaengeMm !== undefined && soll.kurbellaengeMm && ist.kurbellaengeMm - soll.kurbellaengeMm >= 5) {
    out.push({
      id: 'a-kurbel',
      kategorie: 'sattelhoehe',
      titel: `Kürzere Kurbel erwägen (${soll.kurbellaengeMm} statt ${ist.kurbellaengeMm} mm)`,
      begruendung: 'Für deine Schrittlänge ist die Kurbel eher lang – das schließt Knie- und Hüftwinkel am oberen Totpunkt.',
      metriken: [],
      schwere: 'gelb'
    });
  }
  return out;
}
