// Export/Import aller Daten als JSON (ohne Videos).
import type { Messung, Rad } from '../core/types';
import { alleMessungen, alleRaeder, db, ladeApp, speichereApp, type AppEinstellungen } from './db';

export const EXPORT_VERSION = 1;

export interface ExportDatei {
  app: 'bikefit';
  version: number;
  exportiert: string;
  einstellungen: AppEinstellungen;
  raeder: Rad[];
  messungen: Messung[];
}

export async function exportieren(opt: { mitBildern: boolean } = { mitBildern: true }): Promise<ExportDatei> {
  const messungen = await alleMessungen();
  return {
    app: 'bikefit',
    version: EXPORT_VERSION,
    exportiert: new Date().toISOString(),
    einstellungen: await ladeApp(),
    raeder: await alleRaeder(),
    messungen: messungen.map((m) => ({ ...m, videoId: undefined, bilder: opt.mitBildern ? m.bilder : [] }))
  };
}

export function pruefeExport(x: unknown): ExportDatei {
  const d = x as Partial<ExportDatei>;
  if (!d || d.app !== 'bikefit' || typeof d.version !== 'number') throw new Error('Keine BikeFit-Exportdatei.');
  if (d.version > EXPORT_VERSION) throw new Error('Die Datei stammt aus einer neueren App-Version.');
  if (!Array.isArray(d.raeder) || !Array.isArray(d.messungen)) throw new Error('Datei ist unvollständig.');
  for (const r of d.raeder) if (!r.id || !r.name || !r.typ) throw new Error('Ungültiger Radeintrag.');
  for (const m of d.messungen) if (!m.id || !m.radId || !Array.isArray(m.werte)) throw new Error('Ungültiger Messungseintrag.');
  return d as ExportDatei;
}

/** Importiert Daten. „ersetzen" löscht vorher alles, „ergaenzen" überschreibt nur gleiche IDs. */
export async function importieren(datei: ExportDatei, modus: 'ersetzen' | 'ergaenzen'): Promise<{ raeder: number; messungen: number }> {
  const d = await db();
  const tx = d.transaction(['raeder', 'messungen', 'videos'], 'readwrite');
  if (modus === 'ersetzen') {
    await tx.objectStore('raeder').clear();
    await tx.objectStore('messungen').clear();
    await tx.objectStore('videos').clear();
  }
  for (const r of datei.raeder) await tx.objectStore('raeder').put(r);
  for (const m of datei.messungen) await tx.objectStore('messungen').put({ ...m, videoId: undefined });
  await tx.done;
  if (modus === 'ersetzen' && datei.einstellungen) await speichereApp(datei.einstellungen);
  return { raeder: datei.raeder.length, messungen: datei.messungen.length };
}
