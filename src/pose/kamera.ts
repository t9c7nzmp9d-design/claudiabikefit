// Kamera, Aufnahme und Gerätelage.
import { lageAusSchwerkraft, type Lage } from '../core/lage';

export function kameraVerfuegbar(): boolean {
  return !!navigator.mediaDevices?.getUserMedia && window.isSecureContext;
}

export async function starteKamera(rueckseite = true, hoheBildrate = false): Promise<MediaStream> {
  if (!kameraVerfuegbar()) throw new Error('Kamera nicht verfügbar. Die Kamera benötigt HTTPS (oder localhost).');
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: rueckseite ? 'environment' : 'user',
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      frameRate: hoheBildrate ? { ideal: 120 } : { ideal: 30 }
    }
  });
}

export function stoppeKamera(s?: MediaStream | null): void {
  s?.getTracks().forEach((t) => t.stop());
}

export function aufnahmeFormat(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  for (const t of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return '';
}

export class Aufnahme {
  private rec?: MediaRecorder;
  private teile: Blob[] = [];
  start(stream: MediaStream): void {
    const typ = aufnahmeFormat();
    this.teile = [];
    this.rec = new MediaRecorder(stream, typ ? { mimeType: typ, videoBitsPerSecond: 12_000_000 } : undefined);
    this.rec.ondataavailable = (e) => e.data.size && this.teile.push(e.data);
    this.rec.start(250);
  }
  stopp(): Promise<Blob> {
    return new Promise((resolve) => {
      if (!this.rec) return resolve(new Blob());
      this.rec.onstop = () => resolve(new Blob(this.teile, { type: this.rec?.mimeType || 'video/mp4' }));
      this.rec.stop();
    });
  }
  get aktiv(): boolean {
    return this.rec?.state === 'recording';
  }
}

type MitBerechtigung = { requestPermission?: () => Promise<'granted' | 'denied'> };

/** iOS verlangt eine Freigabe per Nutzeraktion. */
export async function lageFreigeben(): Promise<boolean> {
  const dm = globalThis.DeviceMotionEvent as unknown as MitBerechtigung | undefined;
  if (dm?.requestPermission) {
    try {
      return (await dm.requestPermission()) === 'granted';
    } catch {
      return false;
    }
  }
  return 'DeviceMotionEvent' in globalThis;
}

/** Abonniert die Gerätelage; liefert Abmeldefunktion. */
export function beobachteLage(cb: (l: Lage) => void): () => void {
  let geglaettet: [number, number, number] | undefined;
  const h = (e: DeviceMotionEvent) => {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x === null || g.y === null || g.z === null) return;
    const neu: [number, number, number] = [g.x, g.y, g.z];
    geglaettet = geglaettet ? (geglaettet.map((v, i) => v * 0.8 + neu[i] * 0.2) as [number, number, number]) : neu;
    cb(lageAusSchwerkraft(...geglaettet));
  };
  window.addEventListener('devicemotion', h);
  return () => window.removeEventListener('devicemotion', h);
}

/** Bilddatei laden (EXIF-Ausrichtung berücksichtigt der Browser bei createImageBitmap/IMG). */
export function ladeBild(datei: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(datei);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Bild konnte nicht geladen werden.'));
    img.src = url;
  });
}

/** Bild auf maximale Kantenlänge skalieren und als Canvas/DataURL liefern. */
export function bildNormieren(img: HTMLImageElement | HTMLVideoElement, maxKante = 1600): { canvas: HTMLCanvasElement; dataUrl: string } {
  const w = img instanceof HTMLVideoElement ? img.videoWidth : img.naturalWidth;
  const h = img instanceof HTMLVideoElement ? img.videoHeight : img.naturalHeight;
  const s = Math.min(1, maxKante / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * s);
  c.height = Math.round(h * s);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return { canvas: c, dataUrl: c.toDataURL('image/jpeg', 0.88) };
}
