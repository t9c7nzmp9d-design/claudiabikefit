import { Aufklapp, Hinweis } from '../komponenten/Basis';
import { ARZT_HINWEIS } from '../../core/symptome';

export function Anleitung({ abschnitt }: { abschnitt?: string }) {
  return (
    <div class="stapel">
      <h1>Anleitungen</h1>
      <Aufklapp titel="Aufbau ohne Rollentrainer" offen={!abschnitt || abschnitt === 'aufbau'}>
        <ul>
          <li>
            <strong>Im Türrahmen:</strong> Rad in den Türrahmen stellen, du stützt dich mit den Händen oder Ellbogen leicht am Rahmen ab – oder ein Helfer hält das Rad am Sattel und Lenker
            fest.
          </li>
          <li>
            <strong>An der Wand:</strong> Rad auf ebenem Boden, eine Schulter/Hand leicht an der Wand abstützen. Lenker gerade halten.
          </li>
          <li>
            <strong>Hocker:</strong> Den nicht gemessenen Fuß auf einen Hocker gleicher Höhe wie das untere Pedal stellen, damit du normal und gerade sitzt statt dich zur Seite zu lehnen.
          </li>
          <li>
            <strong>Waagerecht:</strong> Wasserwaage auf Oberrohr bzw. zwischen beiden Achsen. Ggf. Brettchen unter ein Rad legen, bis beide Achsen gleich hoch sind (wie auf der Straße).
          </li>
          <li>
            <strong>Fully/E-MTB:</strong> Mit Sag messen – Fahrwerk einfedern lassen, Lockout aus.
          </li>
          <li>Normale Radkleidung und deine Radschuhe tragen, eng anliegend (Hose, Trikot), damit Gelenke erkennbar sind.</li>
        </ul>
      </Aufklapp>

      <Aufklapp titel="Kamera richtig aufstellen" offen={abschnitt === 'kamera'}>
        <ul>
          <li>Seitlich, genau rechtwinklig zum Rad. Objektivhöhe etwa auf Hüft- bis Kniehöhe (ca. 70–90 cm).</li>
          <li>Abstand 2,5–3 m, damit Weitwinkel-Verzerrungen klein bleiben. Kein Ultraweitwinkel (0,5×) verwenden, lieber 1× oder 2×.</li>
          <li>Kamera lotrecht: Die App zeigt beim Live-Bild eine Libelle. Stativ oder Bücherstapel verwenden.</li>
          <li>Ganze Person inkl. Füßen und Händen im Bild, Fahrer möglichst groß.</li>
          <li>Gute, gleichmäßige Beleuchtung, ruhiger Hintergrund. Gegenlicht vermeiden.</li>
          <li>Die Körperseite zur Kamera wählen (meist rechts, Antriebsseite). Beide Seiten können sich unterscheiden!</li>
          <li>Für Videos: Zeitlupe (120/240 fps) am iPhone reduziert Bewegungsunschärfe. Videos werden lokal analysiert.</li>
        </ul>
      </Aufklapp>

      <Aufklapp titel="Klebepunkte (Marker)" offen={abschnitt === 'marker'}>
        <p>Kontrastreiche Klebepunkte (z. B. runde Etiketten, 15–20 mm) verbessern Erkennung und manuelle Korrektur:</p>
        <ul>
          <li>
            <strong>Trochanter major</strong> (Hüfte): Knochenvorsprung seitlich am Oberschenkel – beim Bein-Kreisen tastbar.
          </li>
          <li>
            <strong>Knie außen</strong>: Kniegelenkspalt seitlich (Epicondylus lateralis).
          </li>
          <li>
            <strong>Knöchel außen</strong> (Malleolus lateralis).
          </li>
          <li>
            <strong>Großzehengrundgelenk</strong>: auf dem Schuh markieren (für Cleat-Position und Knielot).
          </li>
          <li>
            <strong>Schulter</strong> (Akromion), <strong>Ellbogen</strong> (Epicondylus lateralis), <strong>Handgelenk</strong> (Processus styloideus ulnae).
          </li>
        </ul>
      </Aufklapp>

      <Aufklapp titel="Manuell messen: Senklot, Wasserwaage, Zollstock" offen={abschnitt === 'manuell'}>
        <h3>Sattelhöhe</h3>
        <ol>
          <li>Kurbel in Verlängerung des Sitzrohrs stellen.</li>
          <li>Zollstock von der Tretlagermitte entlang des Sitzrohrs bis zur Satteloberkante (Mitte der Sitzfläche, dort wo die Sitzknochen aufliegen) anlegen.</li>
        </ol>
        <h3>Sattelversatz</h3>
        <ol>
          <li>Rad waagerecht ausrichten (Wasserwaage).</li>
          <li>Senklot (Faden mit Gewicht, z. B. Mutter) von der Sattelspitze herablassen.</li>
          <li>Horizontalen Abstand vom Lot zur Tretlagermitte messen.</li>
        </ol>
        <h3>Knielot (KOPS)</h3>
        <ol>
          <li>Normal auf dem Rad sitzen (siehe Aufbau), Kurbel waagerecht nach vorn (3 Uhr).</li>
          <li>Senklot von der Knievorderseite unterhalb der Kniescheibe bzw. vom Kniegelenkspalt außen herablassen.</li>
          <li>Abstand zur Pedalachse ablesen (Helfer oder Foto). Startwert ±20 mm, Feinabstimmung nach Gefühl.</li>
        </ol>
        <h3>Sattelneigung</h3>
        <ol>
          <li>Rad waagerecht ausrichten.</li>
          <li>Wasserwaage (oder Handy-Wasserwaage) längs auf den Sattel legen – bei Sätteln mit Mulde ein gerades Brett über Nase und Heck.</li>
        </ol>
        <h3>Überhöhung Sattel–Lenker</h3>
        <ol>
          <li>Rad waagerecht. Lange Wasserwaage/Latte waagerecht von der Satteloberkante nach vorn über den Lenker halten.</li>
          <li>Abstand von der Latte zur Lenkeroberkante (Mitte) messen = Überhöhung.</li>
        </ol>
        <h3>Reach Sattelspitze–Lenker</h3>
        <ol>
          <li>Zollstock von der Sattelspitze bis zur Lenkermitte (Oberkante, Mitte des Vorbaus) anlegen.</li>
        </ol>
        <h3>Cleats</h3>
        <ol>
          <li>Großzehengrundgelenk innen und Kleinzehengrundgelenk außen am Fuß ertasten, auf dem Schuh markieren.</li>
          <li>Cleat-Mitte etwa unter der Verbindungslinie bzw. leicht dahinter ausrichten.</li>
          <li>Drehung nach natürlicher Fußstellung: im Sitzen Beine locker hängen lassen und Fußstellung beobachten.</li>
        </ol>
      </Aufklapp>

      <Aufklapp titel="Wie genau ist das?">
        <p>
          2D-Messungen aus einem Bild haben eine typische Unsicherheit von ±3–5°, abhängig von Kameraposition, Kleidung und Landmarken-Erkennung. Die App zeigt zu jedem Wert die
          Unsicherheit und einen Konfidenzwert an. Mehrere Zyklen (Video) verringern zufällige Fehler, aber nicht systematische (z. B. schräge Kamera).
        </p>
        <p>mm-Werte (Knielot, Empfehlungen) brauchen eine Kalibrierung: bekannte Strecke im Bild markieren oder Laufrad/Radstand nutzen. Ohne Kalibrierung schätzt die App den Maßstab aus der Körpergröße (ungenauer).</p>
      </Aufklapp>
      <Hinweis art="warnung">{ARZT_HINWEIS}</Hinweis>
    </div>
  );
}
