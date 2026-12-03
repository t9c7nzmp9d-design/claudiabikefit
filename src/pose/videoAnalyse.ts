// Offline-Analyse eines Videos (Import oder Aufnahme): Frame für Frame per Seek.
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Pose, Seite } from '../core/types';
import { erkenneSeite, poseAusLandmarks, type RohLandmark } from '../core/mapping';
import { frameQualitaet, type Verwerfgrund } from '../core/qualitaet';
import { laplaceVarianz, zuGrau } from '../core/schaerfe';
import { PosenFilter } from '../core/oneEuro';
import { median } from '../core/statistik';
import type { Frame } from '../core/zyklen';
import { erkenneFrame } from './landmarker';

export interface VideoAnalyseOptionen {
  modus: 'fix' | 'frei';
  /** Analysierte Frames pro Sekunde Videozeit */
  fps: number;
  seite: Seite | 'auto';
  fortschritt?: (p: number, text: string) => void;
  signal?: AbortSignal;
}

export interface VideoAnalyseErgebnis {
  frames: Frame[];
  gesamt: number;
  verworfen: number;
  gruende: Partial<Record<Verwerfgrund, number>>;
  seite: Seite;
  breite: number;
  hoehe: number;
  dauer: number;
}

export async function ladeVideo(url: string): Promise<HTMLVideoElement> {
  const v = await ladeVideoRoh(url);
  if (!Number.isFinite(v.duration)) {
    // MediaRecorder-Aufnahmen (WebM) haben oft keine Dauer in den Metadaten.
    // Trick: ans „Ende" springen, dann berechnet der Browser die Dauer.
    await new Promise<void>((resolve) => {
      const fertig = () => {
        if (!Number.isFinite(v.duration)) return;
        v.removeEventListener('durationchange', fertig);
        v.removeEventListener('timeupdate', fertig);
        resolve();
      };
      v.addEventListener('durationchange', fertig);
      v.addEventListener('timeupdate', fertig);
      v.currentTime = 1e7;
      setTimeout(resolve, 5000);
    });
    await seek(v, 0);
  }
  return v;
}

function ladeVideoRoh(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.crossOrigin = 'anonymous';
    v.src = url;
    v.onloadeddata = () => resolve(v);
    v.onerror = () => reject(new Error('Video konnte nicht geladen werden (Format nicht unterstützt?).'));
    v.load();
  });
}

export function seek(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve) => {
    const fertig = () => {
      v.removeEventListener('seeked', fertig);
      resolve();
    };
    v.addEventListener('seeked', fertig);
    v.currentTime = Math.min(Math.max(0, t), Math.max(0, v.duration - 0.001));
  });
}

/** Momentaufnahme des aktuellen Videoframes als JPEG-DataURL. */
export function standbild(v: HTMLVideoElement | HTMLCanvasElement, maxBreite = 1280): { dataUrl: string; breite: number; hoehe: number } {
  const w = v instanceof HTMLVideoElement ? v.videoWidth : v.width;
  const h = v instanceof HTMLVideoElement ? v.videoHeight : v.height;
  const s = Math.min(1, maxBreite / w);
  const c = document.createElement('canvas');
  c.width = Math.round(w * s);
  c.height = Math.round(h * s);
  c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
  return { dataUrl: c.toDataURL('image/jpeg', 0.85), breite: c.width, hoehe: c.height };
}

/** Schärfe im Bereich der Person (Laplace-Varianz auf verkleinertem Ausschnitt). */
function schaerfe(ctx: CanvasRenderingContext2D, quelle: HTMLCanvasElement, lm: RohLandmark[] | undefined): number | undefined {
  if (!lm) return undefined;
  const xs = lm.map((p) => p.x);
  const ys = lm.map((p) => p.y);
  const x0 = Math.max(0, Math.min(...xs)) * quelle.width;
  const y0 = Math.max(0, Math.min(...ys)) * quelle.height;
  const x1 = Math.min(1, Math.max(...xs)) * quelle.width;
  const y1 = Math.min(1, Math.max(...ys)) * quelle.height;
  const bw = x1 - x0;
  const bh = y1 - y0;
  if (bw < 10 || bh < 10) return undefined;
  const ziel = 160;
  const s = ziel / Math.max(bw, bh);
  const w = Math.max(8, Math.round(bw * s));
  const h = Math.max(8, Math.round(bh * s));
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  ctx.drawImage(quelle, x0, y0, bw, bh, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  return laplaceVarianz(zuGrau(d, w * h), w, h);
}

export async function analysiereVideo(video: HTMLVideoElement, lm: PoseLandmarker, o: VideoAnalyseOptionen): Promise<VideoAnalyseErgebnis> {
  const dauer = video.duration;
  if (!Number.isFinite(dauer) || dauer <= 0) throw new Error('Videolänge unbekannt.');
  // Analyseauflösung begrenzen (Tempo), Seitenverhältnis beibehalten
  const max = 960;
  const s = Math.min(1, max / Math.max(video.videoWidth, video.videoHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(video.videoWidth * s);
  c.height = Math.round(video.videoHeight * s);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const sc = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;

  const roh: { t: number; lm?: RohLandmark[]; schaerfe?: number }[] = [];
  const schritt = 1 / o.fps;
  const n = Math.floor(dauer / schritt);
  for (let i = 0; i <= n; i++) {
    if (o.signal?.aborted) throw new DOMException('Abgebrochen', 'AbortError');
    const t = i * schritt;
    await seek(video, t);
    ctx.drawImage(video, 0, 0, c.width, c.height);
    const l = erkenneFrame(lm, c, t * 1000);
    roh.push({ t, lm: l, schaerfe: o.modus === 'frei' ? schaerfe(sc, c, l) : undefined });
    o.fortschritt?.(i / n, `Frame ${i + 1} / ${n + 1}`);
  }

  // Seite bestimmen (Mehrheit)
  let seite: Seite;
  if (o.seite === 'auto') {
    let links = 0;
    for (const r of roh) if (r.lm) links += erkenneSeite(r.lm) === 'links' ? 1 : -1;
    seite = links >= 0 ? 'links' : 'rechts';
  } else seite = o.seite;

  const medSchaerfe = median(roh.map((r) => r.schaerfe).filter((x): x is number => x !== undefined)) || 1;
  const gruende: Partial<Record<Verwerfgrund, number>> = {};
  const filter = new PosenFilter<keyof Pose & string>();
  const frames: Frame[] = [];
  let abschnitt = 0;
  let vorherGut = false;
  for (const r of roh) {
    let gut = !!r.lm;
    if (o.modus === 'frei') {
      const q = frameQualitaet({ landmarks: r.lm, seite, seitenverhaeltnis: c.width / c.height, schaerfeRelativ: r.schaerfe !== undefined ? r.schaerfe / medSchaerfe : undefined });
      if (q.grund) {
        gut = false;
        gruende[q.grund] = (gruende[q.grund] ?? 0) + 1;
      }
    } else if (!r.lm) gruende.nicht_erkannt = (gruende.nicht_erkannt ?? 0) + 1;
    if (!gut || !r.lm) {
      if (vorherGut) {
        abschnitt++;
        filter.reset();
      }
      vorherGut = false;
      continue;
    }
    vorherGut = true;
    const pose = poseAusLandmarks(r.lm, seite, video.videoWidth, video.videoHeight);
    frames.push({ t: r.t, pose: filter.anwenden(pose, r.t) as Pose, abschnitt });
  }
  return {
    frames,
    gesamt: roh.length,
    verworfen: roh.length - frames.length,
    gruende,
    seite,
    breite: video.videoWidth,
    hoehe: video.videoHeight,
    dauer
  };
}
