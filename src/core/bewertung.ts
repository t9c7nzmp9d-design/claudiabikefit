// Ampel-Bewertung, Messunsicherheit und Konfidenz.
import type { Ampel, Messwert, MetrikId } from './types';
import type { Bereich } from '../config/zielbereiche';
import { METRIK_INFO, UNSICHERHEIT } from '../config/zielbereiche';
import { mittelwert, standardabweichung, ohneAusreisser } from './statistik';
import type { Rohwert } from './metriken';

/** Abstand eines Werts zum Bereich (0 = im Bereich, positiv = darüber, negativ = darunter). */
export function abweichung(wert: number, b: Bereich): number {
  if (b.min !== undefined && wert < b.min) return wert - b.min;
  if (b.max !== undefined && wert > b.max) return wert - b.max;
  return 0;
}

export function ampel(wert: number | undefined, b: Bereich): Ampel {
  if (wert === undefined || !Number.isFinite(wert)) return 'grau';
  const a = Math.abs(abweichung(wert, b));
  if (a === 0) return 'gruen';
  if (a <= b.toleranz) return 'gelb';
  return 'rot';
}

/** Zielwert innerhalb des Bereichs, auf den eine Korrektur hinarbeiten soll. */
export function zielwert(wert: number, b: Bereich): number {
  if (b.min !== undefined && b.max !== undefined) {
    // Bei Abweichung auf ein Drittel in den Bereich hinein zielen, nicht ganz zur Mitte:
    // kleine Schritte, wie beim Fitting üblich.
    const spanne = b.max - b.min;
    if (wert < b.min) return b.min + spanne / 3;
    if (wert > b.max) return b.max - spanne / 3;
    return wert;
  }
  if (b.min !== undefined && wert < b.min) return b.min + 2;
  if (b.max !== undefined && wert > b.max) return b.max - 2;
  return wert;
}

export function bereichText(b: Bereich, einheit: string): string {
  if (b.min !== undefined && b.max !== undefined) return `${fmt(b.min)}–${fmt(b.max)} ${einheit}`;
  if (b.min !== undefined) return `≥ ${fmt(b.min)} ${einheit}`;
  if (b.max !== undefined) return `≤ ${fmt(b.max)} ${einheit}`;
  return '–';
}

function fmt(x: number): string {
  return Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ',');
}

/**
 * Fasst Einzelwerte (z. B. mehrere Zyklen oder ein Foto) zu einem Messwert
 * zusammen. Unsicherheit = 2D-Grundunsicherheit kombiniert mit dem
 * Standardfehler; Konfidenz aus Sichtbarkeit, Anzahl und Streuung.
 */
export function zusammenfassen(
  metrik: MetrikId,
  rohwerte: Rohwert[],
  opt: { geschaetzterMassstab?: boolean; manuell?: boolean } = {}
): Messwert | undefined {
  const werte = ohneAusreisser(rohwerte.filter((r) => Number.isFinite(r.wert)).map((r) => r.wert));
  if (werte.length === 0) return undefined;
  const m = mittelwert(werte);
  const sd = standardabweichung(werte);
  const n = werte.length;
  const istMm = METRIK_INFO[metrik].einheit === 'mm';
  let basis = istMm ? UNSICHERHEIT.knielotMm : UNSICHERHEIT.winkel2DGrad;
  if (istMm && opt.geschaetzterMassstab) basis *= UNSICHERHEIT.schaetzFaktor;
  const unsicherheit = Math.sqrt(basis * basis + (n > 1 ? (sd * sd) / n : 0));

  const sichtbarkeit = mittelwert(rohwerte.map((r) => r.sichtbarkeit));
  const anzahlFaktor = n >= 5 ? 1 : 0.75 + 0.05 * n;
  const streuFaktor = istMm ? 1 / (1 + sd / 15) : 1 / (1 + sd / 6);
  let konfidenz = (opt.manuell ? Math.max(0.8, sichtbarkeit) : sichtbarkeit) * anzahlFaktor * streuFaktor;
  if (istMm && opt.geschaetzterMassstab) konfidenz *= 0.7;
  konfidenz = Math.max(0, Math.min(1, konfidenz));

  return { metrik, wert: m, streuung: n > 1 ? sd : undefined, n, unsicherheit, konfidenz };
}
