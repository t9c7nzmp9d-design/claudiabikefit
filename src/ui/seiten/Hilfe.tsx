// Bedienungsanleitung: Vorgehensweise und Nutzung der App.
import { Aufklapp, Hinweis, Karte } from '../komponenten/Basis';
import { ARZT_HINWEIS } from '../../core/symptome';

export function Hilfe() {
  return (
    <div class="stapel">
      <h1>Anleitung &amp; Vorgehensweise</h1>
      <p>
        BikeFit führt dich in kleinen, überprüfbaren Schritten zu einer besseren Sitzposition. Grundprinzip: <strong>messen → höchstens 1–2 Dinge ändern → testen → neu messen → vergleichen.</strong>
      </p>

      <Karte titel="Die Vorgehensweise auf einen Blick">
        <ol class="schritte">
          <li>
            <strong>Rad anlegen</strong> und die aktuellen Einstellungen eintragen.
          </li>
          <li>
            <strong>Körpermaße</strong> im Rechner eingeben → Startwerte und Ist/Soll-Vergleich (ohne Kamera).
          </li>
          <li>
            <strong>Messen</strong> mit Foto-Analyse (4 Standbilder) oder Video (Rollentrainer oder freie Fahrt).
          </li>
          <li>
            <strong>Ergebnis lesen:</strong> Ampel, Unsicherheit, Konfidenz und die priorisierten Empfehlungen.
          </li>
          <li>
            <strong>Höchstens 1–2 Änderungen</strong> umsetzen, in den Radeinstellungen mit Kommentar speichern.
          </li>
          <li>
            <strong>Testen:</strong> einige Ausfahrten fahren, auf Komfort und Beschwerden achten.
          </li>
          <li>
            <strong>Neu messen und vergleichen</strong> (Vorher/Nachher) – dann die nächste Empfehlung angehen.
          </li>
        </ol>
      </Karte>

      <Aufklapp titel="1 · Rad anlegen und Einstellungen eintragen" offen>
        <ol>
          <li>
            Unten auf <strong>Räder</strong> tippen → <strong>+ Rad hinzufügen</strong>. Namen und Typ wählen (Rennrad, Gravel, MTB Hardtail, MTB Fully, E-Bike mit Unterart). Der Typ bestimmt
            die Zielbereiche.
          </li>
          <li>
            Aktuelle Werte eintragen: Sattelhöhe (Tretlagermitte bis Satteloberkante), Versatz, Neigung, Überhöhung, Reach, Vorbau, Spacer, Kurbellänge, Pedal-/Schuhsystem. Wie man misst,
            steht unter <a href="#/anleitung/manuell">Anleitungen → Manuell messen</a>.
          </li>
          <li>Optional Laufrad-Außendurchmesser und Radstand eintragen – beides dient später als Maßstab für mm-Angaben.</li>
          <li>
            <strong>Speichern.</strong> Jede Änderung landet mit Datum und Kommentar in der <strong>Historie</strong>. Über „Diesen Stand wiederherstellen" kannst du jederzeit zurück.
          </li>
          <li>Hast du mehrere Räder, wählst du das aktive Rad oben in der Kopfzeile.</li>
        </ol>
      </Aufklapp>

      <Aufklapp titel="2 · Rechner (Modus A, ohne Kamera)">
        <ol>
          <li>
            <strong>Rechner</strong> öffnen und Körpergröße, Schrittlänge (barfuß), Armlänge, Schulterbreite und Schuhgröße eingeben.
          </li>
          <li>Beweglichkeit per Finger-Boden-Test bestimmen oder direkt wählen.</li>
          <li>
            Die App zeigt Sattelhöhen nach mehreren Formeln (LeMond, Hamley 109 %, Faustregel) inkl. Korrektur für Kurbellänge, Pedal-/Schuh-Stack und Radtyp, dazu Rahmengröße, Kurbellänge,
            Lenkerbreite, Überhöhung und Reach.
          </li>
          <li>Unter „Ist / Soll" siehst du die Abweichungen deines Rads und konkrete Vorschläge.</li>
          <li>
            Die Formeln sind <strong>Startwerte</strong> – die Feinabstimmung macht die Foto-/Videoanalyse über den Kniewinkel.
          </li>
        </ol>
        <p>
          Bei Beschwerden hilft der <a href="#/symptome">Symptom-Assistent</a>: Beschwerde wählen, Ursachen nacheinander einzeln ausprobieren und abhaken.
        </p>
      </Aufklapp>

      <Aufklapp titel="3 · Vorbereitung für Foto und Video">
        <ul>
          <li>
            <strong>Aufbau:</strong> Rollentrainer – oder ohne: Rad im Türrahmen/an der Wand, Helfer hält, freier Fuß auf einem Hocker gleicher Höhe. Rad mit Wasserwaage waagerecht.{' '}
            <a href="#/anleitung/aufbau">Details</a>
          </li>
          <li>
            <strong>Kamera:</strong> seitlich und rechtwinklig zum Rad, lotrecht, auf Hüft-/Kniehöhe, 2,5–3 m Abstand, 1×-Objektiv (kein Ultraweitwinkel). Ganze Person im Bild.{' '}
            <a href="#/anleitung/kamera">Details</a>
          </li>
          <li>
            <strong>Kleidung:</strong> eng anliegend, Radschuhe an. Ideal sind <a href="#/anleitung/marker">Klebepunkte</a> an Hüfte, Knie, Knöchel, Fußballen, Schulter, Ellbogen und
            Handgelenk.
          </li>
          <li>
            <strong>Fully / E-MTB:</strong> mit Sag messen (Fahrwerk eingefedert, Lockout aus).
          </li>
          <li>Mit der Live-Kamera zeigt eine Libelle oben rechts, ob das Gerät lotrecht steht (grün = ok). Auf iPhone/iPad einmal den Zugriff auf Bewegungssensoren erlauben.</li>
        </ul>
      </Aufklapp>

      <Aufklapp titel="4 · Foto-Analyse (Modus B)">
        <ol>
          <li>
            <strong>Foto</strong> öffnen, sichtbare Körperseite und Bildquelle wählen (Kamera-App/Datei oder Live-Kamera mit Libelle) → „Los geht's".
          </li>
          <li>
            Vier Positionen nacheinander aufnehmen:
            <ul>
              <li>Kurbel unten in Verlängerung des Sitzrohrs (Kniestreckung)</li>
              <li>Kurbel waagerecht vorn auf 3 Uhr (Knielot)</li>
              <li>Kurbel oben (Knie- und Hüftbeugung)</li>
              <li>Hände in normaler Griffposition (Rücken, Schulter, Ellbogen)</li>
            </ul>
            Einzelne Positionen kannst du überspringen.
          </li>
          <li>
            Die Körperpunkte werden automatisch erkannt. <strong>Korrigieren:</strong> Punkt mit dem Finger ziehen – eine Lupe zeigt die genaue Lage. <strong>Fehlt ein Punkt</strong>, tippe
            ihn in der Liste unter dem Bild an und dann an die richtige Stelle im Bild.
          </li>
          <li>
            <strong>Kalibrierung</strong> im 3-Uhr-Bild: „Tretlagermitte" und „Pedalachse" setzen – die Kurbellänge ist dann der Maßstab. Alternativ Laufrad, Radstand oder Zollstock. Ohne
            Kalibrierung schätzt die App mm-Werte aus der Körpergröße (ungenauer).
          </li>
          <li>Unter dem Bild siehst du die Winkel sofort mit Ampel. Am Ende „Auswerten und speichern".</li>
        </ol>
      </Aufklapp>

      <Aufklapp titel="5 · Videoanalyse (Modus C)">
        <h3>Rollentrainer / fixiert</h3>
        <ol>
          <li>
            <strong>Video</strong> → „Rollentrainer / fixiert". Quelle wählen: Video importieren (auch iPhone-Zeitlupe 120/240 fps), Video aufnehmen oder Live-Analyse.
          </li>
          <li>Mindestens 5–10 Kurbelumdrehungen in normaler Trittfrequenz.</li>
          <li>Die App erkennt unteren und oberen Totpunkt automatisch über den Fußpunkt und berechnet die Winkel als Mittelwert ± Streuung über alle Zyklen, dazu die Kniewinkelkurve.</li>
          <li>
            <strong>Live-Analyse:</strong> Skelett, Winkel, Ampel und Senklot vom Knie erscheinen direkt im Kamerabild. Nach mindestens 5 s Treten „Letzte … s auswerten".
          </li>
        </ol>
        <h3>Freie Fahrt (ohne Rollentrainer)</h3>
        <ol>
          <li>Ein Helfer filmt seitlich, während du langsam auf ebener Strecke parallel zur Kamera vorbeifährst (oder er läuft/fährt mit). Mehrere Durchgänge sind gut.</li>
          <li>Die App nutzt nur Frames, in denen du vollständig, scharf, seitlich und groß genug im Bild bist, und zeigt an, wie viele Frames verworfen und wie viele Zyklen ausgewertet wurden.</li>
        </ol>
        <p>
          Nach der Analyse optional <strong>kalibrieren</strong> (Tretlagermitte und Pedalachse im Standbild korrigieren) und „Ergebnis speichern". Videos werden nur gespeichert, wenn du das in
          den Einstellungen einschaltest.
        </p>
      </Aufklapp>

      <Aufklapp titel="6 · Ergebnis verstehen">
        <ul>
          <li>
            <strong>Ampel:</strong> grün = im Zielbereich, gelb = knapp außerhalb, rot = deutlich außerhalb.
          </li>
          <li>
            <strong>± Wert:</strong> Messunsicherheit. Bei 2D-Messungen ca. ±3–5°; Unterschiede darunter sind nicht aussagekräftig.
          </li>
          <li>
            <strong>SD / n</strong> (Video): Streuung über n Tretzyklen.
          </li>
          <li>
            <strong>Konfidenz-Balken:</strong> wie verlässlich der Wert ist (Sichtbarkeit der Punkte, Anzahl, Streuung, Kalibrierung).
          </li>
          <li>
            <strong>Empfehlungen:</strong> konkret mit Richtung und Betrag, z. B. „Sattel ca. 5 mm höher". Sortiert in der Fitting-Reihenfolge Cleats → Sattelhöhe → Versatz → Neigung →
            Reach/Überhöhung → Cockpit. Unter „Jetzt umsetzen" stehen höchstens zwei; der Rest unter „Danach prüfen".
          </li>
          <li>
            <strong>Bilder:</strong> mit Skelett, Winkeln in Ampelfarben und Senklot vom Knie.
          </li>
        </ul>
      </Aufklapp>

      <Aufklapp titel="7 · Änderungen umsetzen, testen, vergleichen">
        <ol>
          <li>Vor jeder Änderung den alten Stand markieren (z. B. Isolierband an der Sattelstütze).</li>
          <li>Nur die 1–2 Empfehlungen unter „Jetzt umsetzen" ändern. Sattelhöhe in Schritten von max. 5 mm.</li>
          <li>
            In den Radeinstellungen den neuen Wert eintragen und einen Kommentar speichern (z. B. „Sattel +5 mm nach Video") – so bleibt alles nachvollziehbar und umkehrbar.
          </li>
          <li>Einige Ausfahrten testen. Bei neuen Beschwerden zurück zum alten Stand.</li>
          <li>
            Neu messen. Unter <strong>Messungen</strong> zwei Messungen anhaken → <strong>Vergleichen</strong>: Werte, Differenzen und Bilder nebeneinander.
          </li>
        </ol>
      </Aufklapp>

      <Aufklapp titel="8 · Bericht, Datensicherung, Installation">
        <ul>
          <li>
            <strong>Bericht/PDF:</strong> in einer Messung „Bericht / PDF" → „Drucken / Als PDF sichern" (iPhone/iPad: Teilen → Drucken, dann mit zwei Fingern aufziehen → als PDF teilen).
          </li>
          <li>
            <strong>Datensicherung:</strong> Einstellungen → „Als JSON exportieren". Auf einem anderen Gerät mit „Import" wiederherstellen. Alle Daten liegen nur auf diesem Gerät – beim
            Löschen der Website-Daten im Browser sind sie weg, daher regelmäßig exportieren.
          </li>
          <li>
            <strong>Als App installieren:</strong> Safari → Teilen → „Zum Home-Bildschirm"; Chrome → Installieren-Symbol in der Adressleiste.
          </li>
          <li>
            <strong>Offline:</strong> Einstellungen → „Modell jetzt für Offline-Nutzung laden". Danach funktioniert alles ohne Internet.
          </li>
          <li>Die Kamera funktioniert nur über HTTPS (bei der veröffentlichten Version automatisch).</li>
        </ul>
      </Aufklapp>

      <Aufklapp titel="Tipps & Problemlösung">
        <ul>
          <li>
            <strong>Punkte springen oder fehlen:</strong> mehr Licht, eng anliegende Kleidung, Klebepunkte, ruhiger Hintergrund. Punkte im Foto manuell korrigieren.
          </li>
          <li>
            <strong>„Keine vollständigen Tretzyklen gefunden":</strong> längeres Video, ganze Person inkl. Füßen im Bild, Kamera ruhig und seitlich.
          </li>
          <li>
            <strong>Freie Fahrt: viele Frames verworfen:</strong> langsamer fahren, näher an der Kamera vorbei, Zeitlupe und gutes Licht verwenden.
          </li>
          <li>
            <strong>Analyse zu langsam:</strong> Einstellungen → Modell „Lite" oder Analysedichte 15/s.
          </li>
          <li>
            <strong>Werte wirken unplausibel:</strong> Kamera wirklich seitlich und lotrecht? Richtige Körperseite gewählt? Rad waagerecht?
          </li>
          <li>
            <strong>Beide Seiten messen:</strong> Links und rechts können sich unterscheiden (Beinlänge, Cleats).
          </li>
        </ul>
      </Aufklapp>

      <Hinweis art="warnung">{ARZT_HINWEIS}</Hinweis>
    </div>
  );
}
