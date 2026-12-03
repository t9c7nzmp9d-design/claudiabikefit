import { describe, expect, it } from 'vitest';
import { ampel, bereichText, zielwert, zusammenfassen } from '../src/core/bewertung';

describe('Bewertung', () => {
  const b = { min: 140, max: 150, toleranz: 3 };
  it('Ampel grün/gelb/rot/grau', () => {
    expect(ampel(145, b)).toBe('gruen');
    expect(ampel(140, b)).toBe('gruen');
    expect(ampel(138, b)).toBe('gelb');
    expect(ampel(153, b)).toBe('gelb');
    expect(ampel(135, b)).toBe('rot');
    expect(ampel(undefined, b)).toBe('grau');
    expect(ampel(80, { min: 70, toleranz: 3 })).toBe('gruen');
  });
  it('Zielwert liegt innerhalb des Bereichs', () => {
    expect(zielwert(135, b)).toBeGreaterThan(140);
    expect(zielwert(155, b)).toBeLessThan(150);
    expect(zielwert(145, b)).toBe(145);
    expect(zielwert(65, { min: 70, toleranz: 3 })).toBe(72);
  });
  it('Bereichstext', () => {
    expect(bereichText(b, '°')).toBe('140–150 °');
    expect(bereichText({ min: 70, toleranz: 3 }, '°')).toBe('≥ 70 °');
  });
  it('Zusammenfassen: Mittelwert, Streuung, Unsicherheit ≥ 2D-Grundwert', () => {
    const m = zusammenfassen('knieUT', [142, 144, 146, 144, 144].map((wert) => ({ metrik: 'knieUT' as const, wert, sichtbarkeit: 0.9 })))!;
    expect(m.wert).toBeCloseTo(144);
    expect(m.streuung).toBeCloseTo(Math.sqrt(2));
    expect(m.n).toBe(5);
    expect(m.unsicherheit).toBeGreaterThanOrEqual(4);
    expect(m.konfidenz).toBeGreaterThan(0.5);
    expect(m.konfidenz).toBeLessThanOrEqual(1);
  });
  it('Zusammenfassen entfernt Ausreißer', () => {
    const m = zusammenfassen('knieUT', [144, 145, 144, 146, 145, 100].map((wert) => ({ metrik: 'knieUT' as const, wert, sichtbarkeit: 1 })))!;
    expect(m.wert).toBeGreaterThan(143);
    expect(m.n).toBe(5);
  });
  it('Hohe Streuung senkt die Konfidenz', () => {
    const r = (w: number[]) => zusammenfassen('knieUT', w.map((wert) => ({ metrik: 'knieUT' as const, wert, sichtbarkeit: 0.9 })))!.konfidenz;
    expect(r([135, 150, 140, 155, 145])).toBeLessThan(r([144, 145, 144, 146, 145]));
  });
});
