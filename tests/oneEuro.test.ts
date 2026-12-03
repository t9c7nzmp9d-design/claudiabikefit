import { describe, expect, it } from 'vitest';
import { OneEuroFilter } from '../src/core/oneEuro';
import { standardabweichung } from '../src/core/statistik';
import { zufall } from './synthetisch';

describe('One-Euro-Filter', () => {
  it('reduziert Rauschen bei ruhendem Signal', () => {
    const r = zufall(3);
    const f = new OneEuroFilter(1, 0.01);
    const roh: number[] = [];
    const gef: number[] = [];
    for (let i = 0; i < 300; i++) {
      const x = 100 + (r() - 0.5) * 10;
      roh.push(x);
      gef.push(f.filter(x, i / 30));
    }
    expect(standardabweichung(gef.slice(30))).toBeLessThan(standardabweichung(roh.slice(30)) / 2);
  });
  it('folgt einem Sprung', () => {
    const f = new OneEuroFilter(1, 0.05);
    let y = 0;
    for (let i = 0; i < 60; i++) y = f.filter(i < 10 ? 0 : 100, i / 30);
    expect(y).toBeGreaterThan(95);
  });
});
