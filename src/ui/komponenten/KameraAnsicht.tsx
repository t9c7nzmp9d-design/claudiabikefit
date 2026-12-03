// Live-Kamera mit Kamera-Check (Lot/Wasserwaage), Foto, Videoaufnahme und optionaler Live-Pose.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Lage } from '../../core/lage';
import { lageOk } from '../../core/lage';
import type { Pose, Seite } from '../../core/types';
import { erkenneSeite, poseAusLandmarks } from '../../core/mapping';
import { PosenFilter } from '../../core/oneEuro';
import { Aufnahme, beobachteLage, kameraVerfuegbar, lageFreigeben, starteKamera, stoppeKamera } from '../../pose/kamera';
import { erkenneFrame, holeLandmarker, type ModellVariante } from '../../pose/landmarker';
import { zeichnePose, liveWinkel, type WinkelLabel } from '../zeichnen';
import { ampel } from '../../core/bewertung';
import type { MetrikBereiche } from '../../config/zielbereiche';
import { Hinweis } from './Basis';

interface Props {
  foto?: (canvas: HTMLCanvasElement) => void;
  video?: (blob: Blob) => void;
  live?: { modell: ModellVariante; seite: Seite | 'auto'; bereiche: MetrikBereiche; onFrame?: (t: number, pose: Pose) => void };
}

export function KameraAnsicht(p: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [fehler, setFehler] = useState<string>();
  const [lage, setLage] = useState<Lage>();
  const [aufnahme] = useState(() => new Aufnahme());
  const [nimmtAuf, setNimmtAuf] = useState(false);
  const [sek, setSek] = useState(0);
  const [hoheRate, setHoheRate] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string>();

  useEffect(() => () => stoppeKamera(stream), [stream]);

  const start = async () => {
    setFehler(undefined);
    try {
      // Freigabe für Lagesensor muss aus einer Nutzeraktion heraus erfolgen (iOS)
      if (await lageFreigeben()) beobachteLageEinmal();
      const s = await starteKamera(true, hoheRate);
      setStream(s);
      const v = videoRef.current!;
      v.srcObject = s;
      await v.play();
    } catch (e) {
      setFehler(e instanceof Error ? e.message : String(e));
    }
  };

  const abmelden = useRef<(() => void) | undefined>(undefined);
  const beobachteLageEinmal = () => {
    abmelden.current?.();
    abmelden.current = beobachteLage(setLage);
  };
  useEffect(() => () => abmelden.current?.(), []);

  // Aufnahmedauer
  useEffect(() => {
    if (!nimmtAuf) return;
    const t0 = Date.now();
    const id = setInterval(() => setSek(Math.floor((Date.now() - t0) / 1000)), 250);
    return () => clearInterval(id);
  }, [nimmtAuf]);

  // Live-Pose
  useEffect(() => {
    if (!stream || !p.live) return;
    let aktiv = true;
    let raf = 0;
    const filter = new PosenFilter<keyof Pose & string>();
    const verlauf: { t: number; knie?: number }[] = [];
    (async () => {
      setLiveStatus('Posenmodell wird geladen …');
      const lm = await holeLandmarker(p.live!.modell, 'VIDEO', (x) => setLiveStatus(`Modell wird geladen … ${Math.round(x * 100)} %`));
      setLiveStatus(undefined);
      const schleife = () => {
        if (!aktiv) return;
        const v = videoRef.current;
        const c = canvasRef.current;
        if (v && c && v.readyState >= 2) {
          if (c.width !== v.videoWidth) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
          }
          const t = performance.now() / 1000;
          const roh = erkenneFrame(lm, v, t * 1000);
          const ctx = c.getContext('2d')!;
          ctx.clearRect(0, 0, c.width, c.height);
          if (roh) {
            const seite = p.live!.seite === 'auto' ? erkenneSeite(roh) : p.live!.seite;
            const pose = filter.anwenden(poseAusLandmarks(roh, seite, c.width, c.height), t) as Pose;
            const w = liveWinkel(pose);
            verlauf.push({ t, knie: w.knie });
            while (verlauf.length && verlauf[0].t < t - 2.5) verlauf.shift();
            const knie = verlauf.map((x) => x.knie).filter((x): x is number => x !== undefined);
            const B = p.live!.bereiche;
            const labels: WinkelLabel[] = [];
            if (knie.length > 10) {
              const max = Math.max(...knie);
              const min = Math.min(...knie);
              labels.push({ bei: 'knie', text: `UT ${Math.round(max)}° · OT ${Math.round(min)}°`, ampel: ampel(max, B.knieUT) === 'gruen' && ampel(min, B.knieOT) === 'gruen' ? 'gruen' : ampel(max, B.knieUT) === 'rot' || ampel(min, B.knieOT) === 'rot' ? 'rot' : 'gelb' });
            } else if (w.knie) labels.push({ bei: 'knie', text: `${Math.round(w.knie)}°`, ampel: 'grau' });
            if (w.huefte) labels.push({ bei: 'huefte', text: `${Math.round(w.huefte)}°`, ampel: 'grau' });
            if (w.schulter) labels.push({ bei: 'schulter', text: `${Math.round(w.schulter)}°`, ampel: ampel(w.schulter, B.schulter) });
            if (w.ellbogen) labels.push({ bei: 'ellbogen', text: `${Math.round(w.ellbogen)}°`, ampel: ampel(w.ellbogen, B.ellbogen) });
            zeichnePose(ctx, pose, { labels, senklot: true });
            p.live!.onFrame?.(t, pose);
          } else filter.reset();
        }
        raf = requestAnimationFrame(schleife);
      };
      schleife();
    })().catch((e) => setFehler(e instanceof Error ? e.message : String(e)));
    return () => {
      aktiv = false;
      cancelAnimationFrame(raf);
    };
  }, [stream, p.live?.modell, p.live?.seite]);

  const foto = () => {
    const v = videoRef.current!;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    p.foto?.(c);
  };

  const aufnehmen = async () => {
    if (!stream) return;
    if (aufnahme.aktiv) {
      const blob = await aufnahme.stopp();
      setNimmtAuf(false);
      p.video?.(blob);
    } else {
      aufnahme.start(stream);
      setSek(0);
      setNimmtAuf(true);
    }
  };

  if (!kameraVerfuegbar()) {
    return (
      <Hinweis art="warnung" titel="Kamera nicht verfügbar">
        Die Live-Kamera benötigt HTTPS (oder localhost). Du kannst stattdessen Fotos/Videos über „Datei wählen" importieren.
      </Hinweis>
    );
  }

  const ok = lage && lageOk(lage);
  return (
    <div class="kamera">
      {!stream && (
        <div class="kamera-start">
          {p.video && (
            <label class="check">
              <input type="checkbox" checked={hoheRate} onChange={(e) => setHoheRate((e.currentTarget as HTMLInputElement).checked)} /> Hohe Bildrate anfragen (falls vom Gerät unterstützt)
            </label>
          )}
          <button class="primaer gross" onClick={start}>
            Kamera starten
          </button>
        </div>
      )}
      <div class="kamera-bild" hidden={!stream}>
        <video ref={videoRef} playsInline muted autoPlay />
        <canvas ref={canvasRef} class="kamera-overlay" />
        <div class="kamera-raster" />
        {lage && (
          <div class={`libelle ${ok ? 'ok' : ''}`} title="Kamera lotrecht ausrichten">
            <div class="libelle-blase" style={{ transform: `translate(${Math.max(-40, Math.min(40, lage.schraeglage * 4))}px, ${Math.max(-40, Math.min(40, lage.neigung * 4))}px)` }} />
            <span>
              {ok ? 'lotrecht ✓' : `Neigung ${Math.round(lage.neigung)}° · Schräg ${Math.round(lage.schraeglage)}°`}
            </span>
          </div>
        )}
        {liveStatus && <div class="kamera-status">{liveStatus}</div>}
        {nimmtAuf && <div class="kamera-rec">● {sek} s</div>}
      </div>
      {stream && (
        <div class="knopfleiste">
          {p.foto && (
            <button class="primaer gross" onClick={foto}>
              📷 Foto aufnehmen
            </button>
          )}
          {p.video && (
            <button class={nimmtAuf ? 'gefahr gross' : 'primaer gross'} onClick={aufnehmen}>
              {nimmtAuf ? '■ Aufnahme beenden' : '● Video aufnehmen'}
            </button>
          )}
        </div>
      )}
      {stream && !lage && <p class="klein">Lagesensor nicht verfügbar – Kamera mit Wasserwaage lotrecht ausrichten.</p>}
      {fehler && <Hinweis art="warnung">{fehler}</Hinweis>}
    </div>
  );
}
