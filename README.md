# BikeFit – Bike-Fitting in Eigenregie

Progressive Web App für das Bike-Fitting im Browser: Rechner, Foto- und Videoanalyse mit
automatischer Posenerkennung (MediaPipe), Ampel-Bewertung und konkreten, priorisierten
Empfehlungen. Läuft auf iPad, iPhone (Safari) und Desktop (Chrome) – **ohne Backend**.
Alle Daten und Videos bleiben auf dem Gerät.

> ⚠️ Die App ersetzt kein professionelles Bike-Fitting und keine ärztliche Untersuchung.

## Funktionen

| Bereich | Inhalt |
|---|---|
| **Räder** | Mehrere Räder (Rennrad, Gravel, MTB Hardtail, MTB Fully, E-Bike mit Unterart). Einstellungen mit Historie (Datum, Kommentar, Wiederherstellen). |
| **Modus A – Rechner** | Körpermaße, Beweglichkeitstest, Sattelhöhe nach LeMond / Hamley 109 % / Faustregel mit Korrektur für Kurbellänge, Pedal-/Schuh-Stack und Radtyp; Rahmengröße, Lenkerbreite, Kurbel, Überhöhung, Reach; Ist/Soll-Vergleich; Symptom-Assistent; Messanleitungen (Senklot, Wasserwaage, Zollstock). |
| **Modus B – Foto** | Geführte Aufnahme von 4 Standbildern (UT, 3 Uhr, OT, Griff), auch ohne Rollentrainer. Automatische Landmarks; jeder Punkt per Drag-and-Drop mit Lupe korrigierbar oder komplett manuell setzbar. Kalibrierung über Kurbellänge, Laufrad, Radstand oder Zollstock. |
| **Modus C – Video** | *Rollentrainer/fixiert:* Live-Analyse mit Overlay, Aufnahme oder Import (auch iPhone-Zeitlupe). UT/OT automatisch über den Fußpunkt, Mittelwert ± Streuung über alle Zyklen, Kniewinkelkurve. *Freie Fahrt:* Qualitätsscore je Frame (Sichtbarkeit, Vollständigkeit, Seitansicht, Größe, Schärfe), ungeeignete Frames werden verworfen und gezählt. |
| **Ergebnis** | Wert ± Unsicherheit, Zielbereich, Ampel, Konfidenz. Empfehlungen mit Richtung und Betrag (Winkel → mm über gemessene Segmentlängen), priorisiert: Cleats → Sattelhöhe → Versatz → Neigung → Reach/Überhöhung → Cockpit, max. 2 gleichzeitig. Vorher/Nachher-Vergleich, druckbarer Bericht (PDF). |
| **Daten** | IndexedDB, Export/Import als JSON, Videos optional speichern (Standard: aus). PWA, offline nutzbar. |

## Nutzung – Vorgehensweise

Grundprinzip: **messen → höchstens 1–2 Dinge ändern → testen → neu messen → vergleichen.**

1. **Rad anlegen** (Typ bestimmt die Zielbereiche) und aktuelle Einstellungen eintragen – jede
   Änderung wird mit Datum und Kommentar in der Historie gespeichert und ist umkehrbar.
2. **Rechner:** Körpermaße und Beweglichkeit eingeben → Startwerte und Ist/Soll-Vergleich.
3. **Messen:** Foto-Analyse (4 Standbilder) oder Video (Rollentrainer/Live oder freie Fahrt).
   Punkte bei Bedarf per Drag-and-Drop korrigieren, im 3-Uhr-Bild kalibrieren.
4. **Ergebnis lesen:** Ampel, ± Unsicherheit, Konfidenz, priorisierte Empfehlungen mit Betrag.
5. **Höchstens 1–2 Änderungen** umsetzen, alten Stand markieren, in den Radeinstellungen speichern.
6. **Testen**, dann neu messen und unter *Messungen* zwei Messungen **vergleichen**.
7. Bericht als PDF drucken, Daten regelmäßig unter *Einstellungen* als JSON exportieren.

Die ausführliche Anleitung steht in der App unter **Einstellungen → „Anleitung & Vorgehensweise"**
(bzw. `#/hilfe`).

## Start (Entwicklung)

Voraussetzung: Node.js 20 oder neuer.

```bash
npm install
npm run dev
```

Die Entwicklungsumgebung läuft unter `http://localhost:5173`. `npm run dev` startet mit `--host`, damit
du die App auch im WLAN erreichst – **die Kamera funktioniert auf iPhone/iPad aber nur über HTTPS**
(siehe unten).

Tests (Vitest, synthetische Landmark-Sets mit bekannten Winkeln):

```bash
npm test
```

## Build

```bash
npm run build
npm run preview
```

Das Ergebnis liegt in `dist/` und ist eine rein statische Website. Vor dem Build werden die
MediaPipe-WASM-Dateien automatisch aus `node_modules` nach `public/mediapipe/wasm` kopiert
(`scripts/copy-wasm.mjs`), damit sie lokal ausgeliefert und offline gecacht werden.

## Deployment auf GitHub Pages

1. Repository auf GitHub → *Settings → Pages → Source*: **GitHub Actions** wählen.
2. Auf `main` pushen. Der Workflow `.github/workflows/pages.yml` testet, baut (mit
   `BASE=/<repo-name>/`) und veröffentlicht die App unter
   `https://<benutzer>.github.io/<repo-name>/`.

Manuell für einen anderen Pfad bauen:

```bash
BASE=/mein-pfad/ npm run build
```

Andere statische Hoster (Netlify, Cloudflare Pages, eigener Webserver) funktionieren ebenso – einfach
den Inhalt von `dist/` ausliefern.

### HTTPS ist Pflicht für die Kamera

Browser geben Kamera und Lagesensor nur in einem *sicheren Kontext* frei: **HTTPS** oder `localhost`.
GitHub Pages liefert automatisch HTTPS. Zum Testen im lokalen Netz auf dem iPhone z. B. einen Tunnel
(etwa `cloudflared` oder `ngrok`) oder ein lokales Zertifikat verwenden. Ohne HTTPS funktionieren
Rechner, Foto-/Video-Import und Auswertung trotzdem – nur die Live-Kamera nicht.

### Als App installieren

- **iPhone/iPad (Safari):** Teilen → „Zum Home-Bildschirm".
- **Chrome (Desktop/Android):** Installieren-Symbol in der Adressleiste.

Beim ersten Start einer Analyse wird das Posenmodell (ca. 6–30 MB je nach Variante) einmalig von
`storage.googleapis.com` geladen und im Cache gespeichert. Danach funktioniert alles offline. Unter
*Einstellungen* lässt sich das Modell vorab laden und die Variante (Lite/Full/Heavy) wählen.

## Zielbereiche anpassen

Alle Soll-Bereiche, Toleranzen und Faustregeln stehen in **`src/config/zielbereiche.ts`** –
kommentiert und nach Radtyp gegliedert (inkl. E-Bike-Unterarten). Die Ampeln, Empfehlungen und der
Rechner lesen ausschließlich aus dieser Datei. Nach einer Änderung `npm test` und `npm run build`
ausführen.

## Projektstruktur

```
src/
  config/zielbereiche.ts   Zielbereiche, Rechner-Konstanten, Prioritäten (anpassbar)
  core/                    reine, getestete Logik ohne UI/Kamera
    geometrie.ts           Winkel, Kosinussatz, Zweigelenk-IK
    metriken.ts            Metriken aus einer Pose, Segmentlängen
    bewertung.ts           Ampel, Zielwert, Unsicherheit, Konfidenz
    empfehlungen.ts        Winkel → mm, Empfehlungen, Priorisierung
    rechner.ts             Modus A: Formeln, Ist/Soll
    zyklen.ts              Tretzyklus-Erkennung, Statistik, Kniewinkelkurve
    qualitaet.ts           Frame-Qualität (freie Fahrt)
    oneEuro.ts             One-Euro-Filter zur Glättung
    kalibrierung.ts, lage.ts, schaerfe.ts, mapping.ts, symptome.ts, auswertung.ts
  pose/                    MediaPipe, Kamera, Videoanalyse (Browser-APIs)
  data/                    IndexedDB, Export/Import
  ui/                      Preact-Oberfläche (Seiten, Komponenten, CSS)
tests/                     Vitest + synthetische Posen und Tretsimulation
```

## Messgenauigkeit

2D-Analysen haben typischerweise ±3–5° Unsicherheit (Kameraposition, Kleidung, Erkennung). Die App
zeigt zu jedem Wert Unsicherheit und Konfidenz. mm-Angaben brauchen eine Kalibrierung; ohne sie
wird der Maßstab aus der Körpergröße geschätzt und als unsicherer markiert. Mehr Genauigkeit:
Kamera lotrecht auf Hüft-/Kniehöhe in 2,5–3 m Abstand, Klebepunkte, eng anliegende Kleidung,
mehrere Zyklen.

## Datenschutz

- Keine Uploads, kein Tracking, keine Cookies, keine Analytics.
- Einziger externer Request: einmaliges Laden des Posenmodells (danach aus dem Cache).
- Videos werden standardmäßig nicht gespeichert, nur Messwerte und einzelne Standbilder.
- Alle Daten liegen in der IndexedDB des Browsers; Export/Import als JSON unter *Einstellungen*.
