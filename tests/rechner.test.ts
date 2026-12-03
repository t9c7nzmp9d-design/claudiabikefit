import { describe, expect, it } from 'vitest';
import { beweglichkeitAusFingerBoden, empfohleneKurbel, istSollVergleich, lenkerbreite, rahmengroesse, sattelhoehen, sollwerte } from '../src/core/rechner';
import { zieleFuer } from '../src/config/zielbereiche';

const rr = zieleFuer('rennrad');

describe('Rechner (Modus A)', () => {
  it('LeMond und Hamley bei Referenzkurbel/-stack', () => {
    const r = sattelhoehen(85, 170, 20, rr);
    const lemond = r.formeln.find((f) => f.name === 'LeMond')!;
    const hamley = r.formeln.find((f) => f.name.startsWith('Hamley'))!;
    expect(lemond.sattelhoeheMm).toBeCloseTo(0.883 * 850);
    expect(hamley.sattelhoeheMm).toBeCloseTo(1.09 * 850 - 170);
  });
  it('kürzere Kurbel → höherer Sattel, mehr Stack → höherer Sattel', () => {
    const a = sattelhoehen(85, 170, 20, rr).formeln[0].sattelhoeheMm;
    expect(sattelhoehen(85, 165, 20, rr).formeln[0].sattelhoeheMm).toBeCloseTo(a + 5);
    expect(sattelhoehen(85, 170, 25, rr).formeln[0].sattelhoeheMm).toBeCloseTo(a + 5);
    // Hamley: Kurbel direkt enthalten
    expect(sattelhoehen(85, 165, 20, rr).formeln[1].sattelhoeheMm).toBeCloseTo(1.09 * 850 - 165);
  });
  it('MTB-Korrektur tiefer', () => {
    const mtb = zieleFuer('mtb_hardtail');
    expect(sattelhoehen(85, 170, 20, mtb).formeln[0].sattelhoeheMm).toBeLessThan(sattelhoehen(85, 170, 20, rr).formeln[0].sattelhoeheMm);
  });
  it('Kurbellänge nach Schrittlänge', () => {
    expect(empfohleneKurbel(72)).toBe(165);
    expect(empfohleneKurbel(83)).toBe(170);
    expect(empfohleneKurbel(92)).toBe(175);
  });
  it('Rahmengröße cm/Zoll', () => {
    expect(rahmengroesse(85, rr)).toMatchObject({ wert: 57, einheit: 'cm' });
    expect(rahmengroesse(85, zieleFuer('mtb_fully')).einheit).toBe('zoll');
  });
  it('Lenkerbreite', () => {
    expect(lenkerbreite({ schulterbreiteCm: 40 }, rr)).toEqual([400, 420]);
    const m = lenkerbreite({ groesseCm: 185 }, zieleFuer('mtb_hardtail'))!;
    expect(m[0]).toBeGreaterThanOrEqual(700);
  });
  it('Beweglichkeit aus Finger-Boden-Abstand', () => {
    expect(beweglichkeitAusFingerBoden(-3)).toBe('gut');
    expect(beweglichkeitAusFingerBoden(10)).toBe('mittel');
    expect(beweglichkeitAusFingerBoden(25)).toBe('gering');
  });
  it('Ist/Soll: zu tiefer Sattel und zu viel Überhöhung', () => {
    const k = { groesseCm: 180, schrittlaengeCm: 85, armlaengeCm: 62, schulterbreiteCm: 42, beweglichkeit: 'gering' as const };
    const s = sollwerte(k, { kurbellaengeMm: 172.5 }, rr);
    expect(s.sattelhoeheMm).toBeGreaterThan(700);
    const e = istSollVergleich({ sattelhoeheMm: 700, ueberhoehungMm: 100, kurbellaengeMm: 172.5 }, s);
    expect(e.find((x) => x.id === 'a-sattelhoehe')!.titel).toMatch(/höher/);
    expect(e.find((x) => x.id === 'a-ueberhoehung')!.titel).toMatch(/höher/);
  });
});
