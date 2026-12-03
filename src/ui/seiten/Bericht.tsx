// Druckbarer Bericht (über „Drucken → Als PDF sichern").
import { useEffect, useState } from 'preact/hooks';
import type { Messung, Rad } from '../../core/types';
import { zieleFuer } from '../../config/zielbereiche';
import { holeMessung, holeRad } from '../../data/db';
import { datum, zahl } from '../store';
import { BildMitOverlay, EmpfehlungenAnsicht, WerteTabelle, empfehlungenFuerMessung } from '../komponenten/Ergebnis';
import { Kurve } from '../komponenten/Kurve';
import { ARZT_HINWEIS } from '../../core/symptome';
import { MODUS_TEXT } from './Raeder';

const EINST: [keyof Rad['einstellungen'], string, string][] = [
  ['sattelhoeheMm', 'Sattelhöhe', 'mm'],
  ['sattelversatzMm', 'Sattelversatz', 'mm'],
  ['sattelneigungGrad', 'Sattelneigung', '°'],
  ['ueberhoehungMm', 'Überhöhung', 'mm'],
  ['reachSattelLenkerMm', 'Sattelspitze–Lenker', 'mm'],
  ['vorbaulaengeMm', 'Vorbau', 'mm'],
  ['vorbauwinkelGrad', 'Vorbauwinkel', '°'],
  ['spacerMm', 'Spacer', 'mm'],
  ['kurbellaengeMm', 'Kurbel', 'mm'],
  ['lenkerbreiteMm', 'Lenkerbreite', 'mm']
];

export function Bericht({ id }: { id?: string }) {
  const [m, setM] = useState<Messung>();
  const [rad, setRad] = useState<Rad>();
  useEffect(() => {
    if (!id) return;
    holeMessung(id).then(async (x) => {
      setM(x);
      if (x) setRad(await holeRad(x.radId));
    });
  }, [id]);
  if (!m) return <p>Lade …</p>;
  const ziele = zieleFuer(rad?.typ ?? 'rennrad', rad?.unterart);
  const e = m.einstellungen ?? rad?.einstellungen ?? {};
  return (
    <article class="bericht">
      <div class="nicht-drucken knopfleiste">
        <button class="primaer" onClick={() => window.print()}>
          🖨 Drucken / Als PDF sichern
        </button>
        <a class="knopf" href={`#/messung/${m.id}`}>
          ← Zurück
        </a>
      </div>
      <header>
        <h1>Bike-Fitting-Bericht</h1>
        <p>
          {rad?.name} · {ziele.label} · {MODUS_TEXT[m.modus]} · {datum(m.datum)} · Seite {m.seite}
        </p>
      </header>
      {ziele.hinweise.map((h) => (
        <p class="hinweis-druck">⚠ {h}</p>
      ))}
      <h2>Einstellungen zum Messzeitpunkt</h2>
      <table class="tabelle kompakt">
        <tbody>
          {EINST.filter(([k]) => e[k] !== undefined).map(([k, l, u]) => (
            <tr>
              <td>{l}</td>
              <td class="zahl">
                {zahl(e[k] as number, k === 'sattelneigungGrad' ? 1 : 0)} {u}
              </td>
            </tr>
          ))}
          {e.pedalsystem && (
            <tr>
              <td>Pedale</td>
              <td>{e.pedalsystem}</td>
            </tr>
          )}
        </tbody>
      </table>
      <h2>Messwerte</h2>
      <WerteTabelle werte={m.werte} ziele={ziele} />
      {m.statistik && (
        <p class="klein">
          {m.statistik.zyklen} Zyklen, {m.statistik.verwendet}/{m.statistik.frames} Frames verwendet.
        </p>
      )}
      {m.kurve && (
        <>
          <h2>Kniewinkel über den Kurbelzyklus</h2>
          <Kurve k={m.kurve} ut={ziele.bereiche.knieUT} ot={ziele.bereiche.knieOT} />
        </>
      )}
      <h2>Empfehlungen</h2>
      <EmpfehlungenAnsicht liste={empfehlungenFuerMessung(m, rad)} />
      {m.bilder.length > 0 && (
        <>
          <h2>Bilder</h2>
          <div class="bildraster">
            {m.bilder.map((b) => (
              <BildMitOverlay bild={b} ziele={ziele} mmProPx={b.position === 'drei_uhr' ? m.mmProPx : undefined} />
            ))}
          </div>
        </>
      )}
      {m.notiz && (
        <>
          <h2>Notiz</h2>
          <p>{m.notiz}</p>
        </>
      )}
      <footer>
        <p class="klein">
          Messunsicherheit bei 2D-Analyse ca. ±3–5°. {ARZT_HINWEIS}
        </p>
        <p class="klein">Erstellt mit BikeFit – alle Daten wurden lokal auf dem Gerät verarbeitet.</p>
      </footer>
    </article>
  );
}
