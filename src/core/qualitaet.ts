// Qualitätsscore je Frame für die freie Fahrt (ohne Rollentrainer).
import type { Seite } from './types';
import { MP_INDEX, type RohLandmark } from './mapping';

export type Verwerfgrund = 'nicht_erkannt' | 'verdeckt' | 'angeschnitten' | 'nicht_seitlich' | 'zu_klein' | 'unscharf';

export const VERWERFGRUND_TEXT: Record<Verwerfgrund, string> = {
  nicht_erkannt: 'keine Person erkannt',
  verdeckt: 'Punkte schlecht sichtbar',
  angeschnitten: 'Fahrer nicht vollständig im Bild',
  nicht_seitlich: 'nicht seitlich zur Kamera',
  zu_klein: 'Fahrer zu klein im Bild',
  unscharf: 'Bewegungsunschärfe'
};

export interface QualitaetsEingabe {
  landmarks?: RohLandmark[];
  seite: Seite;
  /** Bildseitenverhältnis Breite/Höhe (Landmarks sind normiert) */
  seitenverhaeltnis: number;
  /** Schärfe relativ zum Median des Videos (1 = typisch) */
  schaerfeRelativ?: number;
}

export interface QualitaetsErgebnis {
  score: number;
  teil: { sichtbarkeit: number; vollstaendig: number; seitlich: number; groesse: number; schaerfe: number };
  grund?: Verwerfgrund;
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));

export const SCHWELLE = 0.55;

export function frameQualitaet(e: QualitaetsEingabe): QualitaetsErgebnis {
  const lm = e.landmarks;
  if (!lm || lm.length < 33) {
    return { score: 0, teil: { sichtbarkeit: 0, vollstaendig: 0, seitlich: 0, groesse: 0, schaerfe: 0 }, grund: 'nicht_erkannt' };
  }
  const i = e.seite === 'links' ? 0 : 1;
  const idx = Object.values(MP_INDEX).map((p) => p![i]);
  const pts = idx.map((k) => lm[k]);

  // 1. Sichtbarkeit der relevanten Punkte der Kameraseite
  const sichtbarkeit = clamp(pts.reduce((s, p) => s + (p.visibility ?? 0.5), 0) / pts.length);

  // 2. Vollständig im Bild (mit kleinem Rand)
  const drin = pts.filter((p) => p.x > 0.01 && p.x < 0.99 && p.y > 0.01 && p.y < 0.99).length / pts.length;
  const vollstaendig = drin >= 1 ? 1 : clamp((drin - 0.75) / 0.25);

  // 3. Seitlich: Schulter- und Hüftbreite im Bild klein im Verhältnis zur Rumpflänge
  const ar = e.seitenverhaeltnis;
  const dx = (a: number, b: number) => Math.abs(lm[a].x - lm[b].x) * ar;
  const rumpf = Math.hypot((lm[11 + i].x - lm[23 + i].x) * ar, lm[11 + i].y - lm[23 + i].y) || 1e-6;
  const verhaeltnis = (dx(11, 12) + dx(23, 24)) / 2 / rumpf;
  // ≤ 0,15 = sauber seitlich, ≥ 0,5 = schräg/frontal
  const seitlich = clamp(1 - (verhaeltnis - 0.15) / 0.35);

  // 4. Größe: Höhe der Bounding-Box relativ zur Bildhöhe
  const ys = idx.map((k) => lm[k].y);
  const xs = idx.map((k) => lm[k].x * ar);
  const h = Math.max(Math.max(...ys) - Math.min(...ys), (Math.max(...xs) - Math.min(...xs)) / ar);
  const groesse = clamp((h - 0.25) / 0.25);

  // 5. Schärfe (Laplace-Varianz relativ zum Median)
  const schaerfe = e.schaerfeRelativ === undefined ? 1 : clamp((e.schaerfeRelativ - 0.45) / 0.4);

  const teil = { sichtbarkeit, vollstaendig, seitlich, groesse, schaerfe };
  const score = Math.min(sichtbarkeit / 0.8, 1) * 0.25 + vollstaendig * 0.2 + seitlich * 0.2 + groesse * 0.15 + schaerfe * 0.2;
  let grund: Verwerfgrund | undefined;
  // Harte Ausschlusskriterien
  if (vollstaendig < 0.6) grund = 'angeschnitten';
  else if (sichtbarkeit < 0.5) grund = 'verdeckt';
  else if (seitlich < 0.35) grund = 'nicht_seitlich';
  else if (groesse < 0.2) grund = 'zu_klein';
  else if (schaerfe < 0.3) grund = 'unscharf';
  else if (score < SCHWELLE) grund = 'verdeckt';
  return { score: grund ? Math.min(score, SCHWELLE - 0.01) : score, teil, grund };
}
