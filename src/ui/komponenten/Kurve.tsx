// Kniewinkel über den Kurbelzyklus (Mittelwert ± Streuung) als SVG.
import type { KniewinkelKurve } from '../../core/types';
import type { Bereich } from '../../config/zielbereiche';

export function Kurve({ k, ut, ot }: { k: KniewinkelKurve; ut: Bereich; ot: Bereich }) {
  const B = 600;
  const H = 260;
  const pad = { l: 44, r: 12, t: 12, b: 34 };
  const wMin = Math.min(60, ...k.mittel.map((m, i) => m - k.sd[i])) - 5;
  const wMax = Math.max(160, ...k.mittel.map((m, i) => m + k.sd[i])) + 5;
  const x = (ph: number) => pad.l + (ph / 360) * (B - pad.l - pad.r);
  const y = (w: number) => pad.t + (1 - (w - wMin) / (wMax - wMin)) * (H - pad.t - pad.b);
  const pts = k.phase.map((p, i) => [p, k.mittel[i]] as const);
  // Kurve schließen (360° = 0°)
  const geschlossen = [...pts, [360, k.mittel[0]] as const];
  const oben = [...k.phase.map((p, i) => [p, k.mittel[i] + k.sd[i]] as const), [360, k.mittel[0] + k.sd[0]] as const];
  const unten = [...k.phase.map((p, i) => [p, k.mittel[i] - k.sd[i]] as const), [360, k.mittel[0] - k.sd[0]] as const];
  const pfad = (a: readonly (readonly [number, number])[]) => a.map(([p, w], i) => `${i ? 'L' : 'M'}${x(p).toFixed(1)},${y(w).toFixed(1)}`).join(' ');
  const band = `${pfad(oben)} ${unten
    .slice()
    .reverse()
    .map(([p, w]) => `L${x(p).toFixed(1)},${y(w).toFixed(1)}`)
    .join(' ')} Z`;
  const bandRect = (b: Bereich, farbe: string) => {
    const lo = b.min ?? wMin;
    const hi = b.max ?? wMax;
    return <rect x={pad.l} width={B - pad.l - pad.r} y={y(Math.min(hi, wMax))} height={Math.max(0, y(Math.max(lo, wMin)) - y(Math.min(hi, wMax)))} fill={farbe} />;
  };
  const ticks = [];
  for (let w = Math.ceil(wMin / 20) * 20; w <= wMax; w += 20) ticks.push(w);
  return (
    <svg class="kurve" viewBox={`0 0 ${B} ${H}`} role="img" aria-label="Kniewinkel über den Kurbelzyklus">
      {bandRect(ut, 'rgba(34,197,94,0.12)')}
      {bandRect({ ...ot, max: ot.max ?? (ot.min ?? 70) + 10 }, 'rgba(56,189,248,0.10)')}
      {ticks.map((w) => (
        <g>
          <line x1={pad.l} x2={B - pad.r} y1={y(w)} y2={y(w)} stroke="currentColor" opacity="0.12" />
          <text x={pad.l - 6} y={y(w) + 4} text-anchor="end" font-size="11" fill="currentColor" opacity="0.7">
            {w}°
          </text>
        </g>
      ))}
      {[0, 90, 180, 270, 360].map((p) => (
        <text x={x(p)} y={H - 12} text-anchor="middle" font-size="11" fill="currentColor" opacity="0.7">
          {p === 0 ? 'OT' : p === 180 ? 'UT' : p === 360 ? 'OT' : `${p}°`}
        </text>
      ))}
      <path d={band} fill="rgba(56,189,248,0.25)" />
      <path d={pfad(geschlossen)} fill="none" stroke="#38bdf8" stroke-width="2.5" />
    </svg>
  );
}
