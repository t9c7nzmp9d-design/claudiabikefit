// Schärfemaß: Varianz des Laplace-Operators auf einem Graustufenbild.
// Hohe Werte = viele Kanten = scharf; Bewegungsunschärfe senkt den Wert.

export function laplaceVarianz(grau: ArrayLike<number>, breite: number, hoehe: number): number {
  let s = 0;
  let s2 = 0;
  let n = 0;
  for (let y = 1; y < hoehe - 1; y++) {
    for (let x = 1; x < breite - 1; x++) {
      const i = y * breite + x;
      const l = grau[i - breite] + grau[i + breite] + grau[i - 1] + grau[i + 1] - 4 * grau[i];
      s += l;
      s2 += l * l;
      n++;
    }
  }
  if (n === 0) return 0;
  const m = s / n;
  return s2 / n - m * m;
}

/** RGBA → Graustufen (Luma) */
export function zuGrau(rgba: ArrayLike<number>, pixel: number): Float32Array {
  const g = new Float32Array(pixel);
  for (let i = 0; i < pixel; i++) g[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  return g;
}
