// Reine 2D-Geometrie in Bildkoordinaten (x nach rechts, y nach unten).

export interface P2 {
  x: number;
  y: number;
}

export const RAD = Math.PI / 180;
export const GRAD = 180 / Math.PI;

export function abstand(a: P2, b: P2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Innenwinkel bei b (0..180°) zwischen den Strecken b→a und b→c. */
export function innenwinkel(a: P2, b: P2, c: P2): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const n = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  if (n === 0) return NaN;
  const cos = Math.min(1, Math.max(-1, (v1x * v2x + v1y * v2y) / n));
  return Math.acos(cos) * GRAD;
}

/** Winkel der Strecke a→b zur Horizontalen (0..90°), unabhängig von der Richtung. */
export function winkelZurHorizontalen(a: P2, b: P2): number {
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  return Math.atan2(dy, dx) * GRAD;
}

/**
 * Länge der Verbindung zwischen den Enden zweier Segmente (a, b) bei
 * gegebenem Innenwinkel θ (Kosinussatz). Grundlage für die Umrechnung
 * Winkel → mm (z. B. Hüfte–Knöchel-Abstand aus Ober-/Unterschenkel).
 */
export function sehne(a: number, b: number, thetaGrad: number): number {
  return Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(thetaGrad * RAD));
}

/**
 * Zweigelenk-Inverse-Kinematik: Gelenkpunkt (z. B. Knie) zwischen Wurzel (Hüfte)
 * und Ende (Pedal) bei Segmentlängen l1, l2. `vorn` = +1 wählt die Lösung mit
 * größerem x (Knie zeigt nach rechts), −1 die mit kleinerem x.
 */
export function zweiGelenk(wurzel: P2, ende: P2, l1: number, l2: number, vorn: 1 | -1): P2 | null {
  const d = abstand(wurzel, ende);
  if (d > l1 + l2 || d < Math.abs(l1 - l2) || d === 0) return null;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ex = (ende.x - wurzel.x) / d;
  const ey = (ende.y - wurzel.y) / d;
  const mx = wurzel.x + a * ex;
  const my = wurzel.y + a * ey;
  const k1 = { x: mx - h * ey, y: my + h * ex };
  const k2 = { x: mx + h * ey, y: my - h * ex };
  return (k1.x - k2.x) * vorn >= 0 ? k1 : k2;
}

export function mitte(a: P2, b: P2): P2 {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function lerp(a: P2, b: P2, t: number): P2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
