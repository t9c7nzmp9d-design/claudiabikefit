/**
 * ============================================================================
 *  ZENTRALE KONFIGURATION DER ZIELBEREICHE
 * ============================================================================
 *
 *  Hier stehen alle Soll-Bereiche und Faustregeln pro Radtyp. Die Werte sind
 *  Startwerte aus gängiger Bike-Fitting-Praxis und KEINE medizinischen Vorgaben.
 *  Passe sie an deine Erfahrung an – alle Berechnungen und Ampeln der App
 *  lesen ausschließlich aus dieser Datei.
 *
 *  Konventionen:
 *  - Winkel in Grad, Längen in mm (sofern nicht anders angegeben).
 *  - Kniewinkel = Innenwinkel Hüfte–Knie–Knöchel (180° = gestrecktes Bein).
 *  - Hüftwinkel = Innenwinkel Schulter–Hüfte–Knie.
 *  - Rückenwinkel = Winkel der Linie Hüfte→Schulter zur Horizontalen.
 *  - Schulterwinkel = Innenwinkel Hüfte–Schulter–Ellbogen.
 *  - Ellbogenwinkel = Innenwinkel Schulter–Ellbogen–Handgelenk.
 *  - Knielot = horizontaler Abstand Kniegelenk zu Pedalachse bei Kurbel auf
 *    3 Uhr; positiv = Knie VOR der Pedalachse.
 *  - Fußwinkel UT = Neigung Ferse→Fußspitze zur Horizontalen am unteren
 *    Totpunkt; positiv = Fußspitze tiefer als Ferse.
 *
 *  Ampel: grün = im Bereich, gelb = außerhalb, aber innerhalb der Toleranz,
 *  rot = deutlich außerhalb.
 */

import type { Beweglichkeit, EBikeUnterart, MetrikId, RadTyp } from '../core/types';

export interface Bereich {
  /** Untere Grenze (weglassen = nach unten offen) */
  min?: number;
  /** Obere Grenze (weglassen = nach oben offen) */
  max?: number;
  /** Bereich außerhalb von min/max, der noch als „gelb" gilt */
  toleranz: number;
}

export type MetrikBereiche = Record<MetrikId, Bereich>;

export interface TypKonfiguration {
  label: string;
  bereiche: MetrikBereiche;
  /** Empfohlene Sattelneigung (Grad, negativ = Nase runter) */
  sattelneigung: Bereich;
  /** Überhöhung Sattel–Lenker in mm, abhängig von der Beweglichkeit */
  ueberhoehung: Record<Beweglichkeit, [number, number]>;
  /** Rahmengröße = Schrittlänge (cm) × faktor, Angabe in cm oder Zoll */
  rahmen: { faktor: number; einheit: 'cm' | 'zoll' };
  /** Lenkerbreite: Schulterbreite + zuschlag (mm). Bei MTB absolut nach Körpergröße. */
  lenkerbreite: { art: 'schulter'; zuschlagMm: [number, number] } | { art: 'mtb' };
  /** Korrektur auf die Sattelhöhe aus den Formeln (mm), z. B. tiefer bei MTB */
  sattelhoeheKorrekturMm: number;
  /** Faktor auf die geschätzte Sattel-Lenker-Distanz (1 = Rennrad-Basis) */
  reachFaktor: number;
  /** Typspezifische Hinweise, werden bei Messung und Ergebnis angezeigt */
  hinweise: string[];
}

// ---------------------------------------------------------------------------
// Gemeinsame Basis (Rennrad). Andere Typen überschreiben einzelne Werte.
// ---------------------------------------------------------------------------
const basisBereiche: MetrikBereiche = {
  // Kniestreckung am unteren Totpunkt
  knieUT: { min: 140, max: 150, toleranz: 3 },
  // Flexion am oberen Totpunkt begrenzen (Startwert 68–72°, hier 70°)
  knieOT: { min: 70, toleranz: 3 },
  // Hüftwinkel am oberen Totpunkt
  hueftOT: { min: 45, toleranz: 4 },
  // Rückenwinkel zur Horizontalen
  ruecken: { min: 35, max: 45, toleranz: 5 },
  // Schulterwinkel Hüfte–Schulter–Ellbogen
  schulter: { min: 80, max: 100, toleranz: 5 },
  // Ellbogen leicht gebeugt
  ellbogen: { min: 150, max: 165, toleranz: 5 },
  // Knielot ±20 mm (Startwert, kein Dogma)
  knielot: { min: -20, max: 20, toleranz: 10 },
  // Fußhaltung am UT (Fußspitze leicht nach unten)
  fussUT: { min: 0, max: 30, toleranz: 8 }
};

function mit(over: Partial<MetrikBereiche>): MetrikBereiche {
  return { ...basisBereiche, ...over };
}

export const ZIELE: Record<RadTyp, TypKonfiguration> = {
  rennrad: {
    label: 'Rennrad',
    bereiche: mit({}),
    sattelneigung: { min: -2, max: 1, toleranz: 1.5 },
    ueberhoehung: { gering: [0, 40], mittel: [40, 80], gut: [70, 120] },
    rahmen: { faktor: 0.665, einheit: 'cm' },
    lenkerbreite: { art: 'schulter', zuschlagMm: [0, 20] },
    sattelhoeheKorrekturMm: 0,
    reachFaktor: 1,
    hinweise: []
  },
  gravel: {
    label: 'Gravel',
    bereiche: mit({
      hueftOT: { min: 50, toleranz: 4 },
      ruecken: { min: 40, max: 50, toleranz: 5 }
    }),
    sattelneigung: { min: -2, max: 1, toleranz: 1.5 },
    ueberhoehung: { gering: [-10, 30], mittel: [20, 60], gut: [40, 90] },
    rahmen: { faktor: 0.65, einheit: 'cm' },
    lenkerbreite: { art: 'schulter', zuschlagMm: [20, 60] },
    sattelhoeheKorrekturMm: -3,
    reachFaktor: 0.97,
    hinweise: []
  },
  mtb_hardtail: {
    label: 'MTB Hardtail',
    bereiche: mit({
      knieUT: { min: 138, max: 148, toleranz: 3 },
      hueftOT: { min: 50, toleranz: 4 },
      ruecken: { min: 40, max: 50, toleranz: 5 }
    }),
    sattelneigung: { min: -3, max: 0, toleranz: 1.5 },
    ueberhoehung: { gering: [-20, 20], mittel: [0, 40], gut: [20, 60] },
    rahmen: { faktor: 0.574 / 2.54, einheit: 'zoll' },
    lenkerbreite: { art: 'mtb' },
    sattelhoeheKorrekturMm: -5,
    reachFaktor: 0.95,
    hinweise: ['MTB: Sattelhöhe für Abfahrten per Vario-Sattelstütze absenken – gemessen wird in Tourenposition.']
  },
  mtb_fully: {
    label: 'MTB Fully',
    bereiche: mit({
      knieUT: { min: 138, max: 148, toleranz: 3 },
      hueftOT: { min: 50, toleranz: 4 },
      ruecken: { min: 45, max: 55, toleranz: 5 }
    }),
    sattelneigung: { min: -4, max: -1, toleranz: 1.5 },
    ueberhoehung: { gering: [-30, 10], mittel: [-10, 30], gut: [10, 50] },
    rahmen: { faktor: 0.574 / 2.54, einheit: 'zoll' },
    lenkerbreite: { art: 'mtb' },
    sattelhoeheKorrekturMm: -5,
    reachFaktor: 0.94,
    hinweise: [
      'Fully: Unbedingt MIT SAG messen! Fahrwerk mit deinem Fahrergewicht einfedern lassen (Helfer hält das Rad, du sitzt in Fahrposition), sonst sind Kniewinkel und Rückenwinkel verfälscht.',
      'Dämpfer-Lockout NICHT aktivieren – die Sitzposition soll der echten Fahrsituation entsprechen.'
    ]
  },
  ebike: {
    label: 'E-Bike',
    bereiche: mit({
      knieUT: { min: 138, max: 148, toleranz: 3 },
      hueftOT: { min: 50, toleranz: 4 },
      ruecken: { min: 50, max: 75, toleranz: 5 }
    }),
    sattelneigung: { min: -2, max: 1, toleranz: 1.5 },
    ueberhoehung: { gering: [-80, -20], mittel: [-50, 0], gut: [-20, 30] },
    rahmen: { faktor: 0.66, einheit: 'cm' },
    lenkerbreite: { art: 'schulter', zuschlagMm: [60, 140] },
    sattelhoeheKorrekturMm: -5,
    reachFaktor: 0.9,
    hinweise: []
  }
};

/** Abweichungen je E-Bike-Unterart (überschreiben die E-Bike-Basis). */
export const EBIKE_UNTERARTEN: Record<
  EBikeUnterart,
  { label: string; bereiche: Partial<MetrikBereiche>; rahmen?: TypKonfiguration['rahmen']; lenkerbreite?: TypKonfiguration['lenkerbreite']; ueberhoehung?: TypKonfiguration['ueberhoehung']; hinweise?: string[] }
> = {
  trekking_city: {
    label: 'Trekking/City',
    bereiche: { ruecken: { min: 50, max: 75, toleranz: 5 } }
  },
  emtb: {
    label: 'E-MTB',
    bereiche: { ruecken: { min: 45, max: 60, toleranz: 5 } },
    rahmen: { faktor: 0.574 / 2.54, einheit: 'zoll' },
    lenkerbreite: { art: 'mtb' },
    ueberhoehung: { gering: [-40, 0], mittel: [-20, 20], gut: [0, 40] },
    hinweise: ['E-MTB mit Federung: mit Sag messen (siehe Fully).']
  },
  egravel_road: {
    label: 'E-Gravel/Road',
    bereiche: { ruecken: { min: 40, max: 55, toleranz: 5 }, knieUT: { min: 140, max: 150, toleranz: 3 } },
    rahmen: { faktor: 0.65, einheit: 'cm' },
    lenkerbreite: { art: 'schulter', zuschlagMm: [10, 50] },
    ueberhoehung: { gering: [-20, 20], mittel: [0, 50], gut: [30, 80] }
  }
};

/** Liefert die effektive Konfiguration für Typ (+ Unterart). */
export function zieleFuer(typ: RadTyp, unterart?: EBikeUnterart): TypKonfiguration {
  const basis = ZIELE[typ];
  if (typ !== 'ebike' || !unterart) return basis;
  const u = EBIKE_UNTERARTEN[unterart];
  return {
    ...basis,
    label: `${basis.label} (${u.label})`,
    bereiche: { ...basis.bereiche, ...u.bereiche },
    rahmen: u.rahmen ?? basis.rahmen,
    lenkerbreite: u.lenkerbreite ?? basis.lenkerbreite,
    ueberhoehung: u.ueberhoehung ?? basis.ueberhoehung,
    hinweise: [...basis.hinweise, ...(u.hinweise ?? [])]
  };
}

// ---------------------------------------------------------------------------
// Rechner-Konstanten (Modus A)
// ---------------------------------------------------------------------------
export const RECHNER = {
  /** LeMond: Sattelhöhe (Tretlager–Satteloberkante) = 0,883 × Schrittlänge */
  lemondFaktor: 0.883,
  /** Hamley & Thomas: Satteloberkante–Pedalachse (Kurbel unten) = 109 % Schrittlänge */
  hamleyFaktor: 1.09,
  /** Faustregel aus der Praxis */
  faustregelFaktor: 0.885,
  /** Bezugskurbellänge der Formeln (mm) */
  referenzKurbelMm: 170,
  /** Angenommener Pedal-/Schuh-Stack, auf den sich die Formeln beziehen (mm) */
  referenzStackMm: 20,
  /** Kurbellänge nach Schrittlänge (cm): [bis Schrittlänge, Kurbel mm] */
  kurbelTabelle: [
    [74, 165],
    [80, 167.5],
    [84, 170],
    [88, 172.5],
    [999, 175]
  ] as [number, number][],
  /** MTB-Lenkerbreite: basis + (Größe − 175 cm) × proCm, begrenzt */
  mtbLenker: { basisMm: 760, proCmMm: 2, minMm: 720, maxMm: 800 },
  /** Sattel–Lenker-Distanz (Rennrad) ≈ (Rumpf + Arm)/2 + zuschlag; Rumpf ≈ (Größe − Schrittlänge) × rumpfAnteil */
  reach: { rumpfAnteil: 0.72, zuschlagMm: 40, beweglichkeit: { gering: -20, mittel: 0, gut: 15 } as Record<Beweglichkeit, number> },
  /** Anthropometrie (Drillis & Contini), Anteil an der Körpergröße – für Schätzungen ohne Kalibrierung */
  anthropometrie: { oberschenkel: 0.245, unterschenkel: 0.246, rumpf: 0.288, oberarm: 0.186, unterarm: 0.146 }
};

/** Pauschale Messunsicherheit bei 2D-Analyse */
export const UNSICHERHEIT = {
  winkel2DGrad: 4,
  knielotMm: 10,
  /** Zusätzlicher Faktor, wenn ohne Kalibrierung aus Körpergröße geschätzt */
  schaetzFaktor: 1.8
};

/** Reihenfolge, in der Änderungen umgesetzt werden sollen */
export const PRIORITAET = ['cleats', 'sattelhoehe', 'versatz', 'neigung', 'reach_ueberhoehung', 'cockpit'] as const;
export type Kategorie = (typeof PRIORITAET)[number];

export const KATEGORIE_LABEL: Record<Kategorie, string> = {
  cleats: 'Cleats / Fuß',
  sattelhoehe: 'Sattelhöhe',
  versatz: 'Sattelversatz',
  neigung: 'Sattelneigung',
  reach_ueberhoehung: 'Reach / Überhöhung',
  cockpit: 'Cockpit'
};

export const RADTYP_LABEL: Record<RadTyp, string> = {
  rennrad: 'Rennrad',
  gravel: 'Gravel',
  mtb_hardtail: 'MTB Hardtail',
  mtb_fully: 'MTB Fully',
  ebike: 'E-Bike'
};

export const METRIK_INFO: Record<MetrikId, { label: string; einheit: '°' | 'mm'; erklaerung: string }> = {
  knieUT: { label: 'Kniewinkel unten (UT)', einheit: '°', erklaerung: 'Kniestreckung bei Kurbel unten in Verlängerung des Sitzrohrs' },
  knieOT: { label: 'Kniewinkel oben (OT)', einheit: '°', erklaerung: 'Kniebeugung bei Kurbel oben' },
  hueftOT: { label: 'Hüftwinkel oben (OT)', einheit: '°', erklaerung: 'Schulter–Hüfte–Knie bei Kurbel oben' },
  ruecken: { label: 'Rückenwinkel', einheit: '°', erklaerung: 'Linie Hüfte→Schulter zur Horizontalen' },
  schulter: { label: 'Schulterwinkel', einheit: '°', erklaerung: 'Hüfte–Schulter–Ellbogen' },
  ellbogen: { label: 'Ellbogenwinkel', einheit: '°', erklaerung: 'Schulter–Ellbogen–Handgelenk' },
  knielot: { label: 'Knielot (3 Uhr)', einheit: 'mm', erklaerung: 'Knie vor (+) / hinter (−) der Pedalachse' },
  fussUT: { label: 'Fußwinkel unten', einheit: '°', erklaerung: 'Fußspitze tiefer als Ferse (+)' }
};
