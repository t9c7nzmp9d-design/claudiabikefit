// One-Euro-Filter (Casiez et al. 2012): glättet verrauschte Signale bei
// langsamer Bewegung stark, folgt schnellen Bewegungen mit wenig Verzögerung.

function alpha(dt: number, cutoff: number): number {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
}

export class OneEuroFilter {
  private xPrev?: number;
  private dxPrev = 0;
  private tPrev?: number;

  constructor(
    public minCutoff = 1.0,
    public beta = 0.02,
    public dCutoff = 1.0
  ) {}

  reset(): void {
    this.xPrev = undefined;
    this.tPrev = undefined;
    this.dxPrev = 0;
  }

  /** t in Sekunden */
  filter(x: number, t: number): number {
    if (this.xPrev === undefined || this.tPrev === undefined || t <= this.tPrev) {
      this.xPrev = x;
      this.tPrev = t;
      return x;
    }
    const dt = t - this.tPrev;
    const dx = (x - this.xPrev) / dt;
    const aD = alpha(dt, this.dCutoff);
    const dxHat = aD * dx + (1 - aD) * this.dxPrev;
    const cutoff = this.minCutoff + this.beta * Math.abs(dxHat);
    const a = alpha(dt, cutoff);
    const xHat = a * x + (1 - a) * this.xPrev;
    this.xPrev = xHat;
    this.dxPrev = dxHat;
    this.tPrev = t;
    return xHat;
  }
}

/** Filtert alle Punkte einer Pose koordinatenweise. */
export class PosenFilter<K extends string> {
  private filter = new Map<string, OneEuroFilter>();
  constructor(
    private minCutoff = 1.5,
    private beta = 0.01
  ) {}

  reset(): void {
    this.filter.clear();
  }

  anwenden<T extends { x: number; y: number }>(pose: Partial<Record<K, T>>, t: number): Partial<Record<K, T>> {
    const out: Partial<Record<K, T>> = {};
    for (const k of Object.keys(pose) as K[]) {
      const p = pose[k];
      if (!p) continue;
      out[k] = { ...p, x: this.f(`${k}.x`).filter(p.x, t), y: this.f(`${k}.y`).filter(p.y, t) } as T;
    }
    return out;
  }

  private f(key: string): OneEuroFilter {
    let f = this.filter.get(key);
    if (!f) {
      f = new OneEuroFilter(this.minCutoff, this.beta);
      this.filter.set(key, f);
    }
    return f;
  }
}
