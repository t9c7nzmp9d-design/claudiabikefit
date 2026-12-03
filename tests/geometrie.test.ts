import { describe, expect, it } from 'vitest';
import { abstand, innenwinkel, sehne, winkelZurHorizontalen, zweiGelenk } from '../src/core/geometrie';

describe('Geometrie', () => {
  it('Innenwinkel rechter Winkel und gestreckt', () => {
    expect(innenwinkel({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 })).toBeCloseTo(90, 6);
    expect(innenwinkel({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 })).toBeCloseTo(180, 6);
    expect(innenwinkel({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: Math.sqrt(3) })).toBeCloseTo(60, 6);
  });
  it('Winkel zur Horizontalen ist richtungsunabhängig', () => {
    expect(winkelZurHorizontalen({ x: 0, y: 0 }, { x: 1, y: -1 })).toBeCloseTo(45);
    expect(winkelZurHorizontalen({ x: 0, y: 0 }, { x: -1, y: -1 })).toBeCloseTo(45);
  });
  it('Sehne: Kosinussatz', () => {
    expect(sehne(3, 4, 90)).toBeCloseTo(5);
    expect(sehne(400, 400, 180)).toBeCloseTo(800);
  });
  it('Zweigelenk-IK trifft Segmentlängen und wählt die vordere Lösung', () => {
    const w = { x: 0, y: 0 };
    const e = { x: 0, y: 600 };
    const k = zweiGelenk(w, e, 400, 400, 1)!;
    expect(abstand(w, k)).toBeCloseTo(400);
    expect(abstand(k, e)).toBeCloseTo(400);
    expect(k.x).toBeGreaterThan(0);
    expect(zweiGelenk(w, e, 400, 400, -1)!.x).toBeLessThan(0);
    expect(zweiGelenk(w, { x: 0, y: 900 }, 400, 400, 1)).toBeNull();
  });
});
