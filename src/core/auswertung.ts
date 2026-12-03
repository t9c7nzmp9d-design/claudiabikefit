// Fasst Foto-Positionen (Modus B) zu Messwerten zusammen.
import type { Messwert, MetrikId, Pose, Segmente } from './types';
import { POSITION_INFO, geschaetzterMassstab, metrik, segmente, type Position, type Rohwert } from './metriken';
import { zusammenfassen } from './bewertung';
import { winkelZurHorizontalen } from './geometrie';

export interface FotoPosition {
  position: Position;
  pose: Pose;
}

export interface FotoAuswertung {
  werte: Messwert[];
  segmente: Segmente;
  /** Winkel Schulter→Handgelenk zur Horizontalen (für Reach-Umrechnung) */
  armWinkelGrad?: number;
  massstabGeschaetzt: boolean;
}

/** Fallback-Positionen für Oberkörperwinkel, falls kein Griff-Foto vorhanden ist. */
const OBERKOERPER: MetrikId[] = ['ruecken', 'schulter', 'ellbogen'];

export function fotosAuswerten(fotos: FotoPosition[], opt: { mmProPx?: number; koerpergroesseCm?: number }): FotoAuswertung {
  const roh = new Map<MetrikId, { r: Rohwert; manuell: boolean }[]>();
  const add = (r: Rohwert | undefined, pose: Pose) => {
    if (!r) return;
    const manuell = Object.values(pose).some((p) => p?.manuell);
    roh.set(r.metrik, [...(roh.get(r.metrik) ?? []), { r, manuell }]);
  };
  let massstabGeschaetzt = false;
  for (const f of fotos) {
    let mm = opt.mmProPx;
    if (!mm && POSITION_INFO[f.position].metriken.includes('knielot')) {
      mm = geschaetzterMassstab(f.pose, opt.koerpergroesseCm);
      if (mm) massstabGeschaetzt = true;
    }
    for (const id of POSITION_INFO[f.position].metriken) add(metrik(id, f.pose, mm), f.pose);
  }
  const hatGriff = fotos.some((f) => f.position === 'griff');
  if (!hatGriff) {
    for (const f of fotos) for (const id of OBERKOERPER) add(metrik(id, f.pose), f.pose);
  }
  const werte: Messwert[] = [];
  for (const [id, liste] of roh) {
    const m = zusammenfassen(
      id,
      liste.map((x) => x.r),
      { manuell: liste.some((x) => x.manuell), geschaetzterMassstab: id === 'knielot' && massstabGeschaetzt }
    );
    if (m) werte.push(m);
  }
  const griff = fotos.find((f) => f.position === 'griff')?.pose ?? fotos.find((f) => f.pose.handgelenk)?.pose;
  const armWinkelGrad = griff?.schulter && griff.handgelenk ? winkelZurHorizontalen(griff.schulter, griff.handgelenk) : undefined;
  return {
    werte,
    segmente: segmente(
      fotos.map((f) => f.pose),
      opt.mmProPx,
      opt.koerpergroesseCm
    ),
    armWinkelGrad,
    massstabGeschaetzt
  };
}
