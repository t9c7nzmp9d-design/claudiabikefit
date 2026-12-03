// Overlay-Zeichnung auf Canvas (Live/Video): Skelett, Winkel, Ampelfarben, Senklot.
import type { Ampel, Pose } from '../core/types';
import { SKELETT } from '../core/mapping';
import { innenwinkel } from '../core/geometrie';
import { pedalachse } from '../core/metriken';

export const AMPEL_FARBE: Record<Ampel, string> = {
  gruen: '#22c55e',
  gelb: '#eab308',
  rot: '#ef4444',
  grau: '#94a3b8'
};

export interface WinkelLabel {
  bei: keyof Pose;
  text: string;
  ampel: Ampel;
}

export function zeichnePose(ctx: CanvasRenderingContext2D, pose: Pose, opt: { skala?: number; labels?: WinkelLabel[]; senklot?: boolean; linienbreite?: number } = {}): void {
  const s = opt.skala ?? 1;
  const lw = (opt.linienbreite ?? 4) * Math.max(1, ctx.canvas.width / 1200);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = 'rgba(56,189,248,0.95)';
  for (const [a, b] of SKELETT) {
    const p = pose[a];
    const q = pose[b];
    if (!p || !q) continue;
    ctx.beginPath();
    ctx.moveTo(p.x * s, p.y * s);
    ctx.lineTo(q.x * s, q.y * s);
    ctx.stroke();
  }
  if (opt.senklot && pose.knie) {
    const ped = pedalachse(pose);
    ctx.setLineDash([lw * 2, lw * 2]);
    ctx.strokeStyle = 'rgba(250,204,21,0.95)';
    ctx.lineWidth = lw * 0.6;
    ctx.beginPath();
    ctx.moveTo(pose.knie.x * s, pose.knie.y * s);
    ctx.lineTo(pose.knie.x * s, (ped ? ped.y + 40 : pose.knie.y + 400) * s);
    ctx.stroke();
    ctx.setLineDash([]);
    if (ped) {
      ctx.fillStyle = 'rgba(250,204,21,0.95)';
      ctx.beginPath();
      ctx.arc(ped.x * s, ped.y * s, lw * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const p of Object.values(pose)) {
    if (!p) continue;
    ctx.fillStyle = p.sichtbarkeit < 0.5 ? 'rgba(239,68,68,0.9)' : 'white';
    ctx.beginPath();
    ctx.arc(p.x * s, p.y * s, lw * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const fs = Math.round(16 * Math.max(1, ctx.canvas.width / 900));
  ctx.font = `600 ${fs}px system-ui, sans-serif`;
  for (const l of opt.labels ?? []) {
    const p = pose[l.bei];
    if (!p) continue;
    const x = p.x * s + fs * 0.6;
    const y = p.y * s - fs * 0.6;
    const w = ctx.measureText(l.text).width + fs * 0.6;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(x - fs * 0.3, y - fs, w, fs * 1.35);
    ctx.fillStyle = AMPEL_FARBE[l.ampel];
    ctx.fillText(l.text, x, y);
  }
  ctx.restore();
}

/** Aktuelle Live-Winkel für Labels */
export function liveWinkel(p: Pose): Partial<Record<'knie' | 'huefte' | 'schulter' | 'ellbogen', number>> {
  const w: Partial<Record<'knie' | 'huefte' | 'schulter' | 'ellbogen', number>> = {};
  if (p.huefte && p.knie && p.knoechel) w.knie = innenwinkel(p.huefte, p.knie, p.knoechel);
  if (p.schulter && p.huefte && p.knie) w.huefte = innenwinkel(p.schulter, p.huefte, p.knie);
  if (p.huefte && p.schulter && p.ellbogen) w.schulter = innenwinkel(p.huefte, p.schulter, p.ellbogen);
  if (p.schulter && p.ellbogen && p.handgelenk) w.ellbogen = innenwinkel(p.schulter, p.ellbogen, p.handgelenk);
  return w;
}
