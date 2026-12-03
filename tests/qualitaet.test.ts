import { describe, expect, it } from 'vitest';
import { frameQualitaet } from '../src/core/qualitaet';
import { landmarks33 } from './synthetisch';
import { erkenneSeite, poseAusLandmarks } from '../src/core/mapping';
import { laplaceVarianz } from '../src/core/schaerfe';

describe('Frame-Qualität (freie Fahrt)', () => {
  it('Seitansicht, groß und scharf → akzeptiert', () => {
    const q = frameQualitaet({ landmarks: landmarks33({ seitlich: true }), seite: 'links', seitenverhaeltnis: 16 / 9, schaerfeRelativ: 1 });
    expect(q.grund).toBeUndefined();
    expect(q.score).toBeGreaterThan(0.7);
  });
  it('Frontalansicht → nicht seitlich', () => {
    const q = frameQualitaet({ landmarks: landmarks33({ seitlich: false }), seite: 'links', seitenverhaeltnis: 16 / 9, schaerfeRelativ: 1 });
    expect(q.grund).toBe('nicht_seitlich');
  });
  it('angeschnitten', () => {
    const q = frameQualitaet({ landmarks: landmarks33({ seitlich: true, versatzX: 0.7 }), seite: 'links', seitenverhaeltnis: 16 / 9 });
    expect(q.grund).toBe('angeschnitten');
  });
  it('zu klein', () => {
    const q = frameQualitaet({ landmarks: landmarks33({ seitlich: true, skala: 0.15 }), seite: 'links', seitenverhaeltnis: 16 / 9 });
    expect(q.grund).toBe('zu_klein');
  });
  it('unscharf', () => {
    const q = frameQualitaet({ landmarks: landmarks33({ seitlich: true }), seite: 'links', seitenverhaeltnis: 16 / 9, schaerfeRelativ: 0.3 });
    expect(q.grund).toBe('unscharf');
  });
  it('keine Landmarks', () => {
    expect(frameQualitaet({ seite: 'links', seitenverhaeltnis: 1 }).grund).toBe('nicht_erkannt');
  });
  it('Mapping in Pixel und Seitenerkennung', () => {
    const lm = landmarks33({ seitlich: true });
    lm[25] = { ...lm[25], visibility: 0.99 };
    for (const i of [12, 14, 16, 24, 26, 28, 30, 32]) lm[i] = { ...lm[i], visibility: 0.2 };
    expect(erkenneSeite(lm)).toBe('links');
    const p = poseAusLandmarks(lm, 'links', 1000, 500);
    expect(p.knie!.x).toBeCloseTo(lm[25].x * 1000);
    expect(p.knie!.y).toBeCloseTo(lm[25].y * 500);
  });
  it('Laplace-Varianz: Kanten scharf > verwischt', () => {
    const w = 32;
    const scharf = Array.from({ length: w * w }, (_, i) => ((i % w) + Math.floor(i / w)) % 2 ? 255 : 0);
    const weich = Array.from({ length: w * w }, (_, i) => ((i % w) / w) * 255);
    expect(laplaceVarianz(scharf, w, w)).toBeGreaterThan(laplaceVarianz(weich, w, w));
  });
});
