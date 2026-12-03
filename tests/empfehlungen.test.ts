import { describe, expect, it } from 'vitest';
import {
  empfehlungenBerechnen,
  lenkerhoeheAusRueckenwinkel,
  priorisieren,
  rundeMm,
  sattelhoeheAusKniewinkel,
  winkelAusSehne,
  type Empfehlung
} from '../src/core/empfehlungen';
import { sehne } from '../src/core/geometrie';
import { zieleFuer } from '../src/config/zielbereiche';
import type { Messwert, MetrikId } from '../src/core/types';

const mw = (metrik: MetrikId, wert: number): Messwert => ({ metrik, wert, unsicherheit: 4, konfidenz: 0.9 });
const seg = { oberschenkelMm: 430, unterschenkelMm: 440, rumpfMm: 520, oberarmMm: 320, unterarmMm: 270 };

describe('Umrechnung Winkel → mm über Segmentlängen', () => {
  it('Sattelhöhenänderung bringt den Kniewinkel auf den Sollwert', () => {
    const d = sattelhoeheAusKniewinkel(135, 145, 430, 440);
    expect(d).toBeGreaterThan(0);
    const neu = winkelAusSehne(430, 440, sehne(430, 440, 135) + d);
    expect(neu).toBeCloseTo(145, 6);
  });
  it('hängt von den Segmentlängen ab (nicht pauschal)', () => {
    const kurz = sattelhoeheAusKniewinkel(135, 145, 380, 390);
    const lang = sattelhoeheAusKniewinkel(135, 145, 480, 490);
    expect(lang).toBeGreaterThan(kurz);
  });
  it('Lenkerhöhe aus Rückenwinkel', () => {
    expect(lenkerhoeheAusRueckenwinkel(35, 40, 500)).toBeCloseTo(500 * (Math.sin((40 * Math.PI) / 180) - Math.sin((35 * Math.PI) / 180)));
  });
  it('Rundung', () => {
    expect(rundeMm(5.4)).toBe(5);
    expect(rundeMm(-12.6)).toBe(-15);
    expect(rundeMm(3.4)).toBe(3);
  });
});

describe('Empfehlungen', () => {
  const ziele = zieleFuer('rennrad');
  it('Sattel zu tief → Sattel höher mit Betrag', () => {
    const e = empfehlungenBerechnen({ werte: [mw('knieUT', 133)], ziele, segmente: seg });
    const s = e.find((x) => x.id === 'sattelhoehe')!;
    expect(s.titel).toMatch(/höher/);
    expect(s.betragMm).toBeGreaterThan(5);
    expect(s.schwere).toBe('rot');
  });
  it('Sattel zu hoch → tiefer', () => {
    const e = empfehlungenBerechnen({ werte: [mw('knieUT', 156)], ziele, segmente: seg });
    expect(e.find((x) => x.id === 'sattelhoehe')!.titel).toMatch(/tiefer/);
  });
  it('alles im Bereich → keine Empfehlungen', () => {
    const e = empfehlungenBerechnen({
      werte: [mw('knieUT', 145), mw('knieOT', 75), mw('hueftOT', 55), mw('ruecken', 40), mw('schulter', 90), mw('ellbogen', 158), mw('knielot', 5), mw('fussUT', 15)],
      ziele,
      segmente: seg
    });
    expect(e).toEqual([]);
  });
  it('Knie vor dem Pedal → Sattel nach hinten', () => {
    const e = empfehlungenBerechnen({ werte: [mw('knielot', 45)], ziele, segmente: seg });
    const v = e.find((x) => x.id === 'versatz')!;
    expect(v.titel).toMatch(/hinten/);
    expect(v.betragMm).toBeLessThan(0);
  });
  it('Rücken zu flach → Lenker höher (Spacer mehr)', () => {
    const e = empfehlungenBerechnen({ werte: [mw('ruecken', 25)], ziele, segmente: seg, einstellungen: { spacerMm: 10 } });
    const l = e.find((x) => x.id === 'lenkerhoehe')!;
    expect(l.titel).toMatch(/höher/);
    expect(l.betragMm).toBeGreaterThan(0);
  });
  it('Rücken zu aufrecht → Lenker tiefer', () => {
    const e = empfehlungenBerechnen({ werte: [mw('ruecken', 58)], ziele, segmente: seg });
    expect(e.find((x) => x.id === 'lenkerhoehe')!.titel).toMatch(/tiefer/);
  });
  it('Knie oben zu geschlossen bei guter Streckung → kürzere Kurbel', () => {
    const e = empfehlungenBerechnen({ werte: [mw('knieUT', 145), mw('knieOT', 62)], ziele, segmente: seg, einstellungen: { kurbellaengeMm: 175 } });
    const k = e.find((x) => x.id === 'kurbel')!;
    expect(k.titel).toMatch(/kürzer/);
  });
  it('Schulterwinkel zu groß → Reach kürzer', () => {
    const e = empfehlungenBerechnen({ werte: [mw('schulter', 112)], ziele, segmente: seg, einstellungen: { vorbaulaengeMm: 110 } });
    const r = e.find((x) => x.id === 'reach')!;
    expect(r.titel).toMatch(/kürzer/);
  });
  it('Fully hat eigene Bereiche (Knie 138–148)', () => {
    const f = zieleFuer('mtb_fully');
    expect(empfehlungenBerechnen({ werte: [mw('knieUT', 139)], ziele: f, segmente: seg })).toEqual([]);
    expect(f.hinweise.join(' ')).toMatch(/sag/i);
  });
});

describe('Priorisierung', () => {
  const e = (id: string, kategorie: Empfehlung['kategorie'], schwere: 'rot' | 'gelb' = 'rot', betragMm?: number): Empfehlung => ({ id, kategorie, titel: id, begruendung: '', metriken: [], schwere, betragMm });
  it('Reihenfolge Cleats → Sattelhöhe → Versatz → Neigung → Reach → Cockpit, max. 2', () => {
    const p = priorisieren([e('c', 'cockpit'), e('r', 'reach_ueberhoehung'), e('v', 'versatz'), e('cl', 'cleats'), e('s', 'sattelhoehe', 'rot', 5)]);
    expect(p.jetzt.map((x) => x.id)).toEqual(['cl', 's']);
    expect(p.danach.map((x) => x.id)).toEqual(['v', 'r', 'c']);
  });
  it('große Sattelhöhenänderung wird allein vorgeschlagen', () => {
    const p = priorisieren([e('s', 'sattelhoehe', 'rot', 15), e('v', 'versatz')]);
    expect(p.jetzt.map((x) => x.id)).toEqual(['s']);
  });
  it('rote vor gelben', () => {
    const p = priorisieren([e('cl', 'cleats', 'gelb'), e('r', 'reach_ueberhoehung', 'rot')]);
    expect(p.jetzt[0].id).toBe('r');
  });
});
