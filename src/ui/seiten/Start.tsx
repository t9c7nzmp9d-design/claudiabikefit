import { useZustand } from '../store';
import { Hinweis, Karte } from '../komponenten/Basis';
import { ARZT_HINWEIS } from '../../core/symptome';
import { RADTYP_LABEL, zieleFuer } from '../../config/zielbereiche';

export function Start() {
  const { raeder, aktivesRad } = useZustand();
  return (
    <div class="stapel">
      <h1>Bike-Fitting in Eigenregie</h1>
      {raeder.length === 0 ? (
        <Hinweis titel="Los geht's">
          Lege zuerst ein Rad an. Zielbereiche und Empfehlungen hängen vom Radtyp ab. <a href="#/raeder?neu=1">Rad anlegen →</a>
        </Hinweis>
      ) : (
        aktivesRad && (
          <p class="klein">
            Aktives Rad: <strong>{aktivesRad.name}</strong> ({RADTYP_LABEL[aktivesRad.typ]}) · <a href={`#/rad/${aktivesRad.id}`}>Einstellungen</a>
          </p>
        )
      )}
      {aktivesRad && zieleFuer(aktivesRad.typ, aktivesRad.unterart).hinweise.map((h) => <Hinweis art="warnung">{h}</Hinweis>)}

      <div class="kacheln">
        <a class="kachel" href="#/rechner">
          <span class="kachel-icon">📐</span>
          <strong>A · Rechner &amp; Checkliste</strong>
          <small>Ohne Kamera: Startwerte aus Körpermaßen, Ist/Soll-Vergleich</small>
        </a>
        <a class="kachel" href="#/foto">
          <span class="kachel-icon">📷</span>
          <strong>B · Foto-Analyse</strong>
          <small>4 Standbilder von der Seite, ohne Rollentrainer möglich</small>
        </a>
        <a class="kachel" href="#/video?modus=fix">
          <span class="kachel-icon">🎥</span>
          <strong>C · Video Rollentrainer</strong>
          <small>Live oder Video, mehrere Tretzyklen, Kniewinkelkurve</small>
        </a>
        <a class="kachel" href="#/video?modus=frei">
          <span class="kachel-icon">🛣️</span>
          <strong>C · Video freie Fahrt</strong>
          <small>Helfer filmt seitlich, App wählt gute Frames automatisch</small>
        </a>
        <a class="kachel" href="#/symptome">
          <span class="kachel-icon">🩺</span>
          <strong>Symptom-Assistent</strong>
          <small>Beschwerde wählen → Ursachen und Schritte</small>
        </a>
        <a class="kachel" href="#/anleitung">
          <span class="kachel-icon">📏</span>
          <strong>Anleitungen</strong>
          <small>Aufbau, Kamera, Klebepunkte, Messen mit Senklot &amp; Zollstock</small>
        </a>
      </div>

      <Karte titel="So gehst du vor" aktion={<a href="#/hilfe">Ausführliche Anleitung →</a>}>
        <ol class="schritte">
          <li>Rad anlegen und aktuelle Einstellungen eintragen (werden mit Datum gespeichert).</li>
          <li>Körpermaße im Rechner eingeben → Startwerte und Ist/Soll-Vergleich.</li>
          <li>Foto- oder Videoanalyse durchführen → Winkel mit Ampel und konkrete Änderungen.</li>
          <li>Höchstens 1–2 Änderungen umsetzen, einige Ausfahrten testen, neu messen und vergleichen.</li>
        </ol>
      </Karte>
      <Hinweis art="warnung" titel="Wichtig">
        {ARZT_HINWEIS}
      </Hinweis>
      <p class="klein">🔒 Alle Daten und Videos bleiben auf diesem Gerät. Keine Uploads, kein Tracking.</p>
    </div>
  );
}
