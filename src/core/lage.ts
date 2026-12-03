// Kamera-Check: Lage des Geräts aus DeviceOrientation (beta, gamma in Grad).
import { GRAD, RAD } from './geometrie';

export interface Lage {
  /** Abweichung des Bildschirms von der Senkrechten (vor/zurück gekippt), 0 = lotrecht */
  neigung: number;
  /** Verdrehung in der Bildebene (Horizont schief), 0 = gerade, bezogen auf Hoch- oder Querformat */
  schraeglage: number;
  format: 'hoch' | 'quer';
}

/**
 * Lage aus dem Schwerkraftvektor im Gerätekoordinatensystem (z. B.
 * DeviceMotionEvent.accelerationIncludingGravity). Bevorzugt, weil frei von
 * Gimbal-Lock bei senkrecht gehaltenem Gerät. Vorzeichenkonventionen
 * (iOS vs. Android) spielen keine Rolle.
 */
export function lageAusSchwerkraft(gx: number, gy: number, gz: number): Lage {
  const n = Math.hypot(gx, gy, gz) || 1;
  const neigung = Math.asin(Math.max(-1, Math.min(1, gz / n))) * GRAD;
  const roll = Math.atan2(gx, gy) * GRAD; // 0 = hochkant aufrecht
  const naechste = Math.round(roll / 90) * 90;
  const format = Math.abs(naechste) % 180 === 90 ? 'quer' : 'hoch';
  return { neigung, schraeglage: roll - naechste, format };
}

/** Fallback über DeviceOrientation (beta, gamma). Bei senkrechtem Gerät ist die Schräglage ungenau. */
export function lageAusOrientierung(beta: number, gamma: number): Lage {
  const b = beta * RAD;
  const g = gamma * RAD;
  return lageAusSchwerkraft(-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g));
}

export function lageOk(l: Lage, toleranz = 2): boolean {
  return Math.abs(l.neigung) <= toleranz && Math.abs(l.schraeglage) <= toleranz;
}
