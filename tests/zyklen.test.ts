import { describe, expect, it } from 'vitest';
import { erkenneZyklen, erkenneZyklenAbschnittsweise, schaetzePeriode, werteZyklenAus } from '../src/core/zyklen';
import { simuliereTreten } from './synthetisch';
import { PosenFilter } from '../src/core/oneEuro';

describe('Zykluserkennung über den Fußpunkt', () => {
  it('Periode per Autokorrelation', () => {
    const w = Array.from({ length: 200 }, (_, i) => Math.sin((2 * Math.PI * i) / 25));
    expect(schaetzePeriode(w)).toBeGreaterThanOrEqual(24);
    expect(schaetzePeriode(w)).toBeLessThanOrEqual(26);
  });

  it('erkennt die Anzahl der Zyklen und UT/OT', () => {
    const sim = simuliereTreten({ fps: 30, trittfrequenz: 80, dauer: 6 });
    const z = erkenneZyklen(sim.frames);
    // 8 Umdrehungen in 6 s → 7 vollständige UT→UT-Zyklen
    expect(z.length).toBeGreaterThanOrEqual(6);
    expect(z.length).toBeLessThanOrEqual(7);
    for (const c of z) {
      // UT nahe wahrem Maximum des Kniewinkels (±3 Frames)
      const t = sim.frames[c.ut].t;
      const naechste = Math.min(...sim.utZeiten.map((u) => Math.abs(u - t)));
      expect(naechste).toBeLessThan(3 / 30 + 1e-9);
      expect(c.ot).toBeGreaterThan(c.ut);
    }
  });

  it('Kniewinkel UT/OT als Mittelwert ± Streuung mit Rauschen', () => {
    const sim = simuliereTreten({ fps: 60, trittfrequenz: 85, dauer: 8, rauschen: 2, seed: 7 });
    const f = new PosenFilter();
    const frames = sim.frames.map((x) => ({ t: x.t, pose: f.anwenden(x.pose, x.t) }));
    const a = werteZyklenAus([{ frames, zyklen: erkenneZyklen(frames) }]);
    const ut = a.werte.find((w) => w.metrik === 'knieUT')!;
    const ot = a.werte.find((w) => w.metrik === 'knieOT')!;
    const max = Math.max(...sim.knie);
    const min = Math.min(...sim.knie);
    expect(Math.abs(ut.wert - max)).toBeLessThan(3);
    expect(Math.abs(ot.wert - min)).toBeLessThan(3);
    expect(ut.streuung).toBeDefined();
    expect(ut.n).toBeGreaterThanOrEqual(8);
    expect(a.kurve!.mittel.length).toBe(36);
    // Kurve: bei Phase 0 (OT) minimal, um 180° maximal
    const k = a.kurve!.mittel;
    expect(k[18]).toBeGreaterThan(k[0] + 40);
  });

  it('Zeitlupe (240 fps) funktioniert ebenso', () => {
    const sim = simuliereTreten({ fps: 240, trittfrequenz: 90, dauer: 3 });
    expect(erkenneZyklen(sim.frames).length).toBeGreaterThanOrEqual(3);
  });

  it('Abschnitte mit Lücken (freie Fahrt) werden getrennt ausgewertet', () => {
    const sim = simuliereTreten({ fps: 30, trittfrequenz: 80, dauer: 8 });
    const frames = sim.frames.filter((x) => x.t < 3 || x.t > 5);
    const ab = erkenneZyklenAbschnittsweise(frames);
    expect(ab.length).toBe(2);
    const gesamt = ab.reduce((s, a) => s + a.zyklen.length, 0);
    expect(gesamt).toBeGreaterThanOrEqual(5);
  });
});
