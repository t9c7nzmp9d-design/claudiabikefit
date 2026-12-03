// Modus A: Rechner und Checkliste ohne Kamera.
import type { Beweglichkeit, Koerpermasse } from '../../core/types';
import { RADTYP_LABEL, zieleFuer } from '../../config/zielbereiche';
import { beweglichkeitAusFingerBoden, istSollVergleich, sollwerte } from '../../core/rechner';
import { setzeApp, useZustand, zahl } from '../store';
import { Hinweis, Karte, Segmente, Zahlenfeld, Aufklapp } from '../komponenten/Basis';
import { EmpfehlungenAnsicht } from '../komponenten/Ergebnis';

export function Rechner() {
  const { app, aktivesRad } = useZustand();
  const k = app.koerper;
  const setK = (teil: Partial<Koerpermasse>) => setzeApp({ koerper: { ...k, ...teil } });
  const ziele = zieleFuer(aktivesRad?.typ ?? 'rennrad', aktivesRad?.unterart);
  const ist = aktivesRad?.einstellungen ?? {};
  const s = sollwerte(k, ist, ziele);
  const bewTest = beweglichkeitAusFingerBoden(k.fingerBodenCm);
  const vergleich = istSollVergleich(ist, s);

  return (
    <div class="stapel">
      <h1>Rechner &amp; Checkliste</h1>
      <p class="klein">
        Für: <strong>{aktivesRad ? `${aktivesRad.name} (${ziele.label})` : `${RADTYP_LABEL.rennrad} (kein Rad angelegt)`}</strong>
      </p>

      <Karte titel="Körpermaße">
        <div class="raster">
          <Zahlenfeld label="Körpergröße" einheit="cm" wert={k.groesseCm} onWert={(v) => setK({ groesseCm: v })} />
          <Zahlenfeld label="Schrittlänge (barfuß)" einheit="cm" schritt={0.5} wert={k.schrittlaengeCm} onWert={(v) => setK({ schrittlaengeCm: v })} hilfe="Buch zwischen die Beine, fest nach oben ziehen, Buchoberkante bis Boden" />
          <Zahlenfeld label="Armlänge" einheit="cm" schritt={0.5} wert={k.armlaengeCm} onWert={(v) => setK({ armlaengeCm: v })} hilfe="Schulterdach (Akromion) bis Faustmitte, Arm gestreckt" />
          <Zahlenfeld label="Schulterbreite" einheit="cm" schritt={0.5} wert={k.schulterbreiteCm} onWert={(v) => setK({ schulterbreiteCm: v })} hilfe="Akromion zu Akromion (knöcherne Schulterecken)" />
          <Zahlenfeld label="Schuhgröße" einheit="EU" schritt={0.5} wert={k.schuhgroesseEU} onWert={(v) => setK({ schuhgroesseEU: v })} />
        </div>
        <h3>Beweglichkeit (Selbsttest)</h3>
        <p class="klein">Stehend, Beine gestreckt, langsam nach vorn beugen. Abstand Fingerspitzen–Boden messen (Boden erreicht = 0, Handflächen am Boden = negativ).</p>
        <div class="raster">
          <Zahlenfeld label="Finger-Boden-Abstand" einheit="cm" wert={k.fingerBodenCm} onWert={(v) => setK({ fingerBodenCm: v })} />
        </div>
        <Segmente<Beweglichkeit>
          wert={k.beweglichkeit ?? bewTest ?? 'mittel'}
          optionen={[
            { wert: 'gering', text: 'gering' },
            { wert: 'mittel', text: 'mittel' },
            { wert: 'gut', text: 'gut' }
          ]}
          onWert={(b) => setK({ beweglichkeit: b })}
        />
        {bewTest && <p class="klein">Test ergibt: {bewTest}</p>}
      </Karte>

      {!k.schrittlaengeCm ? (
        <Hinweis>Bitte mindestens die Schrittlänge eingeben.</Hinweis>
      ) : (
        <Karte titel="Startwerte">
          <h3>Sattelhöhe (Tretlagermitte – Satteloberkante)</h3>
          <div class="tabelle-wrap">
            <table class="tabelle">
              <thead>
                <tr>
                  <th>Formel</th>
                  <th>Rechnung</th>
                  <th>Roh</th>
                  <th>korrigiert</th>
                </tr>
              </thead>
              <tbody>
                {s.formeln!.map((f) => (
                  <tr>
                    <td>{f.name}</td>
                    <td class="klein">{f.formel}</td>
                    <td class="zahl">{zahl(f.rohMm)} mm</td>
                    <td class="zahl">
                      <strong>{zahl(f.sattelhoeheMm)} mm</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p class="klein">
            Korrekturen: Kurbel {sign(s.korrektur!.kurbelMm)} mm (Bezug 170 mm, verwendet {ist.kurbellaengeMm ?? s.kurbellaengeMm ?? 170} mm) · Stack {sign(s.korrektur!.stackMm)} mm (Bezug 20 mm
            {ist.stackPedalSchuhMm === undefined ? ', Stack am Rad nicht eingetragen' : ''}) · Radtyp {sign(s.korrektur!.typMm)} mm. Hamley enthält die Kurbellänge bereits direkt.
          </p>
          <div class="kennzahlen">
            <Kennzahl titel="Sattelhöhe Start" wert={`${s.sattelhoeheSpanne![0]}–${s.sattelhoeheSpanne![1]} mm`} unter={`Mittel ${s.sattelhoeheMm} mm`} />
            <Kennzahl titel="Rahmengröße" wert={s.rahmen!.text} unter="Faustregel – Stack/Reach der Geometrie zählen mehr" />
            <Kennzahl titel="Kurbellänge" wert={`${String(s.kurbellaengeMm).replace('.', ',')} mm`} unter="nach Schrittlänge" />
            {s.lenkerbreiteMm && <Kennzahl titel="Lenkerbreite" wert={`${s.lenkerbreiteMm[0]}–${s.lenkerbreiteMm[1]} mm`} unter={ziele.lenkerbreite.art === 'mtb' ? 'MTB nach Körpergröße' : 'Mitte–Mitte, aus Schulterbreite'} />}
            {s.ueberhoehungMm && <Kennzahl titel="Überhöhung" wert={`${s.ueberhoehungMm[0]} bis ${s.ueberhoehungMm[1]} mm`} unter="nach Beweglichkeit" />}
            {s.reachSattelLenkerMm && <Kennzahl titel="Sattelspitze–Lenker" wert={`ca. ${s.reachSattelLenkerMm} mm`} unter="grobe Faustregel" />}
            <Kennzahl titel="Sattelneigung" wert={`${s.sattelneigung[0]}° bis ${s.sattelneigung[1]}°`} unter="Wasserwaage auf dem Sattel" />
          </div>
          {s.hinweise.map((h) => (
            <p class="klein">• {h}</p>
          ))}
        </Karte>
      )}

      <Karte titel="Ist / Soll">
        {!aktivesRad ? (
          <p>
            Lege ein Rad an und trage die aktuellen Einstellungen ein. <a href="#/raeder?neu=1">Rad anlegen</a>
          </p>
        ) : (
          <>
            <div class="tabelle-wrap">
              <table class="tabelle">
                <thead>
                  <tr>
                    <th />
                    <th>Ist</th>
                    <th>Soll</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Sattelhöhe</td>
                    <td class="zahl">{zahl(ist.sattelhoeheMm)} mm</td>
                    <td class="zahl">{s.sattelhoeheSpanne ? `${s.sattelhoeheSpanne[0]}–${s.sattelhoeheSpanne[1]} mm` : '–'}</td>
                  </tr>
                  <tr>
                    <td>Sattelneigung</td>
                    <td class="zahl">{zahl(ist.sattelneigungGrad, 1)}°</td>
                    <td class="zahl">
                      {s.sattelneigung[0]}° bis {s.sattelneigung[1]}°
                    </td>
                  </tr>
                  <tr>
                    <td>Überhöhung</td>
                    <td class="zahl">{zahl(ist.ueberhoehungMm)} mm</td>
                    <td class="zahl">{s.ueberhoehungMm ? `${s.ueberhoehungMm[0]} bis ${s.ueberhoehungMm[1]} mm` : '–'}</td>
                  </tr>
                  <tr>
                    <td>Sattelspitze–Lenker</td>
                    <td class="zahl">{zahl(ist.reachSattelLenkerMm)} mm</td>
                    <td class="zahl">{s.reachSattelLenkerMm ? `≈ ${s.reachSattelLenkerMm} mm` : '–'}</td>
                  </tr>
                  <tr>
                    <td>Kurbellänge</td>
                    <td class="zahl">{zahl(ist.kurbellaengeMm, 1)} mm</td>
                    <td class="zahl">{s.kurbellaengeMm ? `${zahl(s.kurbellaengeMm, 1)} mm` : '–'}</td>
                  </tr>
                  <tr>
                    <td>Lenkerbreite</td>
                    <td class="zahl">{zahl(ist.lenkerbreiteMm)} mm</td>
                    <td class="zahl">{s.lenkerbreiteMm ? `${s.lenkerbreiteMm[0]}–${s.lenkerbreiteMm[1]} mm` : '–'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="klein">
              Ist-Werte in den <a href={`#/rad/${aktivesRad.id}`}>Radeinstellungen</a> pflegen.
            </p>
            <EmpfehlungenAnsicht liste={vergleich} />
          </>
        )}
      </Karte>

      <Aufklapp titel="Manuelle Messanleitungen (Senklot, Wasserwaage, Zollstock)">
        <p>
          Ausführliche Schritt-für-Schritt-Anleitungen findest du unter <a href="#/anleitung/manuell">Anleitungen → Manuell messen</a>.
        </p>
      </Aufklapp>
      <a class="knopf" href="#/symptome">
        Beschwerden? → Symptom-Assistent
      </a>
    </div>
  );
}

function sign(x: number): string {
  return `${x > 0 ? '+' : x < 0 ? '−' : '±'}${Math.abs(Math.round(x * 10) / 10)}`.replace('.', ',');
}

function Kennzahl({ titel, wert, unter }: { titel: string; wert: string; unter?: string }) {
  return (
    <div class="kennzahl">
      <small>{titel}</small>
      <strong>{wert}</strong>
      {unter && <small>{unter}</small>}
    </div>
  );
}
