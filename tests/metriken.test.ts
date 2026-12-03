import { describe, expect, it } from 'vitest';
import { fahrtrichtung, metrik, metrikenFuerPosition, segmente } from '../src/core/metriken';
import { konstruierePose, spiegeln } from './synthetisch';

const soll = { knie: 145, ruecken: 40, hueft: 60, schulter: 90, ellbogen: 158 };

describe('Metriken aus synthetischen Posen', () => {
  const p = konstruierePose(soll);
  it('liefert exakt die konstruierten Winkel', () => {
    expect(metrik('knieUT', p)!.wert).toBeCloseTo(145, 6);
    expect(metrik('hueftOT', p)!.wert).toBeCloseTo(60, 6);
    expect(metrik('ruecken', p)!.wert).toBeCloseTo(40, 6);
    expect(metrik('schulter', p)!.wert).toBeCloseTo(90, 6);
    expect(metrik('ellbogen', p)!.wert).toBeCloseTo(158, 6);
  });
  it('gespiegelt (Fahrer nach links) gleiche Winkel', () => {
    const g = spiegeln(p);
    expect(fahrtrichtung(p)).toBe(1);
    expect(fahrtrichtung(g)).toBe(-1);
    for (const id of ['knieUT', 'hueftOT', 'ruecken', 'schulter', 'ellbogen'] as const) {
      expect(metrik(id, g)!.wert).toBeCloseTo(metrik(id, p)!.wert, 6);
    }
  });
  it.each([135, 140, 150, 155])('Kniewinkel %d° wird erkannt', (k) => {
    expect(metrik('knieUT', konstruierePose({ ...soll, knie: k }))!.wert).toBeCloseTo(k, 6);
  });
  it('Knielot: Vorzeichen und Maßstab, auch gespiegelt', () => {
    const q = { ...p, knie: { x: 600, y: 400, sichtbarkeit: 1 }, pedal: { x: 590, y: 700, sichtbarkeit: 1 } };
    expect(metrik('knielot', q, 2)!.wert).toBeCloseTo(20);
    const g = spiegeln(q);
    expect(metrik('knielot', g, 2)!.wert).toBeCloseTo(20);
    expect(metrik('knielot', q)).toBeUndefined(); // ohne Maßstab kein mm-Wert
  });
  it('Fußwinkel positiv bei abgesenkter Fußspitze', () => {
    const w = metrik('fussUT', p)!.wert;
    expect(w).toBeGreaterThan(0);
  });
  it('fehlende Punkte → keine Metrik', () => {
    expect(metrik('knieUT', { huefte: p.huefte, knie: p.knie })).toBeUndefined();
    expect(metrikenFuerPosition('griff', p).map((r) => r.metrik)).toEqual(['ruecken', 'schulter', 'ellbogen']);
  });
  it('Segmentlängen mit Kalibrierung und geschätzt', () => {
    const s = segmente([p], 2);
    expect(s.oberschenkelMm).toBeCloseTo(400);
    expect(s.unterschenkelMm).toBeCloseTo(400);
    const g = segmente([p], undefined, 180);
    expect(g.geschaetzt).toBe(true);
    expect(g.oberschenkelMm).toBeCloseTo(0.245 * 1800);
    // Proportionen bleiben erhalten: Unter- = Oberschenkel (beide 200 px)
    expect(g.unterschenkelMm).toBeCloseTo(g.oberschenkelMm!);
  });
});
