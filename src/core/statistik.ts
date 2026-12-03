export function mittelwert(w: number[]): number {
  if (w.length === 0) return NaN;
  return w.reduce((s, x) => s + x, 0) / w.length;
}

/** Stichproben-Standardabweichung (n−1); 0 bei weniger als 2 Werten. */
export function standardabweichung(w: number[]): number {
  if (w.length < 2) return 0;
  const m = mittelwert(w);
  return Math.sqrt(w.reduce((s, x) => s + (x - m) ** 2, 0) / (w.length - 1));
}

export function median(w: number[]): number {
  if (w.length === 0) return NaN;
  const s = [...w].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Entfernt Ausreißer außerhalb von Median ± k × MAD. */
export function ohneAusreisser(w: number[], k = 3): number[] {
  if (w.length < 4) return w;
  const med = median(w);
  const abw = w.map((x) => Math.abs(x - med));
  // Fallback auf mittlere absolute Abweichung, wenn der MAD 0 ist (viele gleiche Werte)
  const mad = median(abw) * 1.4826 || mittelwert(abw) * 1.2533;
  if (!(mad > 0)) return w;
  return w.filter((x) => Math.abs(x - med) / mad <= k);
}

/** Rundet auf ein Vielfaches von schritt. */
export function runde(x: number, schritt = 1): number {
  return Math.round(x / schritt) * schritt;
}
