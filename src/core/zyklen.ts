// Tretzyklus-Erkennung über den Fußpunkt und Auswertung über mehrere Zyklen.
import type { KniewinkelKurve, Messwert, MetrikId, Pose } from './types';
import { abstand, innenwinkel } from './geometrie';
import { fahrtrichtung, metrik, pedalachse, type Rohwert } from './metriken';
import { zusammenfassen } from './bewertung';
import { mittelwert, standardabweichung } from './statistik';

export interface Frame {
  /** Zeit in Sekunden (Videozeit) */
  t: number;
  pose: Pose;
  /** Optional: zusammenhängender Abschnitt (freie Fahrt: Lücken trennen Abschnitte) */
  abschnitt?: number;
}

export interface Zyklus {
  /** Frame-Indizes */
  ut: number;
  ot: number;
  naechsterUt: number;
  /** Index der Kurbel auf ca. 3 Uhr (Fuß am weitesten vorn) */
  dreiUhr?: number;
}

/** Vertikales Fußsignal relativ zur Hüfte, normiert auf Oberschenkellänge (groß = Fuß unten). */
export function fussSignal(f: Frame[]): number[] {
  return f.map(({ pose: p }) => {
    const fuss = p.knoechel ?? pedalachse(p);
    if (!fuss || !p.huefte || !p.knie) return NaN;
    const ol = abstand(p.huefte, p.knie) || 1;
    return (fuss.y - p.huefte.y) / ol;
  });
}

export function gleitenderMittelwert(w: number[], fenster: number): number[] {
  const h = Math.floor(fenster / 2);
  return w.map((_, i) => {
    let s = 0;
    let n = 0;
    for (let j = i - h; j <= i + h; j++) {
      if (j >= 0 && j < w.length && Number.isFinite(w[j])) {
        s += w[j];
        n++;
      }
    }
    return n ? s / n : NaN;
  });
}

/** Lineare Interpolation von NaN-Lücken (an den Rändern konstant fortgesetzt). */
export function luekenFuellen(w: number[]): number[] {
  const out = [...w];
  let letzter = -1;
  for (let i = 0; i < out.length; i++) {
    if (Number.isFinite(out[i])) {
      if (letzter >= 0 && i - letzter > 1) {
        for (let j = letzter + 1; j < i; j++) out[j] = out[letzter] + ((out[i] - out[letzter]) * (j - letzter)) / (i - letzter);
      } else if (letzter < 0) {
        for (let j = 0; j < i; j++) out[j] = out[i];
      }
      letzter = i;
    }
  }
  if (letzter >= 0) for (let j = letzter + 1; j < out.length; j++) out[j] = out[letzter];
  return out;
}

/** Periode in Samples über Autokorrelation (erstes deutliches Maximum nach dem ersten Nulldurchgang). */
export function schaetzePeriode(w: number[]): number | undefined {
  const n = w.length;
  if (n < 8) return undefined;
  const m = mittelwert(w);
  const x = w.map((v) => v - m);
  const ac = (lag: number) => {
    let s = 0;
    for (let i = 0; i + lag < n; i++) s += x[i] * x[i + lag];
    return s / (n - lag);
  };
  const a0 = ac(0);
  if (a0 <= 0) return undefined;
  let lag = 1;
  while (lag < n / 2 && ac(lag) > 0) lag++;
  let best = -Infinity;
  let bestLag: number | undefined;
  for (; lag < Math.floor((n * 2) / 3); lag++) {
    const v = ac(lag) / a0;
    if (v > best) {
      best = v;
      bestLag = lag;
    }
    // erstes lokales Maximum über Schwelle nehmen
    if (bestLag !== undefined && best > 0.3 && v < best - 0.1) break;
  }
  return best > 0.2 ? bestLag : undefined;
}

/** Lokale Maxima mit Mindestabstand (Samples); größere Spitzen gewinnen. */
export function findeMaxima(w: number[], minAbstand: number): number[] {
  const kandidaten: number[] = [];
  for (let i = 1; i < w.length - 1; i++) {
    if (Number.isFinite(w[i]) && w[i] >= w[i - 1] && w[i] > w[i + 1]) kandidaten.push(i);
  }
  kandidaten.sort((a, b) => w[b] - w[a]);
  const gewaehlt: number[] = [];
  for (const k of kandidaten) if (gewaehlt.every((g) => Math.abs(g - k) >= minAbstand)) gewaehlt.push(k);
  return gewaehlt.sort((a, b) => a - b);
}

/** Erkennt Zyklen in einem zusammenhängenden Abschnitt. Indizes relativ zu `frames`. */
export function erkenneZyklen(frames: Frame[]): Zyklus[] {
  const roh = fussSignal(frames);
  if (roh.filter(Number.isFinite).length < 8) return [];
  const sig = gleitenderMittelwert(luekenFuellen(roh), 3);
  const periode = schaetzePeriode(sig);
  if (!periode || periode < 4) return [];
  const minAbst = Math.max(2, Math.round(periode * 0.6));
  const ut = findeMaxima(sig, minAbst);
  const ot = findeMaxima(sig.map((v) => -v), minAbst);
  const richtung = fahrtrichtung(frames[Math.floor(frames.length / 2)].pose);
  const zyklen: Zyklus[] = [];
  for (let i = 0; i + 1 < ut.length; i++) {
    const a = ut[i];
    const b = ut[i + 1];
    // Plausibilität: Zykluslänge nahe der geschätzten Periode
    if (b - a < periode * 0.6 || b - a > periode * 1.5) continue;
    const o = ot.find((x) => x > a && x < b);
    if (o === undefined) continue;
    // 3 Uhr: Fuß am weitesten vorn relativ zur Hüfte, zwischen OT und nächstem UT
    let drei: number | undefined;
    let best = -Infinity;
    for (let j = o; j <= b; j++) {
      const p = frames[j].pose;
      const ped = pedalachse(p) ?? p.knoechel;
      if (!ped || !p.huefte) continue;
      const v = (ped.x - p.huefte.x) * richtung;
      if (v > best) {
        best = v;
        drei = j;
      }
    }
    zyklen.push({ ut: a, ot: o, naechsterUt: b, dreiUhr: drei });
  }
  return zyklen;
}

/** Teilt Frames in Abschnitte (Feld `abschnitt` oder Zeitlücken) und erkennt Zyklen je Abschnitt. */
export function erkenneZyklenAbschnittsweise(frames: Frame[]): { frames: Frame[]; zyklen: Zyklus[] }[] {
  if (frames.length === 0) return [];
  const dts = frames.slice(1).map((f, i) => f.t - frames[i].t).sort((a, b) => a - b);
  const dtMed = dts[Math.floor(dts.length / 2)] ?? 0;
  const gruppen: Frame[][] = [[frames[0]]];
  for (let i = 1; i < frames.length; i++) {
    const neu = frames[i].abschnitt !== frames[i - 1].abschnitt || (dtMed > 0 && frames[i].t - frames[i - 1].t > dtMed * 3);
    if (neu) gruppen.push([]);
    gruppen[gruppen.length - 1].push(frames[i]);
  }
  return gruppen.map((g) => ({ frames: g, zyklen: erkenneZyklen(g) }));
}

function mittelAmIndex(frames: Frame[], i: number, id: MetrikId, mmProPx?: number): Rohwert | undefined {
  const w: Rohwert[] = [];
  for (let j = Math.max(0, i - 1); j <= Math.min(frames.length - 1, i + 1); j++) {
    const r = metrik(id, frames[j].pose, mmProPx);
    if (r) w.push(r);
  }
  if (!w.length) return undefined;
  return { metrik: id, wert: mittelwert(w.map((x) => x.wert)), sichtbarkeit: mittelwert(w.map((x) => x.sichtbarkeit)) };
}

/** Index des Maximums (vz = 1) bzw. Minimums (vz = −1) einer Metrik im Fenster ±fenster um i. */
function extremIndex(frames: Frame[], i: number, fenster: number, id: MetrikId, vz: 1 | -1): number {
  let best = i;
  let bestW = -Infinity;
  for (let j = Math.max(1, i - fenster); j <= Math.min(frames.length - 2, i + fenster); j++) {
    // über drei Frames gemittelt, damit einzelne Ausreißer nicht gewinnen
    const r = mittelAmIndex(frames, j, id);
    if (r && r.wert * vz > bestW) {
      bestW = r.wert * vz;
      best = j;
    }
  }
  return best;
}

export interface ZyklusAuswertung {
  werte: Messwert[];
  zyklen: number;
  kurve?: KniewinkelKurve;
  /** Repräsentative Frame-Indizes (je Abschnitt-Gesamtindex) für Bilder */
  beispiel?: { ut: Frame; ot: Frame; dreiUhr?: Frame; griff: Frame };
}

const KURVEN_BINS = 36;

/** Wertet alle Zyklen aus: Mittelwert ± Streuung je Metrik und Kniewinkelkurve. */
export function werteZyklenAus(abschnitte: { frames: Frame[]; zyklen: Zyklus[] }[], opt: { mmProPx?: number; geschaetzterMassstab?: boolean } = {}): ZyklusAuswertung {
  const roh: Record<MetrikId, Rohwert[]> = { knieUT: [], knieOT: [], hueftOT: [], ruecken: [], schulter: [], ellbogen: [], knielot: [], fussUT: [] };
  const kurven: number[][] = [];
  let anzahl = 0;
  let beispiel: ZyklusAuswertung['beispiel'];

  for (const { frames, zyklen } of abschnitte) {
    for (let zi = 0; zi < zyklen.length; zi++) {
      const z = zyklen[zi];
      anzahl++;
      const push = (r?: Rohwert) => r && roh[r.metrik].push(r);
      // Der tiefste Fußpunkt liegt nicht exakt bei maximaler Streckung (Hüfte sitzt
      // hinter dem Tretlager). Daher im Fenster um den Fuß-UT/-OT das Extremum suchen.
      const fenster = Math.max(1, Math.round((z.naechsterUt - z.ut) * 0.15));
      const iUT = extremIndex(frames, z.ut, fenster, 'knieUT', 1);
      const iOT = extremIndex(frames, z.ot, fenster, 'knieOT', -1);
      const iHu = extremIndex(frames, z.ot, fenster, 'hueftOT', -1);
      push(mittelAmIndex(frames, iUT, 'knieUT', opt.mmProPx));
      push(mittelAmIndex(frames, iUT, 'fussUT', opt.mmProPx));
      push(mittelAmIndex(frames, iOT, 'knieOT', opt.mmProPx));
      push(mittelAmIndex(frames, iHu, 'hueftOT', opt.mmProPx));
      if (z.dreiUhr !== undefined) push(metrik('knielot', frames[z.dreiUhr].pose, opt.mmProPx));
      // Oberkörperwinkel: Mittel über den Zyklus
      for (const id of ['ruecken', 'schulter', 'ellbogen'] as const) {
        const w = frames
          .slice(z.ut, z.naechsterUt)
          .map((f) => metrik(id, f.pose))
          .filter((x): x is Rohwert => !!x);
        if (w.length) roh[id].push({ metrik: id, wert: mittelwert(w.map((x) => x.wert)), sichtbarkeit: mittelwert(w.map((x) => x.sichtbarkeit)) });
      }
      // Kniewinkelkurve von OT bis zum nächsten OT (falls vorhanden)
      const naechsterOt = zyklen[zi + 1]?.ot;
      if (naechsterOt !== undefined) kurven.push(kurveZwischen(frames, z.ot, naechsterOt));
      if (!beispiel) beispiel = { ut: frames[z.ut], ot: frames[z.ot], dreiUhr: z.dreiUhr !== undefined ? frames[z.dreiUhr] : undefined, griff: frames[z.ot] };
    }
  }

  const werte: Messwert[] = [];
  for (const id of Object.keys(roh) as MetrikId[]) {
    const m = zusammenfassen(id, roh[id], { geschaetzterMassstab: opt.geschaetzterMassstab });
    if (m) werte.push(m);
  }

  let kurve: KniewinkelKurve | undefined;
  const gueltig = kurven.filter((k) => k.every(Number.isFinite));
  if (gueltig.length) {
    kurve = { phase: [], mittel: [], sd: [] };
    for (let b = 0; b < KURVEN_BINS; b++) {
      const spalte = gueltig.map((k) => k[b]);
      kurve.phase.push((b * 360) / KURVEN_BINS);
      kurve.mittel.push(mittelwert(spalte));
      kurve.sd.push(standardabweichung(spalte));
    }
  }
  return { werte, zyklen: anzahl, kurve, beispiel };
}

/** Kniewinkel zwischen zwei Frame-Indizes, über die Zeit linear auf 36 Phasen-Bins abgebildet. */
function kurveZwischen(frames: Frame[], a: number, b: number): number[] {
  const t0 = frames[a].t;
  const t1 = frames[b].t;
  const ts: number[] = [];
  const ws: number[] = [];
  for (let i = a; i <= b; i++) {
    const p = frames[i].pose;
    if (p.huefte && p.knie && p.knoechel) {
      ts.push((frames[i].t - t0) / (t1 - t0));
      ws.push(innenwinkel(p.huefte, p.knie, p.knoechel));
    }
  }
  const out: number[] = [];
  for (let k = 0; k < KURVEN_BINS; k++) {
    const ph = k / KURVEN_BINS;
    let j = 0;
    while (j < ts.length - 1 && ts[j + 1] < ph) j++;
    if (ts.length < 2) {
      out.push(NaN);
      continue;
    }
    const u = ts[j + 1] === ts[j] ? 0 : (ph - ts[j]) / (ts[j + 1] - ts[j]);
    out.push(ws[j] + (ws[j + 1] - ws[j]) * Math.max(0, Math.min(1, u)));
  }
  return out;
}
