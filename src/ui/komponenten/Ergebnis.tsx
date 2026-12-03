// Anzeige von Messwerten, Bildern mit Overlay und priorisierten Empfehlungen.
import type { Messung, MessBild, Messwert, Pose, Rad } from '../../core/types';
import { METRIK_INFO, KATEGORIE_LABEL, zieleFuer, type TypKonfiguration } from '../../config/zielbereiche';
import { ampel, bereichText } from '../../core/bewertung';
import { empfehlungenBerechnen, priorisieren, type Empfehlung } from '../../core/empfehlungen';
import { innenwinkel, winkelZurHorizontalen } from '../../core/geometrie';
import { metrik, pedalachse, type Position } from '../../core/metriken';
import { SKELETT } from '../../core/mapping';
import { AmpelPunkt } from './Basis';
import { PunktEditor, type EditorLabel, type PunktDef } from './PunktEditor';
import { zahl } from '../store';

export const PUNKT_DEFS: PunktDef[] = [
  { key: 'schulter', label: 'Schulter', farbe: '#f472b6' },
  { key: 'ellbogen', label: 'Ellbogen', farbe: '#c084fc' },
  { key: 'handgelenk', label: 'Handgelenk', farbe: '#a78bfa' },
  { key: 'huefte', label: 'Hüfte (Trochanter)', farbe: '#fb923c' },
  { key: 'knie', label: 'Knie (außen)', farbe: '#facc15' },
  { key: 'knoechel', label: 'Knöchel', farbe: '#4ade80' },
  { key: 'ferse', label: 'Ferse', farbe: '#2dd4bf' },
  { key: 'fussspitze', label: 'Fußspitze', farbe: '#22d3ee' },
  { key: 'pedal', label: 'Pedalachse', farbe: '#f87171' },
  { key: 'tretlager', label: 'Tretlagermitte', farbe: '#e5e7eb' }
];

export function wertText(w: Messwert): string {
  const e = METRIK_INFO[w.metrik].einheit;
  const nk = 0;
  let t = `${zahl(w.wert, nk)} ${e} ± ${zahl(w.unsicherheit, 0)}`;
  if (w.streuung !== undefined) t += ` (SD ${zahl(w.streuung, 1)}, n=${w.n})`;
  return t;
}

export function WerteTabelle({ werte, ziele }: { werte: Messwert[]; ziele: TypKonfiguration }) {
  const reihenfolge = Object.keys(METRIK_INFO) as (keyof typeof METRIK_INFO)[];
  const sortiert = [...werte].sort((a, b) => reihenfolge.indexOf(a.metrik) - reihenfolge.indexOf(b.metrik));
  return (
    <div class="tabelle-wrap">
      <table class="tabelle">
        <thead>
          <tr>
            <th>Messgröße</th>
            <th>Wert</th>
            <th>Ziel</th>
            <th aria-label="Ampel" />
            <th>Konfidenz</th>
          </tr>
        </thead>
        <tbody>
          {sortiert.map((w) => {
            const info = METRIK_INFO[w.metrik];
            const b = ziele.bereiche[w.metrik];
            return (
              <tr>
                <td>
                  {info.label}
                  <small>{info.erklaerung}</small>
                </td>
                <td class="zahl">{wertText(w)}</td>
                <td class="zahl">{bereichText(b, info.einheit)}</td>
                <td>
                  <AmpelPunkt a={ampel(w.wert, b)} />
                </td>
                <td>
                  <div class="konfidenz" title={`${Math.round(w.konfidenz * 100)} %`}>
                    <div style={{ width: `${Math.round(w.konfidenz * 100)}%` }} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function labelsFuer(pose: Pose, position: Position | undefined, ziele: TypKonfiguration, mmProPx?: number): EditorLabel[] {
  const B = ziele.bereiche;
  const l: EditorLabel[] = [];
  const knie = pose.huefte && pose.knie && pose.knoechel ? innenwinkel(pose.huefte, pose.knie, pose.knoechel) : undefined;
  const huefte = pose.schulter && pose.huefte && pose.knie ? innenwinkel(pose.schulter, pose.huefte, pose.knie) : undefined;
  if (knie !== undefined) {
    const b = position === 'ot' ? B.knieOT : position === 'ut' ? B.knieUT : undefined;
    l.push({ bei: 'knie', text: `${Math.round(knie)}°`, ampel: b ? ampel(knie, b) : 'grau' });
  }
  if (huefte !== undefined && position === 'ot') l.push({ bei: 'huefte', text: `${Math.round(huefte)}°`, ampel: ampel(huefte, B.hueftOT) });
  if (position === 'griff' || position === undefined) {
    if (pose.schulter && pose.huefte) {
      const r = winkelZurHorizontalen(pose.huefte, pose.schulter);
      l.push({ bei: 'huefte', text: `Rücken ${Math.round(r)}°`, ampel: ampel(r, B.ruecken) });
    }
    const s = metrik('schulter', pose);
    if (s) l.push({ bei: 'schulter', text: `${Math.round(s.wert)}°`, ampel: ampel(s.wert, B.schulter) });
    const e = metrik('ellbogen', pose);
    if (e) l.push({ bei: 'ellbogen', text: `${Math.round(e.wert)}°`, ampel: ampel(e.wert, B.ellbogen) });
  }
  if (position === 'drei_uhr' && mmProPx) {
    const k = metrik('knielot', pose, mmProPx);
    if (k) l.push({ bei: 'pedal', text: `Lot ${k.wert > 0 ? '+' : ''}${Math.round(k.wert)} mm`, ampel: ampel(k.wert, B.knielot) });
  }
  return l;
}

export function BildMitOverlay({ bild, ziele, mmProPx }: { bild: MessBild; ziele: TypKonfiguration; mmProPx?: number }) {
  const punkte: Record<string, { x: number; y: number }> = { ...(bild.pose as Record<string, { x: number; y: number }>) };
  if (bild.position === 'drei_uhr' && !punkte.pedal) {
    const p = pedalachse(bild.pose);
    if (p) punkte.pedal = p;
  }
  return (
    <figure class="messbild">
      <PunktEditor
        bild={bild}
        punkte={punkte}
        defs={PUNKT_DEFS}
        linien={SKELETT}
        labels={labelsFuer(bild.pose, bild.position, ziele, mmProPx)}
        senklot={bild.position === 'drei_uhr' ? { von: 'knie', bis: 'pedal' } : undefined}
        onChange={() => undefined}
        nurAnsicht
      />
      <figcaption>{bild.titel}</figcaption>
    </figure>
  );
}

export function EmpfehlungKarte({ e, nummer }: { e: Empfehlung; nummer?: number }) {
  return (
    <div class={`empfehlung empfehlung-${e.schwere}`}>
      <div class="empfehlung-kopf">
        {nummer !== undefined && <span class="nummer">{nummer}</span>}
        <div>
          <small>{KATEGORIE_LABEL[e.kategorie]}</small>
          <strong>{e.titel}</strong>
        </div>
      </div>
      <p>{e.begruendung}</p>
      {e.hinweise && e.hinweise.length > 0 && (
        <ul>
          {e.hinweise.map((h) => (
            <li>{h}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function EmpfehlungenAnsicht({ liste }: { liste: Empfehlung[] }) {
  const p = priorisieren(liste);
  if (liste.length === 0) {
    return <p class="erfolg-text">✓ Keine Änderungen nötig – alle Werte liegen im Zielbereich oder innerhalb der Messgenauigkeit.</p>;
  }
  return (
    <div>
      <h3>Jetzt umsetzen (max. 2 Änderungen)</h3>
      {p.jetzt.map((e, i) => (
        <EmpfehlungKarte e={e} nummer={i + 1} />
      ))}
      <p class="klein">Nach der Änderung einige Ausfahrten testen und neu messen. Reihenfolge: Cleats → Sattelhöhe → Versatz → Neigung → Reach/Überhöhung → Cockpit.</p>
      {p.danach.length > 0 && (
        <details class="aufklapp">
          <summary>Danach prüfen ({p.danach.length})</summary>
          <div class="aufklapp-inhalt">
            {p.danach.map((e) => (
              <EmpfehlungKarte e={e} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

export function empfehlungenFuerMessung(m: Messung, rad?: Rad): Empfehlung[] {
  const ziele = zieleFuer(rad?.typ ?? 'rennrad', rad?.unterart);
  return empfehlungenBerechnen({
    werte: m.werte,
    ziele,
    segmente: m.segmente,
    einstellungen: m.einstellungen ?? rad?.einstellungen,
    armWinkelGrad: m.armWinkelGrad,
    sitzwinkelGrad: rad?.typ.startsWith('mtb') ? 75 : 73
  });
}
