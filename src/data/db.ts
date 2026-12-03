// Lokale Speicherung in IndexedDB. Nichts verlässt das Gerät.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Einstellungen, Koerpermasse, Messung, Rad } from '../core/types';

export interface AppEinstellungen {
  koerper: Koerpermasse;
  /** Videos zusätzlich zu den Messwerten speichern (Standard: nein) */
  videosSpeichern: boolean;
  modell: 'lite' | 'full' | 'heavy';
  theme: 'auto' | 'dunkel' | 'hell';
  aktivesRadId?: string;
}

export const STANDARD_EINSTELLUNGEN: AppEinstellungen = {
  koerper: {},
  videosSpeichern: false,
  modell: 'full',
  theme: 'auto'
};

interface BikeFitDB extends DBSchema {
  raeder: { key: string; value: Rad };
  messungen: { key: string; value: Messung; indexes: { radId: string } };
  videos: { key: string; value: { id: string; blob: Blob; typ: string; datum: string } };
  app: { key: string; value: AppEinstellungen };
}

let dbPromise: Promise<IDBPDatabase<BikeFitDB>> | undefined;

export function db(): Promise<IDBPDatabase<BikeFitDB>> {
  dbPromise ??= openDB<BikeFitDB>('bikefit', 1, {
    upgrade(d) {
      d.createObjectStore('raeder', { keyPath: 'id' });
      const m = d.createObjectStore('messungen', { keyPath: 'id' });
      m.createIndex('radId', 'radId');
      d.createObjectStore('videos', { keyPath: 'id' });
      d.createObjectStore('app');
    }
  });
  return dbPromise;
}

/** Nur für Tests */
export function _dbZuruecksetzen(): void {
  dbPromise = undefined;
}

export function neueId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------------- App-Einstellungen ----------------
export async function ladeApp(): Promise<AppEinstellungen> {
  const a = await (await db()).get('app', 'app');
  return { ...STANDARD_EINSTELLUNGEN, ...a, koerper: { ...a?.koerper } };
}

export async function speichereApp(a: AppEinstellungen): Promise<void> {
  await (await db()).put('app', a, 'app');
}

// ---------------- Räder ----------------
export async function alleRaeder(): Promise<Rad[]> {
  const r = await (await db()).getAll('raeder');
  return r.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

export async function holeRad(id: string): Promise<Rad | undefined> {
  return (await db()).get('raeder', id);
}

export function neuesRad(teil: Partial<Rad> & Pick<Rad, 'name' | 'typ'>): Rad {
  const jetzt = new Date().toISOString();
  return { id: neueId(), einstellungen: {}, historie: [], erstellt: jetzt, geaendert: jetzt, ...teil };
}

function gleich(a: Einstellungen, b: Einstellungen): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Einstellungen>;
  for (const k of keys) if ((a[k] ?? '') !== (b[k] ?? '')) return false;
  return true;
}

/**
 * Speichert ein Rad. Haben sich die Einstellungen geändert, wird der neue
 * Stand mit Datum in die Historie geschrieben (nachvollziehbar und umkehrbar).
 */
export async function speichereRad(rad: Rad, kommentar?: string): Promise<Rad> {
  const d = await db();
  const jetzt = new Date().toISOString();
  const neu: Rad = { ...rad, geaendert: jetzt, historie: [...rad.historie] };
  const letzter = neu.historie[neu.historie.length - 1]?.einstellungen;
  if (!letzter || !gleich(letzter, neu.einstellungen)) {
    neu.historie.push({ id: neueId(), datum: jetzt, einstellungen: { ...neu.einstellungen }, kommentar });
  }
  await d.put('raeder', neu);
  return neu;
}

/** Stellt einen früheren Stand wieder her (erzeugt dabei einen neuen Historieneintrag). */
export async function stelleWiederHer(rad: Rad, eintragId: string): Promise<Rad> {
  const e = rad.historie.find((h) => h.id === eintragId);
  if (!e) return rad;
  return speichereRad({ ...rad, einstellungen: { ...e.einstellungen } }, `Wiederhergestellt: Stand vom ${new Date(e.datum).toLocaleString('de-DE')}`);
}

export async function loescheRad(id: string): Promise<void> {
  const d = await db();
  const ms = await d.getAllFromIndex('messungen', 'radId', id);
  const tx = d.transaction(['raeder', 'messungen', 'videos'], 'readwrite');
  await tx.objectStore('raeder').delete(id);
  for (const m of ms) {
    await tx.objectStore('messungen').delete(m.id);
    if (m.videoId) await tx.objectStore('videos').delete(m.videoId);
  }
  await tx.done;
}

// ---------------- Messungen ----------------
export async function messungenFuerRad(radId: string): Promise<Messung[]> {
  const m = await (await db()).getAllFromIndex('messungen', 'radId', radId);
  return m.sort((a, b) => b.datum.localeCompare(a.datum));
}

export async function alleMessungen(): Promise<Messung[]> {
  return (await db()).getAll('messungen');
}

export async function holeMessung(id: string): Promise<Messung | undefined> {
  return (await db()).get('messungen', id);
}

export async function speichereMessung(m: Messung): Promise<void> {
  await (await db()).put('messungen', m);
}

export async function loescheMessung(id: string): Promise<void> {
  const d = await db();
  const m = await d.get('messungen', id);
  if (m?.videoId) await d.delete('videos', m.videoId);
  await d.delete('messungen', id);
}

// ---------------- Videos (optional) ----------------
export async function speichereVideo(blob: Blob): Promise<string> {
  const id = neueId();
  await (await db()).put('videos', { id, blob, typ: blob.type, datum: new Date().toISOString() });
  return id;
}

export async function holeVideo(id: string): Promise<Blob | undefined> {
  return (await (await db()).get('videos', id))?.blob;
}
