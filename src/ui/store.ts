// Minimaler globaler Zustand (App-Einstellungen, Räder) mit Preact-Hooks.
import { useEffect, useState } from 'preact/hooks';
import type { Rad } from '../core/types';
import { alleRaeder, ladeApp, speichereApp, STANDARD_EINSTELLUNGEN, type AppEinstellungen } from '../data/db';

interface Zustand {
  app: AppEinstellungen;
  raeder: Rad[];
  geladen: boolean;
}

let zustand: Zustand = { app: STANDARD_EINSTELLUNGEN, raeder: [], geladen: false };
const hoerer = new Set<() => void>();

function melden() {
  hoerer.forEach((h) => h());
}

export async function neuLaden(): Promise<void> {
  const [app, raeder] = await Promise.all([ladeApp(), alleRaeder()]);
  if (!app.aktivesRadId || !raeder.some((r) => r.id === app.aktivesRadId)) app.aktivesRadId = raeder[0]?.id;
  zustand = { app, raeder, geladen: true };
  anwendenTheme(app.theme);
  melden();
}

export async function setzeApp(teil: Partial<AppEinstellungen>): Promise<void> {
  const app = { ...zustand.app, ...teil };
  zustand = { ...zustand, app };
  anwendenTheme(app.theme);
  melden();
  await speichereApp(app);
}

export function useZustand(): Zustand & { aktivesRad?: Rad } {
  const [, setZ] = useState(0);
  useEffect(() => {
    const h = () => setZ((x) => x + 1);
    hoerer.add(h);
    return () => void hoerer.delete(h);
  }, []);
  return { ...zustand, aktivesRad: zustand.raeder.find((r) => r.id === zustand.app.aktivesRadId) };
}

function anwendenTheme(t: AppEinstellungen['theme']) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = t;
}

// ---------------- Router (Hash) ----------------
export function useRoute(): { pfad: string[]; query: URLSearchParams } {
  const lese = () => {
    const h = location.hash.replace(/^#\/?/, '');
    const [p, q] = h.split('?');
    return { pfad: p.split('/').filter(Boolean), query: new URLSearchParams(q ?? '') };
  };
  const [r, setR] = useState(lese);
  useEffect(() => {
    const h = () => {
      setR(lese());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  return r;
}

export function gehe(pfad: string): void {
  location.hash = pfad.startsWith('#') ? pfad : `#/${pfad.replace(/^\//, '')}`;
}

// ---------------- Formatierung ----------------
export function zahl(x: number | undefined, nachkomma = 0): string {
  if (x === undefined || !Number.isFinite(x)) return '–';
  return x.toLocaleString('de-DE', { minimumFractionDigits: nachkomma, maximumFractionDigits: nachkomma });
}

export function datum(iso: string): string {
  return new Date(iso).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
}
