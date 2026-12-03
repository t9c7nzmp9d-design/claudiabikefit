// Bild mit verschiebbaren Punkten (Drag-and-Drop mit Lupe) und manuellem Setzen.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Ampel } from '../../core/types';
import { AMPEL_FARBE } from '../zeichnen';

export interface PunktDef {
  key: string;
  label: string;
  farbe?: string;
}

export interface EditorLabel {
  bei: string;
  text: string;
  ampel: Ampel;
}

interface Props {
  bild: { dataUrl: string; breite: number; hoehe: number };
  punkte: Record<string, { x: number; y: number } | undefined>;
  defs: PunktDef[];
  linien?: [string, string][];
  labels?: EditorLabel[];
  senklot?: { von: string; bis?: string };
  /** Punkt, der beim nächsten Tippen gesetzt wird */
  setzen?: string | null;
  onSetzen?: (key: string, p: { x: number; y: number }) => void;
  onChange: (key: string, p: { x: number; y: number }) => void;
  nurAnsicht?: boolean;
}

const LUPE = 140; // px
const ZOOM = 3;

export function PunktEditor(p: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [skala, setSkala] = useState(1); // Anzeige-px pro Bild-px
  const [ziehen, setZiehen] = useState<{ key: string; cx: number; cy: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSkala(el.clientWidth / p.bild.breite));
    ro.observe(el);
    return () => ro.disconnect();
  }, [p.bild.breite]);

  const zuBild = (e: PointerEvent | MouseEvent) => {
    const r = box.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(p.bild.breite, ((e.clientX - r.left) / r.width) * p.bild.breite)),
      y: Math.max(0, Math.min(p.bild.hoehe, ((e.clientY - r.top) / r.height) * p.bild.hoehe))
    };
  };

  const down = (key: string) => (e: PointerEvent) => {
    if (p.nurAnsicht) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const r = box.current!.getBoundingClientRect();
    setZiehen({ key, cx: e.clientX - r.left, cy: e.clientY - r.top });
  };
  const move = (e: PointerEvent) => {
    if (!ziehen) return;
    e.preventDefault();
    const r = box.current!.getBoundingClientRect();
    setZiehen({ ...ziehen, cx: e.clientX - r.left, cy: e.clientY - r.top });
    p.onChange(ziehen.key, zuBild(e));
  };
  const up = () => setZiehen(null);

  const klick = (e: MouseEvent) => {
    if (p.nurAnsicht || !p.setzen || !p.onSetzen) return;
    p.onSetzen(p.setzen, zuBild(e));
  };

  const r = 1 / skala; // 1 Anzeige-px in Bild-px
  const farbe = (k: string) => p.defs.find((d) => d.key === k)?.farbe ?? '#ffffff';
  const gezogen = ziehen ? p.punkte[ziehen.key] : undefined;

  return (
    <div class="editor" ref={box} style={{ aspectRatio: `${p.bild.breite} / ${p.bild.hoehe}`, cursor: p.setzen ? 'crosshair' : undefined }} onClick={klick}>
      <img src={p.bild.dataUrl} alt="Messbild" draggable={false} />
      <svg viewBox={`0 0 ${p.bild.breite} ${p.bild.hoehe}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {p.linien?.map(([a, b]) => {
          const A = p.punkte[a];
          const B = p.punkte[b];
          return A && B ? <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="rgba(56,189,248,0.95)" stroke-width={3 * r} stroke-linecap="round" /> : null;
        })}
        {p.senklot && p.punkte[p.senklot.von] && (
          <line
            x1={p.punkte[p.senklot.von]!.x}
            y1={p.punkte[p.senklot.von]!.y}
            x2={p.punkte[p.senklot.von]!.x}
            y2={(p.senklot.bis && p.punkte[p.senklot.bis] ? p.punkte[p.senklot.bis]!.y : p.punkte[p.senklot.von]!.y + 400) + 40 * r}
            stroke="#facc15"
            stroke-width={2 * r}
            stroke-dasharray={`${8 * r} ${6 * r}`}
          />
        )}
        {p.labels?.map((l) => {
          const q = p.punkte[l.bei];
          if (!q) return null;
          const fs = 15 * r;
          return (
            <g>
              <rect x={q.x + 10 * r} y={q.y - fs * 1.6} width={fs * 0.62 * l.text.length + 8 * r} height={fs * 1.35} rx={4 * r} fill="rgba(0,0,0,0.7)" />
              <text x={q.x + 14 * r} y={q.y - fs * 0.55} font-size={fs} font-weight="700" fill={AMPEL_FARBE[l.ampel]}>
                {l.text}
              </text>
            </g>
          );
        })}
        {p.defs.map((d) => {
          const q = p.punkte[d.key];
          if (!q) return null;
          return (
            <g key={d.key}>
              <circle cx={q.x} cy={q.y} r={7 * r} fill={farbe(d.key)} stroke="black" stroke-width={1.5 * r} />
              {!p.nurAnsicht && (
                <circle cx={q.x} cy={q.y} r={24 * r} fill="transparent" style={{ touchAction: 'none', cursor: 'grab' }} onPointerDown={down(d.key)} />
              )}
            </g>
          );
        })}
      </svg>
      {ziehen && gezogen && (
        <div
          class="lupe"
          style={{
            width: `${LUPE}px`,
            height: `${LUPE}px`,
            left: `${Math.min(Math.max(0, ziehen.cx - LUPE / 2), (box.current?.clientWidth ?? 0) - LUPE)}px`,
            top: `${ziehen.cy - LUPE - 50 < 0 ? ziehen.cy + 50 : ziehen.cy - LUPE - 50}px`,
            backgroundImage: `url(${p.bild.dataUrl})`,
            backgroundSize: `${p.bild.breite * skala * ZOOM}px ${p.bild.hoehe * skala * ZOOM}px`,
            backgroundPosition: `${-gezogen.x * skala * ZOOM + LUPE / 2}px ${-gezogen.y * skala * ZOOM + LUPE / 2}px`
          }}
        >
          <div class="lupe-kreuz" style={{ borderColor: farbe(ziehen.key) }} />
          <span class="lupe-label">{p.defs.find((d) => d.key === ziehen.key)?.label}</span>
        </div>
      )}
    </div>
  );
}
