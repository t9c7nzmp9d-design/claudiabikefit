// Zentrale Datentypen. Keine Abhängigkeiten zu UI, Kamera oder Speicher.

export type RadTyp = 'rennrad' | 'gravel' | 'mtb_hardtail' | 'mtb_fully' | 'ebike';
export type EBikeUnterart = 'trekking_city' | 'emtb' | 'egravel_road';

/** Pro Rad gespeicherte Einstellungen. Alle Längen in mm, Winkel in Grad. */
export interface Einstellungen {
  /** Tretlagermitte bis Satteloberkante, entlang Sitzrohr */
  sattelhoeheMm?: number;
  /** Horizontaler Abstand Sattelspitze hinter Tretlagermitte (positiv = hinter dem Tretlager) */
  sattelversatzMm?: number;
  /** Sattelneigung, negativ = Nase nach unten */
  sattelneigungGrad?: number;
  /** Höhendifferenz Satteloberkante – Lenkeroberkante (positiv = Sattel höher) */
  ueberhoehungMm?: number;
  /** Sattelspitze bis Lenkermitte */
  reachSattelLenkerMm?: number;
  vorbaulaengeMm?: number;
  vorbauwinkelGrad?: number;
  spacerMm?: number;
  kurbellaengeMm?: number;
  lenkerbreiteMm?: number;
  pedalsystem?: string;
  schuhsystem?: string;
  /** Pedal- plus Sohlenaufbau (Stack) in mm */
  stackPedalSchuhMm?: number;
  notizen?: string;
}

export interface HistorieEintrag {
  id: string;
  datum: string; // ISO
  einstellungen: Einstellungen;
  kommentar?: string;
}

export interface Rad {
  id: string;
  name: string;
  typ: RadTyp;
  unterart?: EBikeUnterart;
  einstellungen: Einstellungen;
  historie: HistorieEintrag[];
  laufradDurchmesserMm?: number;
  radstandMm?: number;
  erstellt: string;
  geaendert: string;
}

export type Beweglichkeit = 'gering' | 'mittel' | 'gut';

export interface Koerpermasse {
  groesseCm?: number;
  schrittlaengeCm?: number;
  armlaengeCm?: number;
  schulterbreiteCm?: number;
  schuhgroesseEU?: number;
  /** Finger-Boden-Abstand im Stehen mit gestreckten Beinen; negativ = Handflächen weiter als Boden */
  fingerBodenCm?: number;
  beweglichkeit?: Beweglichkeit;
}

export type PunktName =
  | 'schulter'
  | 'ellbogen'
  | 'handgelenk'
  | 'huefte'
  | 'knie'
  | 'knoechel'
  | 'ferse'
  | 'fussspitze'
  | 'pedal'
  | 'tretlager';

export interface Punkt {
  /** Pixelkoordinaten im Bild (x nach rechts, y nach unten) */
  x: number;
  y: number;
  /** 0..1, bei manuell gesetzten Punkten 1 */
  sichtbarkeit: number;
  manuell?: boolean;
}

export type Pose = Partial<Record<PunktName, Punkt>>;

export type MetrikId =
  | 'knieUT'
  | 'knieOT'
  | 'hueftOT'
  | 'ruecken'
  | 'schulter'
  | 'ellbogen'
  | 'knielot'
  | 'fussUT';

export interface Messwert {
  metrik: MetrikId;
  wert: number;
  /** Standardabweichung über mehrere Zyklen (Video) */
  streuung?: number;
  /** Anzahl ausgewerteter Zyklen/Bilder */
  n?: number;
  /** Messunsicherheit ± in Einheit der Metrik */
  unsicherheit: number;
  /** 0..1 */
  konfidenz: number;
}

export type Ampel = 'gruen' | 'gelb' | 'rot' | 'grau';

/** Zwei Bildpunkte mit bekanntem realen Abstand */
export interface Kalibrierung {
  art: 'strecke' | 'kurbel' | 'laufrad' | 'radstand';
  p1: { x: number; y: number };
  p2: { x: number; y: number };
  mm: number;
}

export interface Segmente {
  oberschenkelMm?: number;
  unterschenkelMm?: number;
  rumpfMm?: number;
  oberarmMm?: number;
  unterarmMm?: number;
  /** true, wenn aus Körpergröße geschätzt statt kalibriert */
  geschaetzt?: boolean;
}

export type MessModus = 'rechner' | 'foto' | 'video_fix' | 'video_frei';
export type Seite = 'links' | 'rechts';

export interface MessBild {
  titel: string;
  /** 'ut' | 'drei_uhr' | 'ot' | 'griff' */
  position?: 'ut' | 'drei_uhr' | 'ot' | 'griff';
  dataUrl: string;
  breite: number;
  hoehe: number;
  pose: Pose;
}

export interface KniewinkelKurve {
  /** Kurbelphase 0..360° ab oberem Totpunkt */
  phase: number[];
  mittel: number[];
  sd: number[];
}

export interface VideoStatistik {
  frames: number;
  verwendet: number;
  verworfen: number;
  zyklen: number;
  verwerfGruende?: Record<string, number>;
}

export interface Messung {
  id: string;
  radId: string;
  datum: string;
  modus: MessModus;
  seite: Seite;
  werte: Messwert[];
  bilder: MessBild[];
  segmente?: Segmente;
  kalibrierung?: Kalibrierung;
  kurve?: KniewinkelKurve;
  statistik?: VideoStatistik;
  /** Snapshot der Radeinstellungen zum Messzeitpunkt */
  einstellungen?: Einstellungen;
  notiz?: string;
  videoId?: string;
  /** Winkel Schulter→Handgelenk zur Horizontalen */
  armWinkelGrad?: number;
  /** mm/px des Kalibrierbilds (falls kalibriert) */
  mmProPx?: number;
}
