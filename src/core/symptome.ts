// Symptom-Assistent: Beschwerde → wahrscheinliche Ursachen → einzelne Schritte zum Ausprobieren.
import type { Kategorie } from '../config/zielbereiche';

export interface Ursache {
  text: string;
  /** Einzelner Schritt, den man isoliert ausprobieren kann */
  schritt: string;
  kategorie: Kategorie;
}

export interface Symptom {
  id: string;
  titel: string;
  ursachen: Ursache[];
  arztHinweis?: string;
}

export const SYMPTOME: Symptom[] = [
  {
    id: 'knie_vorn',
    titel: 'Knie vorne (Kniescheibe)',
    ursachen: [
      { text: 'Sattel zu tief – Knie wird stark gebeugt belastet', schritt: 'Sattel 3–5 mm höher stellen und 2–3 Ausfahrten testen.', kategorie: 'sattelhoehe' },
      { text: 'Sattel zu weit vorn', schritt: 'Sattel 5 mm nach hinten (danach Sattelhöhe prüfen).', kategorie: 'versatz' },
      { text: 'Kurbel zu lang – zu starke Beugung oben', schritt: 'Kniewinkel am OT messen; bei < 70° kürzere Kurbel erwägen.', kategorie: 'sattelhoehe' },
      { text: 'Zu große Gänge / niedrige Trittfrequenz', schritt: 'Trittfrequenz um 5–10 U/min erhöhen, leichtere Gänge wählen.', kategorie: 'cleats' }
    ]
  },
  {
    id: 'knie_hinten',
    titel: 'Knie hinten (Kniekehle)',
    ursachen: [
      { text: 'Sattel zu hoch – Bein wird überstreckt', schritt: 'Sattel 3–5 mm tiefer stellen.', kategorie: 'sattelhoehe' },
      { text: 'Sattel zu weit hinten', schritt: 'Sattel 5 mm nach vorn.', kategorie: 'versatz' },
      { text: 'Cleats zu weit hinten / Ferse fällt stark ab', schritt: 'Cleats 2–3 mm nach vorn versetzen.', kategorie: 'cleats' }
    ]
  },
  {
    id: 'knie_aussen',
    titel: 'Knie außen (Außenband, IT-Band)',
    ursachen: [
      { text: 'Cleat-Drehung zwingt den Fuß in falsche Stellung (Ferse zu weit innen)', schritt: 'Cleat so drehen, dass die Ferse etwas mehr nach außen kann, oder Cleats mit mehr Bewegungsfreiheit (Float) testen.', kategorie: 'cleats' },
      { text: 'Stand zu schmal (Q-Faktor)', schritt: 'Cleats seitlich nach innen versetzen (Fuß weiter außen) oder Pedalachsen-Spacer.', kategorie: 'cleats' },
      { text: 'Sattel zu hoch', schritt: 'Sattel 3 mm tiefer.', kategorie: 'sattelhoehe' }
    ]
  },
  {
    id: 'knie_innen',
    titel: 'Knie innen',
    ursachen: [
      { text: 'Ferse zu weit außen durch Cleat-Drehung', schritt: 'Cleat so drehen, dass die Ferse etwas weiter nach innen kann.', kategorie: 'cleats' },
      { text: 'Stand zu breit', schritt: 'Cleats seitlich nach außen versetzen (Fuß näher an die Kurbel).', kategorie: 'cleats' },
      { text: 'Fußgewölbe knickt ein', schritt: 'Einlegesohlen mit Fußgewölbestütze oder Keile (Wedges) testen.', kategorie: 'cleats' }
    ]
  },
  {
    id: 'nacken',
    titel: 'Nacken / Schultern',
    ursachen: [
      { text: 'Lenker zu tief (zu viel Überhöhung)', schritt: '10 mm Spacer unter den Vorbau.', kategorie: 'reach_ueberhoehung' },
      { text: 'Reach zu lang – Kopf muss weit nach oben', schritt: 'Vorbau 10 mm kürzer.', kategorie: 'reach_ueberhoehung' },
      { text: 'Lenker zu breit/zu schmal', schritt: 'Lenkerbreite ≈ Schulterbreite prüfen.', kategorie: 'cockpit' },
      { text: 'Verkrampfte Haltung, durchgestreckte Arme', schritt: 'Bewusst Ellbogen leicht beugen und Schultern fallen lassen.', kategorie: 'cockpit' }
    ]
  },
  {
    id: 'haende',
    titel: 'Taube Hände / Handgelenke',
    ursachen: [
      { text: 'Zu viel Gewicht auf den Händen (Sattelnase zeigt nach unten)', schritt: 'Sattel waagerecht stellen (Wasserwaage).', kategorie: 'neigung' },
      { text: 'Sattel zu weit vorn', schritt: 'Sattel 5 mm nach hinten – Gewicht wandert auf das Gesäß.', kategorie: 'versatz' },
      { text: 'Lenker zu tief / Reach zu lang', schritt: '10 mm Spacer mehr oder Vorbau 10 mm kürzer.', kategorie: 'reach_ueberhoehung' },
      { text: 'Hebel/Griffe abgeknickt', schritt: 'Hebel bzw. Bremsgriffe so drehen, dass das Handgelenk gerade bleibt; ergonomische Griffe (MTB) testen.', kategorie: 'cockpit' }
    ]
  },
  {
    id: 'sitz',
    titel: 'Sitzbeschwerden / Taubheit im Schritt',
    ursachen: [
      { text: 'Sattelneigung ungünstig', schritt: 'Sattelneigung in 0,5°-Schritten ändern (meist 0° bis −2°).', kategorie: 'neigung' },
      { text: 'Sattel zu hoch – Becken kippt hin und her', schritt: 'Sattel 3–5 mm tiefer; Hüfte von hinten beobachten lassen.', kategorie: 'sattelhoehe' },
      { text: 'Sattelbreite passt nicht zu den Sitzknochen', schritt: 'Sitzknochenabstand messen (Wellpappe-Test) und Sattelbreite vergleichen.', kategorie: 'neigung' },
      { text: 'Zu starke Überhöhung → Druck auf den Dammbereich', schritt: '10 mm Spacer mehr.', kategorie: 'reach_ueberhoehung' }
    ],
    arztHinweis: 'Bei anhaltender Taubheit im Genitalbereich ärztlich abklären lassen.'
  },
  {
    id: 'ruecken',
    titel: 'Unterer Rücken',
    ursachen: [
      { text: 'Reach zu lang / Überhöhung zu groß', schritt: 'Vorbau 10 mm kürzer oder 10 mm Spacer mehr.', kategorie: 'reach_ueberhoehung' },
      { text: 'Sattel zu hoch – Becken kippt', schritt: 'Sattel 3–5 mm tiefer.', kategorie: 'sattelhoehe' },
      { text: 'Schwache Rumpfmuskulatur / geringe Beweglichkeit', schritt: 'Rumpfkräftigung und Dehnung der hinteren Oberschenkel (2–3× pro Woche).', kategorie: 'reach_ueberhoehung' }
    ]
  },
  {
    id: 'zehen',
    titel: 'Taube Zehen / brennende Füße',
    ursachen: [
      { text: 'Schuhe zu eng oder zu fest geschlossen', schritt: 'Verschluss vorne lockern, ggf. breitere Schuhe.', kategorie: 'cleats' },
      { text: 'Cleats zu weit vorn – Druck auf Mittelfußköpfchen', schritt: 'Cleats 2–3 mm nach hinten versetzen.', kategorie: 'cleats' },
      { text: 'Fehlende Gewölbeunterstützung', schritt: 'Einlegesohlen mit Pelotte testen.', kategorie: 'cleats' }
    ]
  }
];

export const ARZT_HINWEIS =
  'Diese App ersetzt kein professionelles Bike-Fitting und keine ärztliche oder physiotherapeutische Untersuchung. Bei starken, anhaltenden oder plötzlich auftretenden Beschwerden, Schwellungen oder Taubheit bitte ärztlich abklären lassen.';
