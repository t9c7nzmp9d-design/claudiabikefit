// Synthetische Landmark-Sets mit bekannten Winkeln für die Tests.
import type { Pose, Punkt } from '../src/core/types';
import { RAD, zweiGelenk, type P2 } from '../src/core/geometrie';
import type { RohLandmark } from '../src/core/mapping';

const pt = (p: P2, s = 1): Punkt => ({ x: p.x, y: p.y, sichtbarkeit: s });

/** Punkt in Richtung (Grad, 0 = rechts, 90 = unten im Bild) */
export function polar(von: P2, laenge: number, gradBildsystem: number): P2 {
  return { x: von.x + laenge * Math.cos(gradBildsystem * RAD), y: von.y + laenge * Math.sin(gradBildsystem * RAD) };
}

export interface SollWinkel {
  knie: number; // Innenwinkel Hüfte–Knie–Knöchel
  ruecken: number; // zur Horizontalen
  hueft: number; // Innenwinkel Schulter–Hüfte–Knie
  schulter: number; // Hüfte–Schulter–Ellbogen
  ellbogen: number; // Schulter–Ellbogen–Handgelenk
}

/**
 * Fahrer schaut nach rechts (+x). Konstruiert eine Pose mit exakt den
 * angegebenen Innenwinkeln. Längen in px.
 */
export function konstruierePose(w: SollWinkel, l = { o: 200, u: 200, r: 260, oa: 150, ua: 130 }): Pose {
  const huefte = { x: 400, y: 500 };
  // Rumpf: Schulter vorne-oben, Winkel ruecken zur Horizontalen
  const schulter = polar(huefte, l.r, -w.ruecken);
  // Oberschenkel: von Hüfte aus; Innenwinkel Schulter–Hüfte–Knie = hueft.
  // Richtung Hüfte→Schulter = −ruecken; Knie im Uhrzeigersinn (nach unten) um hueft gedreht.
  const knie = polar(huefte, l.o, -w.ruecken + w.hueft);
  // Unterschenkel: Richtung Knie→Hüfte = (−ruecken + hueft + 180); Knöchel nach unten gedreht
  const richtungKH = -w.ruecken + w.hueft + 180;
  const knoechel = polar(knie, l.u, richtungKH - w.knie);
  // Arm: Ellbogen vom Schulter aus; Richtung Schulter→Hüfte = 180 − ruecken
  const richtungSH = 180 - w.ruecken;
  const ellbogen = polar(schulter, l.oa, richtungSH - w.schulter);
  const richtungES = richtungSH - w.schulter + 180;
  const handgelenk = polar(ellbogen, l.ua, richtungES + w.ellbogen);
  const ferse = { x: knoechel.x - 40, y: knoechel.y + 30 };
  const fussspitze = { x: knoechel.x + 160, y: knoechel.y + 60 };
  return {
    huefte: pt(huefte),
    schulter: pt(schulter),
    knie: pt(knie),
    knoechel: pt(knoechel),
    ellbogen: pt(ellbogen),
    handgelenk: pt(handgelenk),
    ferse: pt(ferse),
    fussspitze: pt(fussspitze)
  };
}

/** Spiegelt eine Pose horizontal (Fahrer schaut nach links). */
export function spiegeln(p: Pose, breite = 1000): Pose {
  const out: Pose = {};
  for (const [k, v] of Object.entries(p)) out[k as keyof Pose] = { ...v!, x: breite - v!.x };
  return out;
}

/** Deterministischer Zufall (Mulberry32) */
export function zufall(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface TretSimulation {
  frames: { t: number; pose: Pose }[];
  /** wahrer Kniewinkel je Frame */
  knie: number[];
  /** Index-Zeiten der wahren UT (Pedal ganz unten) */
  utZeiten: number[];
}

/**
 * Simuliert Treten: Tretlager, Kurbel, Hüfte fix; Knie per Zweigelenk-IK.
 * Knöchel sitzt fest über der Pedalachse (vereinfachtes Modell).
 */
export function simuliereTreten(opt: { fps?: number; trittfrequenz?: number; dauer?: number; rauschen?: number; seed?: number; kurbel?: number; huefte?: P2 } = {}): TretSimulation {
  const fps = opt.fps ?? 30;
  const rpm = opt.trittfrequenz ?? 80;
  const dauer = opt.dauer ?? 5;
  const rnd = zufall(opt.seed ?? 1);
  const noise = () => (rnd() - 0.5) * 2 * (opt.rauschen ?? 0);
  const tretlager = { x: 500, y: 700 };
  const kurbel = opt.kurbel ?? 85;
  const huefte = opt.huefte ?? { x: 380, y: 340 };
  const o = 210;
  const u = 215;
  const schulter = polar(huefte, 270, -40);
  const ellbogen = polar(schulter, 150, 80);
  const handgelenk = polar(ellbogen, 130, 40);
  const frames: TretSimulation['frames'] = [];
  const knie: number[] = [];
  const utZeiten: number[] = [];
  const n = Math.round(dauer * fps);
  const w = (rpm / 60) * 360;
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    const phi = w * t; // 0 = oben, im Uhrzeigersinn (nach vorn = +x)
    const pedal = { x: tretlager.x + kurbel * Math.sin(phi * RAD), y: tretlager.y - kurbel * Math.cos(phi * RAD) };
    const knoechel = { x: pedal.x - 15, y: pedal.y - 55 };
    const k = zweiGelenk(huefte, knoechel, o, u, 1)!;
    const v1 = { x: huefte.x - k.x, y: huefte.y - k.y };
    const v2 = { x: knoechel.x - k.x, y: knoechel.y - k.y };
    knie.push((Math.acos((v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y))) * 180) / Math.PI);
    const jit = (p: P2): Punkt => ({ x: p.x + noise(), y: p.y + noise(), sichtbarkeit: 0.95 });
    frames.push({
      t,
      pose: {
        huefte: jit(huefte),
        knie: jit(k),
        knoechel: jit(knoechel),
        ferse: jit({ x: knoechel.x - 45, y: knoechel.y + 25 }),
        fussspitze: jit({ x: knoechel.x + 150, y: knoechel.y + 50 }),
        schulter: jit(schulter),
        ellbogen: jit(ellbogen),
        handgelenk: jit(handgelenk)
      }
    });
  }
  const periode = 60 / rpm;
  for (let t = periode / 2; t < dauer; t += periode) utZeiten.push(t);
  return { frames, knie, utZeiten };
}

/** 33 normierte Landmarks für Seitansicht (seitlich=true) oder Frontalansicht. */
export function landmarks33(opt: { seitlich: boolean; skala?: number; versatzX?: number }): RohLandmark[] {
  const s = opt.skala ?? 0.6;
  const vx = opt.versatzX ?? 0.3;
  const lm: RohLandmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
  const set = (i: number, x: number, y: number) => (lm[i] = { x: vx + x * s, y: 0.15 + y * s, visibility: 0.95 });
  const breite = opt.seitlich ? 0.02 : 0.25;
  // links (Index ungerade) und rechts (gerade) – im Seitprofil fast deckungsgleich
  const punkte: [number, number, number][] = [
    [11, 0.6, 0.1], // Schulter
    [13, 0.75, 0.3], // Ellbogen
    [15, 0.9, 0.4], // Handgelenk
    [23, 0.2, 0.45], // Hüfte
    [25, 0.5, 0.7], // Knie
    [27, 0.4, 1.0], // Knöchel
    [29, 0.35, 1.05], // Ferse
    [31, 0.55, 1.08] // Fußspitze
  ];
  for (const [i, x, y] of punkte) {
    set(i, x - breite / 2, y);
    set(i + 1, x + breite / 2, y);
  }
  return lm;
}
