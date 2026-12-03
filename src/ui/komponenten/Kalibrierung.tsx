// Kalibrierung: zwei Punkte mit bekanntem Abstand (Kurbel, Laufrad, Radstand, beliebige Strecke).
import type { Kalibrierung, Pose, Rad } from '../../core/types';
import { LAUFRAD_VORSCHLAEGE } from '../../core/kalibrierung';
import { Segmente, Zahlenfeld } from './Basis';

const ART_TEXT: Record<Kalibrierung['art'], string> = {
  kurbel: 'Kurbellänge',
  laufrad: 'Laufrad',
  radstand: 'Radstand',
  strecke: 'Strecke (Zollstock)'
};

const ART_HILFE: Record<Kalibrierung['art'], string> = {
  kurbel: 'Tretlagermitte und Pedalachse im Bild markieren. Abstand = Kurbellänge.',
  laufrad: 'Die beiden Punkte an den gegenüberliegenden Außenkanten des Reifens (oben und unten bzw. vorn und hinten) setzen.',
  radstand: 'Punkte auf Vorder- und Hinterradachse setzen. Radstand aus der Geometrietabelle.',
  strecke: 'Zollstock oder Maßband im Bild (in Höhe des Rads) – Punkte auf zwei Markierungen setzen.'
};

export function mmFuerArt(art: Kalibrierung['art'], rad?: Rad): number {
  switch (art) {
    case 'kurbel':
      return rad?.einstellungen.kurbellaengeMm ?? 172.5;
    case 'laufrad':
      return rad?.laufradDurchmesserMm ?? 686;
    case 'radstand':
      return rad?.radstandMm ?? 1000;
    case 'strecke':
      return 500;
  }
}

export function standardKalibrierung(rad: Rad | undefined, breite: number, hoehe: number, pose?: Pose): Kalibrierung {
  if (pose?.tretlager && pose.pedal) return { art: 'kurbel', p1: pose.tretlager, p2: pose.pedal, mm: mmFuerArt('kurbel', rad) };
  return { art: 'strecke', p1: { x: breite * 0.35, y: hoehe * 0.9 }, p2: { x: breite * 0.65, y: hoehe * 0.9 }, mm: mmFuerArt('strecke', rad) };
}

export function KalibrierFelder({ kal, rad, onKal, ohneKurbel }: { kal: Kalibrierung; rad?: Rad; onKal: (k: Kalibrierung) => void; ohneKurbel?: boolean }) {
  const arten = (Object.keys(ART_TEXT) as Kalibrierung['art'][]).filter((a) => !(ohneKurbel && a === 'kurbel'));
  return (
    <div class="stapel-klein">
      <Segmente<Kalibrierung['art']> wert={kal.art} optionen={arten.map((a) => ({ wert: a, text: ART_TEXT[a] }))} onWert={(a) => onKal({ ...kal, art: a, mm: mmFuerArt(a, rad) })} />
      <p class="klein">{ART_HILFE[kal.art]}</p>
      <div class="raster">
        <Zahlenfeld label="Bekannter Abstand" einheit="mm" schritt={0.5} wert={kal.mm} onWert={(v) => onKal({ ...kal, mm: v ?? 0 })} />
        {kal.art === 'laufrad' && (
          <label class="feld">
            <span>Vorschlag</span>
            <select onChange={(e) => onKal({ ...kal, mm: Number((e.currentTarget as HTMLSelectElement).value) })}>
              <option value="">– Reifengröße –</option>
              {LAUFRAD_VORSCHLAEGE.map((l) => (
                <option value={l.mm}>
                  {l.label} ≈ {l.mm} mm
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  );
}
