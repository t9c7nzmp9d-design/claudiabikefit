// Abbildung der 33 MediaPipe-Pose-Landmarks auf die App-Punkte (rein, ohne MediaPipe-Import).
import type { Pose, PunktName, Seite } from './types';

export interface RohLandmark {
  x: number; // normiert 0..1
  y: number;
  z?: number;
  visibility?: number;
}

/** MediaPipe-Indizes [links, rechts] (aus Sicht der Person) */
export const MP_INDEX: Partial<Record<PunktName, [number, number]>> = {
  schulter: [11, 12],
  ellbogen: [13, 14],
  handgelenk: [15, 16],
  huefte: [23, 24],
  knie: [25, 26],
  knoechel: [27, 28],
  ferse: [29, 30],
  fussspitze: [31, 32]
};

export const SKELETT: [PunktName, PunktName][] = [
  ['schulter', 'ellbogen'],
  ['ellbogen', 'handgelenk'],
  ['schulter', 'huefte'],
  ['huefte', 'knie'],
  ['knie', 'knoechel'],
  ['knoechel', 'ferse'],
  ['ferse', 'fussspitze'],
  ['knoechel', 'fussspitze']
];

/** Welche Körperseite ist der Kamera zugewandt? (höhere Sichtbarkeit, kleineres z) */
export function erkenneSeite(lm: RohLandmark[]): Seite {
  let l = 0;
  let r = 0;
  for (const [il, ir] of Object.values(MP_INDEX) as [number, number][]) {
    const a = lm[il];
    const b = lm[ir];
    if (!a || !b) continue;
    l += (a.visibility ?? 0.5) - (a.z ?? 0) * 0.5;
    r += (b.visibility ?? 0.5) - (b.z ?? 0) * 0.5;
  }
  return l >= r ? 'links' : 'rechts';
}

export function poseAusLandmarks(lm: RohLandmark[], seite: Seite, breite: number, hoehe: number): Pose {
  const pose: Pose = {};
  const i = seite === 'links' ? 0 : 1;
  for (const [name, idx] of Object.entries(MP_INDEX) as [PunktName, [number, number]][]) {
    const p = lm[idx[i]];
    if (!p) continue;
    pose[name] = { x: p.x * breite, y: p.y * hoehe, sichtbarkeit: Math.max(0, Math.min(1, p.visibility ?? 0.5)) };
  }
  return pose;
}
