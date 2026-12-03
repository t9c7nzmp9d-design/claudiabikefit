import { useEffect, useState } from 'preact/hooks';
import type { Messung, Rad } from '../../core/types';
import { zieleFuer } from '../../config/zielbereiche';
import { holeMessung, holeRad, holeVideo, loescheMessung, messungenFuerRad, speichereMessung } from '../../data/db';
import { datum, gehe, zahl } from '../store';
import { Hinweis, Karte, Textfeld } from '../komponenten/Basis';
import { BildMitOverlay, EmpfehlungenAnsicht, WerteTabelle, empfehlungenFuerMessung } from '../komponenten/Ergebnis';
import { Kurve } from '../komponenten/Kurve';
import { MODUS_TEXT } from './Raeder';
import { ARZT_HINWEIS } from '../../core/symptome';
import { VERWERFGRUND_TEXT, type Verwerfgrund } from '../../core/qualitaet';

export function MessungSeite({ id }: { id?: string }) {
  const [m, setM] = useState<Messung>();
  const [rad, setRad] = useState<Rad>();
  const [andere, setAndere] = useState<Messung[]>([]);
  const [videoUrl, setVideoUrl] = useState<string>();

  useEffect(() => {
    if (!id) return;
    (async () => {
      const x = await holeMessung(id);
      setM(x);
      if (x) {
        setRad(await holeRad(x.radId));
        setAndere((await messungenFuerRad(x.radId)).filter((y) => y.id !== x.id));
        if (x.videoId) {
          const b = await holeVideo(x.videoId);
          if (b) setVideoUrl(URL.createObjectURL(b));
        }
      }
    })();
  }, [id]);
  useEffect(() => () => videoUrl && URL.revokeObjectURL(videoUrl), [videoUrl]);

  if (!m) return <p>Messung nicht gefunden.</p>;
  const ziele = zieleFuer(rad?.typ ?? 'rennrad', rad?.unterart);
  const emp = empfehlungenFuerMessung(m, rad);

  return (
    <div class="stapel">
      <h1>Ergebnis</h1>
      <p class="klein">
        {rad?.name} · {ziele.label} · {MODUS_TEXT[m.modus]} · {datum(m.datum)} · Seite {m.seite}
      </p>
      {ziele.hinweise.map((h) => (
        <Hinweis art="warnung">{h}</Hinweis>
      ))}
      {m.statistik && (
        <Karte titel="Datengrundlage">
          <p>
            <strong>{m.statistik.zyklen}</strong> Tretzyklen ausgewertet · {m.statistik.verwendet} von {m.statistik.frames} Frames verwendet
            {m.statistik.verworfen > 0 && `, ${m.statistik.verworfen} verworfen`}.
          </p>
          {m.statistik.verwerfGruende && Object.keys(m.statistik.verwerfGruende).length > 0 && (
            <p class="klein">
              {Object.entries(m.statistik.verwerfGruende)
                .map(([g, n]) => `${VERWERFGRUND_TEXT[g as Verwerfgrund] ?? g}: ${n}`)
                .join(' · ')}
            </p>
          )}
        </Karte>
      )}
      <Karte titel="Messwerte">
        <WerteTabelle werte={m.werte} ziele={ziele} />
        <p class="klein">
          Unsicherheit: 2D-Messung ca. ±3–5°, kombiniert mit der Streuung über die Zyklen. Konfidenz aus Sichtbarkeit der Punkte, Anzahl und Streuung.
          {m.segmente?.geschaetzt && ' mm-Werte ohne Kalibrierung aus der Körpergröße geschätzt.'}
          {m.segmente?.oberschenkelMm && ` Segmente: Oberschenkel ${zahl(m.segmente.oberschenkelMm)} mm, Unterschenkel ${zahl(m.segmente.unterschenkelMm)} mm, Rumpf ${zahl(m.segmente.rumpfMm)} mm.`}
        </p>
      </Karte>
      {m.kurve && (
        <Karte titel="Kniewinkel über den Kurbelzyklus">
          <Kurve k={m.kurve} ut={ziele.bereiche.knieUT} ot={ziele.bereiche.knieOT} />
          <p class="klein">Mittelwert (Linie) ± Standardabweichung (Band). 0° = oberer Totpunkt. Grün: Zielbereich Streckung, blau: Beugung.</p>
        </Karte>
      )}
      <Karte titel="Empfehlungen">
        <EmpfehlungenAnsicht liste={emp} />
      </Karte>
      {m.bilder.length > 0 && (
        <Karte titel="Bilder">
          <div class="bildraster">
            {m.bilder.map((b) => (
              <BildMitOverlay bild={b} ziele={ziele} mmProPx={b.position === 'drei_uhr' ? m.mmProPx : undefined} />
            ))}
          </div>
        </Karte>
      )}
      {videoUrl && (
        <Karte titel="Video">
          <video src={videoUrl} controls playsInline class="video-voll" />
        </Karte>
      )}
      <Karte titel="Notiz">
        <Textfeld label="Notiz zur Messung" mehrzeilig wert={m.notiz} onWert={(v) => setM({ ...m, notiz: v })} />
        <button onClick={() => speichereMessung(m)}>Notiz speichern</button>
      </Karte>
      <div class="knopfleiste">
        <a class="knopf primaer" href={`#/bericht/${m.id}`}>
          🖨 Bericht / PDF
        </a>
        {andere.length > 0 && (
          <a class="knopf" href={`#/vergleich?a=${andere[0].id}&b=${m.id}`}>
            ⇆ Mit vorheriger vergleichen
          </a>
        )}
        <a class="knopf" href={`#/rad/${m.radId}`}>
          Radeinstellungen ändern
        </a>
        <button
          class="gefahr"
          onClick={async () => {
            if (!confirm('Messung löschen?')) return;
            await loescheMessung(m.id);
            gehe('messungen');
          }}
        >
          Löschen
        </button>
      </div>
      <Hinweis art="warnung">{ARZT_HINWEIS}</Hinweis>
    </div>
  );
}
