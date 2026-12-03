import { describe, expect, it } from 'vitest';
import { fotosAuswerten } from '../src/core/auswertung';
import { konstruierePose } from './synthetisch';
import { empfehlungenBerechnen, priorisieren } from '../src/core/empfehlungen';
import { zieleFuer } from '../src/config/zielbereiche';

const basis = { knie: 145, ruecken: 40, hueft: 60, schulter: 90, ellbogen: 158 };

describe('Foto-Auswertung (Modus B) Ende-zu-Ende', () => {
  it('vier Positionen → alle Metriken', () => {
    const ut = konstruierePose({ ...basis, knie: 134 });
    const ot = konstruierePose({ ...basis, knie: 72, hueft: 48 });
    const drei = { ...konstruierePose(basis), pedal: { x: 0, y: 900, sichtbarkeit: 1 } };
    drei.pedal.x = drei.knie!.x - 15; // Knie 15 px vor Pedal
    const griff = konstruierePose({ ...basis, ruecken: 28 });
    const a = fotosAuswerten(
      [
        { position: 'ut', pose: ut },
        { position: 'drei_uhr', pose: drei },
        { position: 'ot', pose: ot },
        { position: 'griff', pose: griff }
      ],
      { mmProPx: 2 }
    );
    const w = Object.fromEntries(a.werte.map((x) => [x.metrik, x.wert]));
    expect(w.knieUT).toBeCloseTo(134, 4);
    expect(w.knieOT).toBeCloseTo(72, 4);
    expect(w.hueftOT).toBeCloseTo(48, 4);
    expect(w.ruecken).toBeCloseTo(28, 4);
    expect(w.knielot).toBeCloseTo(30, 4);
    expect(a.segmente.geschaetzt).toBeUndefined();
    expect(a.segmente.oberschenkelMm).toBeCloseTo(400);

    const e = empfehlungenBerechnen({ werte: a.werte, ziele: zieleFuer('rennrad'), segmente: a.segmente, armWinkelGrad: a.armWinkelGrad });
    const p = priorisieren(e);
    // Sattel zu tief ist das wichtigste Thema
    expect(p.jetzt[0].id).toBe('sattelhoehe');
    expect(p.jetzt.length).toBeLessThanOrEqual(2);
    expect(e.some((x) => x.id === 'lenkerhoehe')).toBe(true);
  });

  it('ohne Kalibrierung: Knielot aus Körpergröße geschätzt und als unsicherer markiert', () => {
    const drei = { ...konstruierePose(basis) };
    drei.pedal = { x: drei.knie!.x - 15, y: 900, sichtbarkeit: 1 };
    const a = fotosAuswerten([{ position: 'drei_uhr', pose: drei }], { koerpergroesseCm: 180 });
    const lot = a.werte.find((x) => x.metrik === 'knielot')!;
    expect(a.massstabGeschaetzt).toBe(true);
    expect(lot.unsicherheit).toBeGreaterThan(10);
    expect(a.segmente.geschaetzt).toBe(true);
  });
});
