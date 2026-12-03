import { describe, expect, it } from 'vitest';
import { lageAusOrientierung, lageAusSchwerkraft, lageOk } from '../src/core/lage';

describe('Kamera-Lage aus DeviceOrientation', () => {
  it('hochkant lotrecht', () => {
    const l = lageAusOrientierung(90, 0);
    expect(Math.abs(l.neigung)).toBeLessThan(1e-6);
    expect(Math.abs(l.schraeglage)).toBeLessThan(1e-6);
    expect(l.format).toBe('hoch');
    expect(lageOk(l)).toBe(true);
  });
  it('flach auf dem Tisch = 90° geneigt', () => {
    expect(Math.abs(lageAusOrientierung(0, 0).neigung)).toBeCloseTo(90);
  });
  it('um 5° nach hinten gekippt', () => {
    expect(Math.abs(lageAusOrientierung(85, 0).neigung)).toBeCloseTo(5);
  });
  it('Querformat lotrecht', () => {
    const l = lageAusOrientierung(0, 90);
    expect(l.format).toBe('quer');
    expect(Math.abs(l.neigung)).toBeLessThan(1e-6);
  });
  it('Schräglage im Hochformat', () => {
    const w = (10 * Math.PI) / 180;
    const l = lageAusSchwerkraft(Math.sin(w) * 9.81, Math.cos(w) * 9.81, 0);
    expect(Math.abs(l.schraeglage)).toBeCloseTo(10);
    expect(Math.abs(l.neigung)).toBeLessThan(1e-6);
    // iOS-Vorzeichen (invertiert) liefert dieselben Beträge
    const i = lageAusSchwerkraft(-Math.sin(w) * 9.81, -Math.cos(w) * 9.81, 0);
    expect(Math.abs(i.schraeglage)).toBeCloseTo(10);
    expect(lageOk(l)).toBe(false);
  });
});
