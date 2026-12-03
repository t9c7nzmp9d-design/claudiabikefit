// Berechnet Fitting-Metriken aus einer Pose (Bildkoordinaten).
import type { MetrikId, Pose, Punkt, Segmente } from './types';
import { abstand, innenwinkel, lerp, winkelZurHorizontalen } from './geometrie';
import { RECHNER } from '../config/zielbereiche';

/** Die vier Foto-Positionen (Modus B) bzw. Kurbelstellungen im Video. */
export type Position = 'ut' | 'drei_uhr' | 'ot' | 'griff';

export const POSITION_INFO: Record<Position, { titel: string; anleitung: string; punkte: (keyof Pose)[]; metriken: MetrikId[] }> = {
  ut: {
    titel: '1 · Kurbel unten',
    anleitung: 'Kurbel unten in Verlängerung des Sitzrohrs (ca. 5–6 Uhr). Fuß in normaler Tretstellung, nicht bewusst Ferse absenken.',
    punkte: ['huefte', 'knie', 'knoechel', 'ferse', 'fussspitze'],
    metriken: ['knieUT', 'fussUT']
  },
  drei_uhr: {
    titel: '2 · Kurbel waagerecht vorn',
    anleitung: 'Kurbel waagerecht nach vorn (3 Uhr). Für die Kalibrierung Tretlagermitte und Pedalachse markieren.',
    punkte: ['huefte', 'knie', 'knoechel', 'ferse', 'fussspitze', 'pedal', 'tretlager'],
    metriken: ['knielot']
  },
  ot: {
    titel: '3 · Kurbel oben',
    anleitung: 'Kurbel oben (12 Uhr). Hände in normaler Griffposition.',
    punkte: ['schulter', 'huefte', 'knie', 'knoechel'],
    metriken: ['knieOT', 'hueftOT']
  },
  griff: {
    titel: '4 · Griffposition',
    anleitung: 'Hände in deiner normalen Griffposition (Rennrad: auf den Hoods). Blick nach vorn, entspannte Schultern.',
    punkte: ['schulter', 'ellbogen', 'handgelenk', 'huefte', 'knie'],
    metriken: ['ruecken', 'schulter', 'ellbogen']
  }
};

/**
 * Blickrichtung des Fahrers im Bild: +1 = nach rechts, −1 = nach links.
 * Bevorzugt Hand vor Hüfte, sonst Fußspitze vor Ferse.
 */
export function fahrtrichtung(p: Pose): 1 | -1 {
  if (p.handgelenk && p.huefte && Math.abs(p.handgelenk.x - p.huefte.x) > 1) {
    return p.handgelenk.x > p.huefte.x ? 1 : -1;
  }
  if (p.fussspitze && p.ferse) return p.fussspitze.x >= p.ferse.x ? 1 : -1;
  if (p.knie && p.huefte) return p.knie.x >= p.huefte.x ? 1 : -1;
  return 1;
}

/**
 * Pedalachse: manuell gesetzt oder geschätzt (Fußballen ≈ 72 % von Ferse
 * Richtung Fußspitze). Für das Knielot zählt nur die horizontale Lage.
 */
export function pedalachse(p: Pose): Punkt | undefined {
  if (p.pedal) return p.pedal;
  if (p.ferse && p.fussspitze) {
    const q = lerp(p.ferse, p.fussspitze, 0.72);
    return { ...q, sichtbarkeit: Math.min(p.ferse.sichtbarkeit, p.fussspitze.sichtbarkeit) * 0.8 };
  }
  return undefined;
}

function sicht(...pts: (Punkt | undefined)[]): number {
  return Math.min(...pts.map((q) => q?.sichtbarkeit ?? 0));
}

export interface Rohwert {
  metrik: MetrikId;
  wert: number;
  /** Mindest-Sichtbarkeit der beteiligten Punkte (0..1) */
  sichtbarkeit: number;
}

/** Einzelne Metrik aus einer Pose. undefined, wenn Punkte fehlen. */
export function metrik(id: MetrikId, p: Pose, mmProPx?: number): Rohwert | undefined {
  switch (id) {
    case 'knieUT':
    case 'knieOT':
      if (!p.huefte || !p.knie || !p.knoechel) return;
      return { metrik: id, wert: innenwinkel(p.huefte, p.knie, p.knoechel), sichtbarkeit: sicht(p.huefte, p.knie, p.knoechel) };
    case 'hueftOT':
      if (!p.schulter || !p.huefte || !p.knie) return;
      return { metrik: id, wert: innenwinkel(p.schulter, p.huefte, p.knie), sichtbarkeit: sicht(p.schulter, p.huefte, p.knie) };
    case 'ruecken':
      if (!p.schulter || !p.huefte) return;
      return { metrik: id, wert: winkelZurHorizontalen(p.huefte, p.schulter), sichtbarkeit: sicht(p.schulter, p.huefte) };
    case 'schulter':
      if (!p.huefte || !p.schulter || !p.ellbogen) return;
      return { metrik: id, wert: innenwinkel(p.huefte, p.schulter, p.ellbogen), sichtbarkeit: sicht(p.huefte, p.schulter, p.ellbogen) };
    case 'ellbogen':
      if (!p.schulter || !p.ellbogen || !p.handgelenk) return;
      return { metrik: id, wert: innenwinkel(p.schulter, p.ellbogen, p.handgelenk), sichtbarkeit: sicht(p.schulter, p.ellbogen, p.handgelenk) };
    case 'knielot': {
      const ped = pedalachse(p);
      if (!p.knie || !ped || !mmProPx) return;
      const r = fahrtrichtung(p);
      return { metrik: id, wert: (p.knie.x - ped.x) * r * mmProPx, sichtbarkeit: sicht(p.knie, ped) };
    }
    case 'fussUT': {
      if (!p.ferse || !p.fussspitze) return;
      const w = winkelZurHorizontalen(p.ferse, p.fussspitze);
      // positiv, wenn Fußspitze tiefer (größeres y) als Ferse
      const vz = p.fussspitze.y >= p.ferse.y ? 1 : -1;
      return { metrik: id, wert: w * vz, sichtbarkeit: sicht(p.ferse, p.fussspitze) };
    }
  }
}

export function metrikenFuerPosition(pos: Position, p: Pose, mmProPx?: number): Rohwert[] {
  return POSITION_INFO[pos].metriken.map((m) => metrik(m, p, mmProPx)).filter((x): x is Rohwert => !!x);
}

/**
 * Segmentlängen in mm. Mit Kalibrierung aus dem Bild, sonst aus der
 * Körpergröße geschätzt (Anthropometrie-Tabelle in der Konfiguration).
 */
export function segmente(posen: Pose[], mmProPx?: number, koerpergroesseCm?: number): Segmente {
  const a = RECHNER.anthropometrie;
  const median = (w: number[]) => {
    const s = w.filter((x) => Number.isFinite(x) && x > 0).sort((x, y) => x - y);
    return s.length ? s[Math.floor(s.length / 2)] : undefined;
  };
  const laenge = (f: (p: Pose) => number | undefined) => median(posen.map(f).filter((x): x is number => x !== undefined));
  const px = {
    oberschenkel: laenge((p) => (p.huefte && p.knie ? abstand(p.huefte, p.knie) : undefined)),
    unterschenkel: laenge((p) => (p.knie && p.knoechel ? abstand(p.knie, p.knoechel) : undefined)),
    rumpf: laenge((p) => (p.huefte && p.schulter ? abstand(p.huefte, p.schulter) : undefined)),
    oberarm: laenge((p) => (p.schulter && p.ellbogen ? abstand(p.schulter, p.ellbogen) : undefined)),
    unterarm: laenge((p) => (p.ellbogen && p.handgelenk ? abstand(p.ellbogen, p.handgelenk) : undefined))
  };
  if (mmProPx) {
    const m = (v?: number) => (v ? v * mmProPx : undefined);
    return {
      oberschenkelMm: m(px.oberschenkel),
      unterschenkelMm: m(px.unterschenkel),
      rumpfMm: m(px.rumpf),
      oberarmMm: m(px.oberarm),
      unterarmMm: m(px.unterarm)
    };
  }
  const h = (koerpergroesseCm ?? 175) * 10;
  // Ohne Kalibrierung: Maßstab aus dem Oberschenkel schätzen und auf andere
  // Segmente übertragen, damit Proportionen aus dem Bild erhalten bleiben.
  const skala = px.oberschenkel ? (a.oberschenkel * h) / px.oberschenkel : undefined;
  const m = (v: number | undefined, anteil: number) => (v && skala ? v * skala : anteil * h);
  return {
    oberschenkelMm: m(px.oberschenkel, a.oberschenkel),
    unterschenkelMm: m(px.unterschenkel, a.unterschenkel),
    rumpfMm: m(px.rumpf, a.rumpf),
    oberarmMm: m(px.oberarm, a.oberarm),
    unterarmMm: m(px.unterarm, a.unterarm),
    geschaetzt: true
  };
}

/**
 * Grober Maßstab aus der Körpergröße, wenn keine Kalibrierung vorliegt
 * (Oberschenkel ≈ 24,5 % der Körpergröße). Nur für Knielot-Schätzung.
 */
export function geschaetzterMassstab(p: Pose, koerpergroesseCm?: number): number | undefined {
  if (!koerpergroesseCm || !p.huefte || !p.knie) return;
  const px = abstand(p.huefte, p.knie);
  if (px < 5) return;
  return (RECHNER.anthropometrie.oberschenkel * koerpergroesseCm * 10) / px;
}
