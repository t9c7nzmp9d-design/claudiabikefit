// MediaPipe Pose Landmarker: clientseitig, GPU-Delegate mit CPU-Fallback.
// Die WASM-Dateien liegen lokal (public/mediapipe/wasm). Das Modell wird
// einmalig von Google geladen und im Cache Storage abgelegt – danach offline.
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { RohLandmark } from '../core/mapping';

export type ModellVariante = 'lite' | 'full' | 'heavy';

export const MODELL_URL: Record<ModellVariante, string> = {
  lite: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  full: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
  heavy: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task'
};

const CACHE = 'bikefit-modell';

export async function modellImCache(v: ModellVariante): Promise<boolean> {
  if (!('caches' in globalThis)) return false;
  const c = await caches.open(CACHE);
  return !!(await c.match(MODELL_URL[v]));
}

/** Lädt das Modell (aus dem Cache oder einmalig aus dem Netz) mit Fortschritt 0..1. */
export async function ladeModell(v: ModellVariante, fortschritt?: (p: number) => void): Promise<Uint8Array> {
  const url = MODELL_URL[v];
  const cache = 'caches' in globalThis ? await caches.open(CACHE) : undefined;
  const treffer = await cache?.match(url);
  if (treffer) {
    fortschritt?.(1);
    return new Uint8Array(await treffer.arrayBuffer());
  }
  const res = await fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!res.ok || !res.body) throw new Error(`Modell konnte nicht geladen werden (${res.status}). Internetverbindung für den ersten Start nötig.`);
  const gesamt = Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader();
  const teile: Uint8Array[] = [];
  let geladen = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    teile.push(value);
    geladen += value.length;
    if (gesamt) fortschritt?.(geladen / gesamt);
  }
  const buf = new Uint8Array(geladen);
  let o = 0;
  for (const t of teile) {
    buf.set(t, o);
    o += t.length;
  }
  await cache?.put(url, new Response(buf.slice().buffer, { headers: { 'content-type': 'application/octet-stream' } }));
  fortschritt?.(1);
  return buf;
}

let instanz: { lm: PoseLandmarker; variante: ModellVariante; modus: 'IMAGE' | 'VIDEO'; delegate: 'GPU' | 'CPU' } | undefined;
let ladend: Promise<PoseLandmarker> | undefined;
let letzterTs = 0;

export function aktiverDelegate(): 'GPU' | 'CPU' | undefined {
  return instanz?.delegate;
}

async function erstelle(v: ModellVariante, modus: 'IMAGE' | 'VIDEO', fortschritt?: (p: number) => void): Promise<PoseLandmarker> {
  const wasmPfad = new URL('mediapipe/wasm', new URL(import.meta.env.BASE_URL, document.baseURI)).href;
  const fileset = await FilesetResolver.forVisionTasks(wasmPfad);
  const modell = await ladeModell(v, fortschritt);
  const opts = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetBuffer: modell, delegate },
    runningMode: modus,
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  try {
    const lm = await PoseLandmarker.createFromOptions(fileset, opts('GPU'));
    instanz = { lm, variante: v, modus, delegate: 'GPU' };
    return lm;
  } catch (e) {
    console.warn('GPU-Delegate nicht verfügbar, nutze CPU', e);
    const lm = await PoseLandmarker.createFromOptions(fileset, opts('CPU'));
    instanz = { lm, variante: v, modus, delegate: 'CPU' };
    return lm;
  }
}

/** Liefert einen Landmarker im gewünschten Modus (wird wiederverwendet). */
export async function holeLandmarker(v: ModellVariante, modus: 'IMAGE' | 'VIDEO', fortschritt?: (p: number) => void): Promise<PoseLandmarker> {
  if (ladend) await ladend.catch(() => undefined);
  if (instanz && instanz.variante === v) {
    if (instanz.modus !== modus) {
      await instanz.lm.setOptions({ runningMode: modus });
      instanz.modus = modus;
      letzterTs = 0;
    }
    return instanz.lm;
  }
  instanz?.lm.close();
  instanz = undefined;
  ladend = erstelle(v, modus, fortschritt);
  try {
    return await ladend;
  } finally {
    ladend = undefined;
  }
}

function umwandeln(r: { landmarks: { x: number; y: number; z: number; visibility?: number }[][] }): RohLandmark[] | undefined {
  const l = r.landmarks[0];
  if (!l) return undefined;
  return l.map((p) => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility }));
}

export async function erkenneBild(v: ModellVariante, bild: HTMLImageElement | HTMLCanvasElement | ImageBitmap): Promise<RohLandmark[] | undefined> {
  const lm = await holeLandmarker(v, 'IMAGE');
  return umwandeln(lm.detect(bild));
}

/** Für Video/Live. Zeitstempel (ms) werden streng monoton gehalten. */
export function erkenneFrame(lm: PoseLandmarker, quelle: HTMLVideoElement | HTMLCanvasElement, tsMs: number): RohLandmark[] | undefined {
  const ts = Math.max(tsMs, letzterTs + 1);
  letzterTs = ts;
  return umwandeln(lm.detectForVideo(quelle, ts));
}
