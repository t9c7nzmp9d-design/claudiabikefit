import type { Kalibrierung } from './types';
import { abstand } from './geometrie';

/** Millimeter pro Pixel aus einer Kalibrierstrecke, oder undefined wenn ungültig. */
export function mmProPixel(k?: Kalibrierung): number | undefined {
  if (!k || !(k.mm > 0)) return undefined;
  const px = abstand(k.p1, k.p2);
  if (px < 5) return undefined;
  return k.mm / px;
}

/** Gängige Laufrad-Außendurchmesser inkl. Reifen (mm), als Vorschlag für die Kalibrierung. */
export const LAUFRAD_VORSCHLAEGE: { label: string; mm: number }[] = [
  { label: '700c × 25 mm (Rennrad)', mm: 672 },
  { label: '700c × 32 mm', mm: 686 },
  { label: '700c × 40 mm (Gravel)', mm: 702 },
  { label: '650b × 47 mm (Gravel)', mm: 686 },
  { label: '27,5" × 2,4" (MTB)', mm: 715 },
  { label: '29" × 2,4" (MTB)', mm: 750 },
  { label: '28" × 1,75" (Trekking)', mm: 708 }
];
