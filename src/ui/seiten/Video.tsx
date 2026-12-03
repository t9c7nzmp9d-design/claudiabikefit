// Modus C: Videoanalyse – Rollentrainer/fixiert (Live, Aufnahme, Import) und freie Fahrt.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Kalibrierung, MessBild, Messung, Pose, Seite } from '../../core/types';
import { erkenneZyklenAbschnittsweise, werteZyklenAus, type Frame, type Zyklus } from '../../core/zyklen';
import { mmProPixel } from '../../core/kalibrierung';
import { pedalachse, segmente, type Position } from '../../core/metriken';
import { mittelwert } from '../../core/statistik';
import { VERWERFGRUND_TEXT, type Verwerfgrund } from '../../core/qualitaet';
import { winkelZurHorizontalen } from '../../core/geometrie';
import { SKELETT } from '../../core/mapping';
import { zieleFuer } from '../../config/zielbereiche';
import { analysiereVideo, ladeVideo, seek, standbild, type VideoAnalyseErgebnis } from '../../pose/videoAnalyse';
import { holeLandmarker } from '../../pose/landmarker';
import { neueId, speichereMessung, speichereVideo } from '../../data/db';
import { gehe, useZustand, zahl } from '../store';
import { Fortschritt, Hinweis, Karte, Segmente } from '../komponenten/Basis';
import { KameraAnsicht } from '../komponenten/KameraAnsicht';
import { PunktEditor } from '../komponenten/PunktEditor';
import { KalibrierFelder, mmFuerArt } from '../komponenten/Kalibrierung';
import { labelsFuer } from '../komponenten/Ergebnis';

type Quelle = 'datei' | 'aufnahme' | 'live';

interface Analyse {
  ergebnis: VideoAnalyseErgebnis;
  abschnitte: { frames: Frame[]; zyklen: Zyklus[] }[];
  video?: HTMLVideoElement;
  blob?: Blob;
  bilder: { position: Position; t: number; bild: { dataUrl: string; breite: number; hoehe: number }; pose: Pose; skala: number }[];
}

function skalierePose(p: Pose, s: number): Pose {
  const out: Pose = {};
  for (const [k, v] of Object.entries(p)) if (v) out[k as keyof Pose] = { ...v, x: v.x * s, y: v.y * s };
  return out;
}

export function Video({ modus }: { modus: 'fix' | 'frei' }) {
  const { app, aktivesRad } = useZustand();
  const ziele = zieleFuer(aktivesRad?.typ ?? 'rennrad', aktivesRad?.unterart);
  const [quelle, setQuelle] = useState<Quelle>('datei');
  const [seite, setSeite] = useState<Seite | 'auto'>('auto');
  const [fps, setFps] = useState(30);
  const [fortschritt, setFortschritt] = useState<{ p: number; text: string }>();
  const [fehler, setFehler] = useState<string>();
  const [analyse, setAnalyse] = useState<Analyse>();
  const [kal, setKal] = useState<Kalibrierung>();
  const abbruch = useRef<AbortController | undefined>(undefined);
  const liveFrames = useRef<Frame[]>([]);
  const [liveDauer, setLiveDauer] = useState(0);

  useEffect(() => {
    setAnalyse(undefined);
    setKal(undefined);
    setFehler(undefined);
    if (modus === 'frei' && quelle === 'live') setQuelle('datei');
  }, [modus]);

  if (!aktivesRad) {
    return (
      <Hinweis>
        Bitte zuerst ein Rad anlegen. <a href="#/raeder?neu=1">Rad anlegen</a>
      </Hinweis>
    );
  }

  const nachAnalyse = async (ergebnis: VideoAnalyseErgebnis, video?: HTMLVideoElement, blob?: Blob) => {
    const abschnitte = erkenneZyklenAbschnittsweise(ergebnis.frames);
    const zyklen = abschnitte.reduce((s, a) => s + a.zyklen.length, 0);
    if (zyklen === 0) {
      const gruende = Object.entries(ergebnis.gruende)
        .map(([g, n]) => `${VERWERFGRUND_TEXT[g as Verwerfgrund]}: ${n}`)
        .join(', ');
      setFehler(
        `Keine vollständigen Tretzyklen gefunden. ${ergebnis.frames.length} von ${ergebnis.gesamt} Frames verwendbar${gruende ? ` (verworfen: ${gruende})` : ''}. Tipp: längeres Video (mind. 4–5 Umdrehungen), ganze Person im Bild, seitlich filmen.`
      );
      return;
    }
    // Beispielbilder: UT, 3 Uhr, OT aus dem ersten Zyklus
    const erster = abschnitte.find((a) => a.zyklen.length)!;
    const z = erster.zyklen[Math.floor(erster.zyklen.length / 2)];
    const wahl: [Position, number | undefined][] = [
      ['ut', z.ut],
      ['drei_uhr', z.dreiUhr],
      ['ot', z.ot]
    ];
    const bilder: Analyse['bilder'] = [];
    if (video) {
      for (const [position, i] of wahl) {
        if (i === undefined) continue;
        const f = erster.frames[i];
        await seek(video, f.t);
        const b = standbild(video);
        const s = b.breite / video.videoWidth;
        bilder.push({ position, t: f.t, bild: b, pose: skalierePose(f.pose, s), skala: s });
      }
    }
    // Kalibrierung vorbelegen: Tretlager ≈ Mittelpunkt der Fußbahn, Pedal am 3-Uhr-Frame
    const drei = bilder.find((b) => b.position === 'drei_uhr');
    if (drei) {
      const bahn = erster.frames.slice(z.ut, z.naechsterUt).map((f) => pedalachse(f.pose)).filter((p): p is NonNullable<typeof p> => !!p);
      const bb = { x: mittelwert(bahn.map((p) => p.x)) * drei.skala, y: mittelwert(bahn.map((p) => p.y)) * drei.skala };
      const ped = pedalachse(drei.pose);
      setKal(
        ped && Number.isFinite(bb.x)
          ? { art: 'kurbel', p1: bb, p2: { x: ped.x, y: ped.y }, mm: mmFuerArt('kurbel', aktivesRad) }
          : { art: 'strecke', p1: { x: drei.bild.breite * 0.35, y: drei.bild.hoehe * 0.9 }, p2: { x: drei.bild.breite * 0.65, y: drei.bild.hoehe * 0.9 }, mm: 500 }
      );
    }
    setAnalyse({ ergebnis, abschnitte, video, blob, bilder });
  };

  const starteDateiAnalyse = async (blob: Blob) => {
    setFehler(undefined);
    setAnalyse(undefined);
    abbruch.current = new AbortController();
    const url = URL.createObjectURL(blob);
    try {
      setFortschritt({ p: 0, text: 'Posenmodell wird geladen …' });
      const lm = await holeLandmarker(app.modell, 'VIDEO', (p) => setFortschritt({ p, text: `Modell wird geladen (einmalig) … ${Math.round(p * 100)} %` }));
      const video = await ladeVideo(url);
      const erg = await analysiereVideo(video, lm, {
        modus,
        fps,
        seite,
        signal: abbruch.current.signal,
        fortschritt: (p, text) => setFortschritt({ p, text: `Analysiere … ${text}` })
      });
      setFortschritt(undefined);
      await nachAnalyse(erg, video, blob);
    } catch (e) {
      setFortschritt(undefined);
      if ((e as DOMException).name !== 'AbortError') setFehler(e instanceof Error ? e.message : String(e));
    }
  };

  const liveAuswerten = async () => {
    const frames = liveFrames.current;
    if (frames.length < 30) return;
    const erg: VideoAnalyseErgebnis = { frames: [...frames], gesamt: frames.length, verworfen: 0, gruende: {}, seite: seite === 'auto' ? 'rechts' : seite, breite: 0, hoehe: 0, dauer: frames[frames.length - 1].t - frames[0].t };
    // Live: kein Video für Standbilder – Standbild aus dem Live-Video ist nicht synchron; ohne Bilder fortfahren
    await nachAnalyse(erg);
  };

  const speichern = async () => {
    if (!analyse) return;
    const drei = analyse.bilder.find((b) => b.position === 'drei_uhr');
    const mmBild = mmProPixel(kal);
    // mm pro Video-Pixel = mm pro Bild-Pixel × Bild-px je Video-px
    const mmVideo = mmBild && drei ? mmBild * drei.skala : undefined;
    const a = werteZyklenAus(analyse.abschnitte, { mmProPx: mmVideo });
    const alle = analyse.abschnitte.flatMap((x) => x.frames.map((f) => f.pose));
    const seg = segmente(alle.filter((_, i) => i % 3 === 0), mmVideo, app.koerper.groesseCm);
    const griff = analyse.bilder.find((b) => b.position === 'ot')?.pose;
    const bilder: MessBild[] = analyse.bilder.map((b) => ({ titel: TITEL[b.position], position: b.position, ...b.bild, pose: b.pose }));
    let videoId: string | undefined;
    if (app.videosSpeichern && analyse.blob) videoId = await speichereVideo(analyse.blob);
    const e = analyse.ergebnis;
    const m: Messung = {
      id: neueId(),
      radId: aktivesRad.id,
      datum: new Date().toISOString(),
      modus: modus === 'frei' ? 'video_frei' : 'video_fix',
      seite: e.seite,
      werte: a.werte,
      bilder,
      segmente: seg,
      kalibrierung: mmBild ? kal : undefined,
      mmProPx: mmBild,
      kurve: a.kurve,
      statistik: { frames: e.gesamt, verwendet: e.frames.length, verworfen: e.verworfen, zyklen: a.zyklen, verwerfGruende: e.gruende as Record<string, number> },
      armWinkelGrad: griff?.schulter && griff.handgelenk ? winkelZurHorizontalen(griff.schulter, griff.handgelenk) : undefined,
      einstellungen: { ...aktivesRad.einstellungen },
      videoId
    };
    await speichereMessung(m);
    gehe(`messung/${m.id}`);
  };

  const zyklen = analyse?.abschnitte.reduce((s, a) => s + a.zyklen.length, 0) ?? 0;
  const drei = analyse?.bilder.find((b) => b.position === 'drei_uhr');

  return (
    <div class="stapel">
      <h1>Videoanalyse</h1>
      <Segmente<'fix' | 'frei'>
        wert={modus}
        optionen={[
          { wert: 'fix', text: 'Rollentrainer / fixiert' },
          { wert: 'frei', text: 'Freie Fahrt' }
        ]}
        onWert={(m) => gehe(`video?modus=${m}`)}
      />
      {ziele.hinweise.map((h) => (
        <Hinweis art="warnung">{h}</Hinweis>
      ))}

      {!analyse && (
        <Karte titel={modus === 'fix' ? 'Rollentrainer oder fixiertes Rad' : 'Freie Fahrt ohne Rollentrainer'}>
          {modus === 'fix' ? (
            <ul class="klein">
              <li>Kamera seitlich, lotrecht, Hüft-/Kniehöhe, 2,5–3 m. Mindestens 5–10 Kurbelumdrehungen in normaler Trittfrequenz filmen.</li>
              <li>Zeitlupe (120/240 fps) am iPhone reduziert Bewegungsunschärfe und wird normal importiert.</li>
              <li>Untere und obere Totpunkte werden automatisch über den Fußpunkt erkannt.</li>
            </ul>
          ) : (
            <ul class="klein">
              <li>Ein Helfer filmt seitlich, während du langsam auf ebener Strecke parallel zur Kamera vorbeifährst – oder er läuft/fährt mit.</li>
              <li>Mehrere Durchgänge in einem Video sind möglich. Die App nutzt nur Frames, in denen du vollständig, scharf, seitlich und groß genug im Bild bist.</li>
              <li>Tipp: Zeitlupe und gutes Licht (kurze Belichtungszeit) verringern Bewegungsunschärfe.</li>
            </ul>
          )}
          <h3>Quelle</h3>
          <Segmente<Quelle>
            wert={quelle}
            optionen={[
              { wert: 'datei', text: 'Video importieren' },
              { wert: 'aufnahme', text: 'Video aufnehmen' },
              ...(modus === 'fix' ? [{ wert: 'live' as Quelle, text: 'Live-Analyse' }] : [])
            ]}
            onWert={setQuelle}
          />
          <h3>Körperseite</h3>
          <Segmente<Seite | 'auto'>
            wert={seite}
            optionen={[
              { wert: 'auto', text: 'automatisch' },
              { wert: 'links', text: 'links' },
              { wert: 'rechts', text: 'rechts' }
            ]}
            onWert={setSeite}
          />
          {quelle !== 'live' && (
            <>
              <h3>Analysedichte</h3>
              <Segmente<string>
                wert={String(fps)}
                optionen={[
                  { wert: '15', text: '15/s (schnell)' },
                  { wert: '30', text: '30/s' },
                  { wert: '60', text: '60/s (genau)' }
                ]}
                onWert={(v) => setFps(Number(v))}
              />
              <p class="klein">Frames pro Sekunde Videozeit. Bei Zeitlupen-Videos reicht meist 15–30/s.</p>
            </>
          )}

          {quelle === 'datei' && !fortschritt && (
            <label class="knopf primaer gross">
              🎞 Video wählen
              <input
                type="file"
                accept="video/*"
                hidden
                onChange={(e) => {
                  const f = (e.currentTarget as HTMLInputElement).files?.[0];
                  (e.currentTarget as HTMLInputElement).value = '';
                  if (f) starteDateiAnalyse(f);
                }}
              />
            </label>
          )}
          {quelle === 'aufnahme' && !fortschritt && <KameraAnsicht video={(b) => starteDateiAnalyse(b)} />}
          {quelle === 'live' && (
            <>
              <KameraAnsicht
                live={{
                  modell: app.modell,
                  seite,
                  bereiche: ziele.bereiche,
                  onFrame: (t, pose) => {
                    const l = liveFrames.current;
                    if (l.length && t - l[l.length - 1].t > 1) l.length = 0; // Unterbrechung → neu
                    l.push({ t, pose });
                    while (l.length && t - l[0].t > 60) l.shift();
                    const d = Math.floor(t - l[0].t);
                    if (d !== liveDauer) setLiveDauer(d);
                  }
                }}
              />
              <div class="knopfleiste">
                <button class="primaer" disabled={liveDauer < 5} onClick={liveAuswerten}>
                  Letzte {liveDauer} s auswerten
                </button>
                <button onClick={() => (liveFrames.current = [])}>Puffer leeren</button>
              </div>
              <p class="klein">Live: Overlay zeigt Skelett, Winkel und Senklot. Nach mindestens 5 s Treten auswerten (max. 60 s Puffer).</p>
            </>
          )}
        </Karte>
      )}

      {fortschritt && (
        <div class="stapel-klein">
          <Fortschritt wert={fortschritt.p} text={fortschritt.text} />
          <button onClick={() => abbruch.current?.abort()}>Abbrechen</button>
        </div>
      )}
      {fehler && <Hinweis art="warnung">{fehler}</Hinweis>}

      {analyse && (
        <>
          <Karte titel="Analyse">
            <div class="kennzahlen">
              <div class="kennzahl">
                <small>Zyklen ausgewertet</small>
                <strong>{zyklen}</strong>
              </div>
              <div class="kennzahl">
                <small>Frames verwendet</small>
                <strong>
                  {analyse.ergebnis.frames.length} / {analyse.ergebnis.gesamt}
                </strong>
              </div>
              <div class="kennzahl">
                <small>Seite</small>
                <strong>{analyse.ergebnis.seite}</strong>
              </div>
            </div>
            {analyse.ergebnis.verworfen > 0 && (
              <p class="klein">
                Verworfen: {analyse.ergebnis.verworfen} –{' '}
                {Object.entries(analyse.ergebnis.gruende)
                  .map(([g, n]) => `${VERWERFGRUND_TEXT[g as Verwerfgrund]} (${n})`)
                  .join(', ')}
              </p>
            )}
            {zyklen < 3 && <Hinweis art="warnung">Nur wenige Zyklen – Ergebnis ist unsicher. Für belastbare Werte mindestens 5 Zyklen.</Hinweis>}
          </Karte>

          {drei && kal && (
            <Karte titel="Kalibrierung (optional, für mm-Werte)">
              <PunktEditor
                bild={drei.bild}
                punkte={{ ...(drei.pose as Record<string, { x: number; y: number }>), kal1: kal.p1, kal2: kal.p2 }}
                defs={[
                  { key: 'kal1', label: kal.art === 'kurbel' ? 'Tretlagermitte' : 'Maßstab Punkt 1', farbe: '#ffffff' },
                  { key: 'kal2', label: kal.art === 'kurbel' ? 'Pedalachse' : 'Maßstab Punkt 2', farbe: '#f87171' }
                ]}
                linien={[...SKELETT, ['kal1', 'kal2']]}
                labels={labelsFuer(drei.pose, 'drei_uhr', ziele, mmProPixel(kal))}
                senklot={{ von: 'knie', bis: 'kal2' }}
                onChange={(k, p) => setKal({ ...kal, [k === 'kal1' ? 'p1' : 'p2']: p })}
              />
              <KalibrierFelder kal={kal} rad={aktivesRad} onKal={setKal} />
              <p class="klein">
                Weiße/rote Punkte ziehen. {mmProPixel(kal) ? `Maßstab ${zahl(mmProPixel(kal), 3)} mm/px.` : ''} Die Kurbel-Vorbelegung (Mitte der Fußbahn) ist eine Schätzung – bitte auf Tretlagermitte und Pedalachse
                korrigieren.
              </p>
            </Karte>
          )}
          {!drei && <Hinweis>Ohne Standbilder (Live-Analyse) werden mm-Werte aus der Körpergröße geschätzt.</Hinweis>}

          <div class="knopfleiste">
            <button class="primaer gross" onClick={speichern}>
              Ergebnis speichern und anzeigen
            </button>
            <button
              onClick={() => {
                setAnalyse(undefined);
                setKal(undefined);
              }}
            >
              Verwerfen
            </button>
          </div>
          {app.videosSpeichern ? <p class="klein">Das Video wird lokal mitgespeichert (Einstellungen).</p> : <p class="klein">Das Video wird nicht gespeichert – nur Messwerte und Standbilder.</p>}
        </>
      )}
    </div>
  );
}

const TITEL: Record<Position, string> = {
  ut: 'Unterer Totpunkt (max. Streckung)',
  drei_uhr: 'Kurbel 3 Uhr (Knielot)',
  ot: 'Oberer Totpunkt',
  griff: 'Griffposition'
};
