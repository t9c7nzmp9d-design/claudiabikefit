// Modus B: Geführte Foto-Analyse (4 Standbilder), Landmarks per MediaPipe, manuell korrigierbar.
import { useState } from 'preact/hooks';
import type { Kalibrierung, Messung, Pose, PunktName, Seite } from '../../core/types';
import { POSITION_INFO, metrikenFuerPosition, type Position } from '../../core/metriken';
import { fotosAuswerten } from '../../core/auswertung';
import { mmProPixel } from '../../core/kalibrierung';
import { erkenneSeite, poseAusLandmarks, SKELETT } from '../../core/mapping';
import { ampel } from '../../core/bewertung';
import { METRIK_INFO, zieleFuer } from '../../config/zielbereiche';
import { bildNormieren, ladeBild } from '../../pose/kamera';
import { erkenneBild, holeLandmarker } from '../../pose/landmarker';
import { neueId, speichereMessung } from '../../data/db';
import { gehe, useZustand, zahl } from '../store';
import { AmpelPunkt, Hinweis, Karte, Segmente, Fortschritt } from '../komponenten/Basis';
import { PunktEditor } from '../komponenten/PunktEditor';
import { KameraAnsicht } from '../komponenten/KameraAnsicht';
import { PUNKT_DEFS, labelsFuer } from '../komponenten/Ergebnis';
import { KalibrierFelder, standardKalibrierung } from '../komponenten/Kalibrierung';

const POSITIONEN: Position[] = ['ut', 'drei_uhr', 'ot', 'griff'];

interface FotoDaten {
  bild: { dataUrl: string; breite: number; hoehe: number };
  pose: Pose;
  erkannt: boolean;
}

export function Foto() {
  const { app, aktivesRad } = useZustand();
  const ziele = zieleFuer(aktivesRad?.typ ?? 'rennrad', aktivesRad?.unterart);
  const [schritt, setSchritt] = useState<number>(-1);
  const [seite, setSeite] = useState<Seite | 'auto'>('auto');
  const [fotos, setFotos] = useState<Partial<Record<Position, FotoDaten>>>({});
  const [quelle, setQuelle] = useState<'datei' | 'kamera'>('datei');
  const [laedt, setLaedt] = useState<{ p: number; text: string }>();
  const [fehler, setFehler] = useState<string>();
  const [setzen, setSetzen] = useState<string | null>(null);
  const [kal, setKal] = useState<Kalibrierung | undefined>();

  const pos = POSITIONEN[schritt];
  const aktuell = pos ? fotos[pos] : undefined;

  const verarbeite = async (canvas: HTMLCanvasElement | HTMLImageElement) => {
    setFehler(undefined);
    const { canvas: c, dataUrl } = canvas instanceof HTMLImageElement ? bildNormieren(canvas) : bildNormierenCanvas(canvas);
    const bild = { dataUrl, breite: c.width, hoehe: c.height };
    let pose: Pose = {};
    let erkannt = false;
    try {
      setLaedt({ p: 0, text: 'Posenmodell wird geladen …' });
      await holeLandmarker(app.modell, 'IMAGE', (p) => setLaedt({ p, text: `Modell wird geladen (einmalig) … ${Math.round(p * 100)} %` }));
      setLaedt({ p: 1, text: 'Erkenne Körperpunkte …' });
      const lm = await erkenneBild(app.modell, c);
      if (lm) {
        const s = seite === 'auto' ? erkenneSeite(lm) : seite;
        if (seite === 'auto') setSeite(s);
        pose = poseAusLandmarks(lm, s, c.width, c.height);
        erkannt = true;
      } else setFehler('Keine Person erkannt. Setze die Punkte manuell: Punkt in der Liste antippen, dann ins Bild tippen.');
    } catch (e) {
      setFehler(`Automatische Erkennung nicht möglich (${e instanceof Error ? e.message : e}). Punkte bitte manuell setzen.`);
    } finally {
      setLaedt(undefined);
    }
    // Für 3-Uhr-Bild Kalibrierpunkte vorbelegen
    if (pos === 'drei_uhr' && !kal) setKal(standardKalibrierung(aktivesRad, bild.breite, bild.hoehe, pose));
    setFotos((f) => ({ ...f, [pos!]: { bild, pose, erkannt } }));
  };

  const dateiGewaehlt = async (e: Event) => {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    (e.currentTarget as HTMLInputElement).value = '';
    if (!f) return;
    try {
      await verarbeite(await ladeBild(f));
    } catch (err) {
      setFehler(err instanceof Error ? err.message : String(err));
    }
  };

  const punktAendern = (key: string, p: { x: number; y: number }) => {
    if (key === 'kal1' || key === 'kal2') {
      if (kal) setKal({ ...kal, [key === 'kal1' ? 'p1' : 'p2']: p });
      return;
    }
    if (!pos || !aktuell) return;
    const pose = { ...aktuell.pose, [key]: { x: p.x, y: p.y, sichtbarkeit: 1, manuell: true } };
    setFotos({ ...fotos, [pos]: { ...aktuell, pose } });
    // Bei Kurbel-Kalibrierung Tretlager/Pedal mitführen
    if (kal?.art === 'kurbel' && (key === 'tretlager' || key === 'pedal')) setKal({ ...kal, [key === 'tretlager' ? 'p1' : 'p2']: p });
  };

  const auswerten = async () => {
    const liste = POSITIONEN.filter((p) => fotos[p]).map((p) => ({ position: p, pose: fotos[p]!.pose }));
    const mm = mmProPixel(kal);
    const a = fotosAuswerten(liste, { mmProPx: mm, koerpergroesseCm: app.koerper.groesseCm });
    const m: Messung = {
      id: neueId(),
      radId: aktivesRad!.id,
      datum: new Date().toISOString(),
      modus: 'foto',
      seite: seite === 'auto' ? 'rechts' : seite,
      werte: a.werte,
      bilder: POSITIONEN.filter((p) => fotos[p]).map((p) => ({ titel: POSITION_INFO[p].titel, position: p, ...fotos[p]!.bild, pose: fotos[p]!.pose })),
      segmente: a.segmente,
      kalibrierung: kal && mm ? kal : undefined,
      mmProPx: mm,
      armWinkelGrad: a.armWinkelGrad,
      einstellungen: { ...aktivesRad!.einstellungen }
    };
    await speichereMessung(m);
    gehe(`messung/${m.id}`);
  };

  if (!aktivesRad) {
    return (
      <Hinweis>
        Bitte zuerst ein Rad anlegen. <a href="#/raeder?neu=1">Rad anlegen</a>
      </Hinweis>
    );
  }

  // ---------------- Vorbereitung ----------------
  if (schritt < 0) {
    return (
      <div class="stapel">
        <h1>Foto-Analyse</h1>
        {ziele.hinweise.map((h) => (
          <Hinweis art="warnung">{h}</Hinweis>
        ))}
        <Karte titel="Vorbereitung">
          <ol class="schritte">
            <li>
              Rad waagerecht und stabil aufstellen – mit Rollentrainer oder <a href="#/anleitung/aufbau">ohne (Türrahmen/Wand, Hocker)</a>.
            </li>
            <li>
              Kamera seitlich, lotrecht, auf Hüft-/Kniehöhe, 2,5–3 m Abstand. <a href="#/anleitung/kamera">Details</a>
            </li>
            <li>
              Eng anliegende Kleidung, idealerweise <a href="#/anleitung/marker">Klebepunkte</a> an Hüfte, Knie, Knöchel, Fußballen, Schulter, Ellbogen, Handgelenk.
            </li>
            <li>Für das Knielot im 3-Uhr-Bild Tretlagermitte und Pedalachse markieren – die Kurbellänge dient dann als Maßstab.</li>
          </ol>
          <h3>Sichtbare Körperseite</h3>
          <Segmente<Seite | 'auto'>
            wert={seite}
            optionen={[
              { wert: 'auto', text: 'automatisch' },
              { wert: 'links', text: 'linke Seite' },
              { wert: 'rechts', text: 'rechte Seite' }
            ]}
            onWert={setSeite}
          />
          <h3>Bildquelle</h3>
          <Segmente<'datei' | 'kamera'>
            wert={quelle}
            optionen={[
              { wert: 'datei', text: 'Kamera-App / Datei' },
              { wert: 'kamera', text: 'Live-Kamera mit Libelle' }
            ]}
            onWert={setQuelle}
          />
          <p class="klein">Tipp: Mit Selbstauslöser oder Helfer fotografieren. Bei „Live-Kamera" zeigt eine Libelle, ob das Gerät lotrecht steht.</p>
          <button class="primaer gross" onClick={() => setSchritt(0)}>
            Los geht's
          </button>
        </Karte>
      </div>
    );
  }

  // ---------------- Zusammenfassung ----------------
  if (schritt >= POSITIONEN.length) {
    const anzahl = POSITIONEN.filter((p) => fotos[p]).length;
    return (
      <div class="stapel">
        <h1>Foto-Analyse · Zusammenfassung</h1>
        <div class="kacheln">
          {POSITIONEN.map((p, i) => (
            <button class="kachel" onClick={() => setSchritt(i)}>
              {fotos[p] ? <img src={fotos[p]!.bild.dataUrl} alt="" class="vorschau" /> : <span class="kachel-icon">–</span>}
              <strong>{POSITION_INFO[p].titel}</strong>
              <small>{fotos[p] ? 'bearbeiten' : 'fehlt – antippen zum Aufnehmen'}</small>
            </button>
          ))}
        </div>
        {!mmProPixel(kal) && <Hinweis>Ohne Kalibrierung werden mm-Werte aus der Körpergröße geschätzt{app.koerper.groesseCm ? '' : ' (Körpergröße im Rechner eintragen!)'} und sind ungenauer.</Hinweis>}
        <button class="primaer gross" disabled={anzahl === 0} onClick={auswerten}>
          Auswerten und speichern
        </button>
      </div>
    );
  }

  // ---------------- Aufnahme-/Bearbeitungsschritt ----------------
  const info = POSITION_INFO[pos!];
  const defs = PUNKT_DEFS.filter((d) => info.punkte.includes(d.key as PunktName));
  const punkte: Record<string, { x: number; y: number } | undefined> = { ...(aktuell?.pose as Record<string, { x: number; y: number }>) };
  const zeigeKal = pos === 'drei_uhr' && kal && kal.art !== 'kurbel';
  if (zeigeKal) {
    punkte.kal1 = kal!.p1;
    punkte.kal2 = kal!.p2;
  }
  const alleDefs = zeigeKal
    ? [...defs, { key: 'kal1', label: 'Maßstab Punkt 1', farbe: '#ffffff' }, { key: 'kal2', label: 'Maßstab Punkt 2', farbe: '#ffffff' }]
    : defs;
  const mm = pos === 'drei_uhr' ? mmProPixel(kal) : undefined;
  const live = aktuell ? metrikenFuerPosition(pos!, aktuell.pose, mm) : [];

  return (
    <div class="stapel">
      <div class="schrittkopf">
        <h1>{info.titel}</h1>
        <span class="klein">
          Schritt {schritt + 1} von {POSITIONEN.length}
        </span>
      </div>
      <p>{info.anleitung}</p>

      {!aktuell && (
        <Karte>
          {quelle === 'kamera' ? (
            <KameraAnsicht foto={(c) => verarbeite(c)} />
          ) : (
            <div class="knopfleiste">
              <label class="knopf primaer gross">
                📷 Foto aufnehmen
                <input type="file" accept="image/*" capture="environment" hidden onChange={dateiGewaehlt} />
              </label>
              <label class="knopf gross">
                🖼 Bild wählen
                <input type="file" accept="image/*" hidden onChange={dateiGewaehlt} />
              </label>
            </div>
          )}
        </Karte>
      )}
      {laedt && <Fortschritt wert={laedt.p} text={laedt.text} />}
      {fehler && <Hinweis art="warnung">{fehler}</Hinweis>}

      {aktuell && (
        <>
          <PunktEditor
            bild={aktuell.bild}
            punkte={punkte}
            defs={alleDefs}
            linien={[...SKELETT, ...(zeigeKal ? ([['kal1', 'kal2']] as [string, string][]) : [])]}
            labels={labelsFuer(aktuell.pose, pos, ziele, mm)}
            senklot={pos === 'drei_uhr' ? { von: 'knie', bis: 'pedal' } : undefined}
            setzen={setzen}
            onSetzen={(k, p) => {
              punktAendern(k, p);
              setSetzen(null);
            }}
            onChange={punktAendern}
          />
          <p class="klein">Punkte ziehen zum Korrigieren (Lupe erscheint). Fehlende Punkte: in der Liste „setzen" antippen, dann ins Bild tippen.</p>
          <div class="punktliste">
            {alleDefs.map((d) => {
              const q = punkte[d.key] as { manuell?: boolean; sichtbarkeit?: number } | undefined;
              return (
                <button class={`punkt-chip ${setzen === d.key ? 'aktiv' : ''}`} onClick={() => setSetzen(setzen === d.key ? null : d.key)}>
                  <span class="farbpunkt" style={{ background: d.farbe }} />
                  {d.label}
                  <small>{!q ? 'fehlt · setzen' : q.manuell ? '✎ manuell' : (q.sichtbarkeit ?? 1) < 0.5 ? '⚠ unsicher' : '✓'}</small>
                </button>
              );
            })}
          </div>
          {pos === 'drei_uhr' && kal && (
            <Karte titel="Kalibrierung (Maßstab für mm)">
              <KalibrierFelder
                kal={kal}
                rad={aktivesRad}
                onKal={(k) => {
                  // Bei Wechsel auf Kurbel: Tretlager/Pedal als Punkte verwenden
                  if (k.art === 'kurbel' && aktuell.pose.tretlager && aktuell.pose.pedal) setKal({ ...k, p1: aktuell.pose.tretlager, p2: aktuell.pose.pedal });
                  else setKal(k);
                }}
              />
              {kal.art === 'kurbel' && (!aktuell.pose.tretlager || !aktuell.pose.pedal) && <p class="klein">Setze „Tretlagermitte" und „Pedalachse" im Bild.</p>}
              <p class="klein">{mmProPixel(kal) ? `Maßstab: ${zahl(mmProPixel(kal), 3)} mm/px` : 'Noch kein gültiger Maßstab.'} Der Maßstab gilt für alle Bilder, wenn die Kamera nicht bewegt wurde.</p>
            </Karte>
          )}
          {live.length > 0 && (
            <div class="live-werte">
              {live.map((r) => (
                <div class="live-wert">
                  <AmpelPunkt a={ampel(r.wert, ziele.bereiche[r.metrik])} />
                  <span>{METRIK_INFO[r.metrik].label}</span>
                  <strong>
                    {zahl(r.wert)} {METRIK_INFO[r.metrik].einheit}
                  </strong>
                </div>
              ))}
            </div>
          )}
          <div class="knopfleiste">
            <button
              onClick={() => {
                const f = { ...fotos };
                delete f[pos!];
                setFotos(f);
                setFehler(undefined);
              }}
            >
              Neu aufnehmen
            </button>
          </div>
        </>
      )}

      <div class="knopfleiste weiter">
        <button onClick={() => setSchritt(schritt - 1)}>← Zurück</button>
        <button class={aktuell ? 'primaer' : ''} onClick={() => { setSetzen(null); setSchritt(schritt + 1); }}>
          {aktuell ? 'Weiter →' : 'Überspringen →'}
        </button>
      </div>
    </div>
  );
}

function bildNormierenCanvas(c: HTMLCanvasElement): { canvas: HTMLCanvasElement; dataUrl: string } {
  const max = 1600;
  const s = Math.min(1, max / Math.max(c.width, c.height));
  if (s === 1) return { canvas: c, dataUrl: c.toDataURL('image/jpeg', 0.88) };
  const n = document.createElement('canvas');
  n.width = Math.round(c.width * s);
  n.height = Math.round(c.height * s);
  n.getContext('2d')!.drawImage(c, 0, 0, n.width, n.height);
  return { canvas: n, dataUrl: n.toDataURL('image/jpeg', 0.88) };
}
