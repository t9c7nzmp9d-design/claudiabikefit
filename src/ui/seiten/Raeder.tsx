import { useEffect, useState } from 'preact/hooks';
import type { EBikeUnterart, Einstellungen, Messung, Rad, RadTyp } from '../../core/types';
import { EBIKE_UNTERARTEN, RADTYP_LABEL, zieleFuer } from '../../config/zielbereiche';
import { holeRad, loescheRad, messungenFuerRad, neuesRad, speichereRad, stelleWiederHer } from '../../data/db';
import { datum, gehe, neuLaden, setzeApp, useRoute, useZustand } from '../store';
import { Auswahl, Hinweis, Karte, Textfeld, Zahlenfeld, Aufklapp } from '../komponenten/Basis';

const TYPEN = (Object.keys(RADTYP_LABEL) as RadTyp[]).map((t) => ({ wert: t, text: RADTYP_LABEL[t] }));
const UNTERARTEN = (Object.keys(EBIKE_UNTERARTEN) as EBikeUnterart[]).map((u) => ({ wert: u, text: EBIKE_UNTERARTEN[u].label }));

export function Raeder() {
  const { raeder, app } = useZustand();
  const { query } = useRoute();
  const [neu, setNeu] = useState(query.get('neu') === '1' || raeder.length === 0);
  const [name, setName] = useState('');
  const [typ, setTyp] = useState<RadTyp>('rennrad');
  const [unterart, setUnterart] = useState<EBikeUnterart>('trekking_city');

  const anlegen = async () => {
    const r = await speichereRad(neuesRad({ name: name.trim() || RADTYP_LABEL[typ], typ, unterart: typ === 'ebike' ? unterart : undefined }), 'Rad angelegt');
    await neuLaden();
    await setzeApp({ aktivesRadId: r.id });
    gehe(`rad/${r.id}`);
  };

  return (
    <div class="stapel">
      <h1>Meine Räder</h1>
      <div class="liste">
        {raeder.map((r) => (
          <a class={`listeneintrag ${r.id === app.aktivesRadId ? 'aktiv' : ''}`} href={`#/rad/${r.id}`}>
            <strong>{r.name}</strong>
            <small>
              {RADTYP_LABEL[r.typ]}
              {r.unterart ? ` · ${EBIKE_UNTERARTEN[r.unterart].label}` : ''} · geändert {datum(r.geaendert)}
            </small>
          </a>
        ))}
      </div>
      {neu ? (
        <Karte titel="Neues Rad">
          <div class="raster">
            <Textfeld label="Name" wert={name} onWert={setName} platzhalter="z. B. Canyon Endurace" />
            <Auswahl label="Typ" wert={typ} optionen={TYPEN} onWert={setTyp} />
            {typ === 'ebike' && <Auswahl label="E-Bike-Unterart" wert={unterart} optionen={UNTERARTEN} onWert={setUnterart} />}
          </div>
          {zieleFuer(typ, typ === 'ebike' ? unterart : undefined).hinweise.map((h) => (
            <Hinweis art="warnung">{h}</Hinweis>
          ))}
          <div class="knopfleiste">
            <button class="primaer" onClick={anlegen}>
              Anlegen
            </button>
            {raeder.length > 0 && <button onClick={() => setNeu(false)}>Abbrechen</button>}
          </div>
        </Karte>
      ) : (
        <button class="primaer" onClick={() => setNeu(true)}>
          + Rad hinzufügen
        </button>
      )}
    </div>
  );
}

type NumKey = { [K in keyof Einstellungen]-?: Einstellungen[K] extends number | undefined ? K : never }[keyof Einstellungen];

const FELDER: { key: NumKey; label: string; einheit: string; schritt?: number; hilfe?: string }[] = [
  { key: 'sattelhoeheMm', label: 'Sattelhöhe', einheit: 'mm', hilfe: 'Tretlagermitte bis Satteloberkante, entlang Sitzrohr' },
  { key: 'sattelversatzMm', label: 'Sattelversatz', einheit: 'mm', hilfe: 'Sattelspitze hinter Tretlagermitte (Lot)' },
  { key: 'sattelneigungGrad', label: 'Sattelneigung', einheit: '°', schritt: 0.1, hilfe: 'negativ = Nase nach unten' },
  { key: 'ueberhoehungMm', label: 'Überhöhung Sattel–Lenker', einheit: 'mm', hilfe: 'positiv = Sattel höher als Lenker' },
  { key: 'reachSattelLenkerMm', label: 'Reach Sattelspitze–Lenker', einheit: 'mm' },
  { key: 'vorbaulaengeMm', label: 'Vorbaulänge', einheit: 'mm' },
  { key: 'vorbauwinkelGrad', label: 'Vorbauwinkel', einheit: '°' },
  { key: 'spacerMm', label: 'Spacer unter Vorbau', einheit: 'mm' },
  { key: 'kurbellaengeMm', label: 'Kurbellänge', einheit: 'mm', schritt: 2.5 },
  { key: 'lenkerbreiteMm', label: 'Lenkerbreite', einheit: 'mm' },
  { key: 'stackPedalSchuhMm', label: 'Stack Pedal + Sohle', einheit: 'mm', hilfe: 'Pedalachse bis Fußsohle' }
];

export function RadDetail({ id }: { id?: string }) {
  const [rad, setRad] = useState<Rad>();
  const [messungen, setMessungen] = useState<Messung[]>([]);
  const [kommentar, setKommentar] = useState('');
  const [gespeichert, setGespeichert] = useState(false);

  useEffect(() => {
    if (!id) return;
    holeRad(id).then(setRad);
    messungenFuerRad(id).then(setMessungen);
  }, [id]);

  if (!rad) return <p>Rad nicht gefunden. <a href="#/raeder">Zur Übersicht</a></p>;

  const setE = (k: keyof Einstellungen, v: unknown) => {
    setGespeichert(false);
    setRad({ ...rad, einstellungen: { ...rad.einstellungen, [k]: v } });
  };
  const speichern = async () => {
    const r = await speichereRad(rad, kommentar || undefined);
    setRad(r);
    setKommentar('');
    setGespeichert(true);
    await neuLaden();
  };
  const loeschen = async () => {
    if (!confirm(`„${rad.name}" mit allen Messungen löschen?`)) return;
    await loescheRad(rad.id);
    await neuLaden();
    gehe('raeder');
  };
  const wiederherstellen = async (hid: string) => {
    if (!confirm('Diesen Stand wiederherstellen? (Wird als neuer Historieneintrag gespeichert.)')) return;
    setRad(await stelleWiederHer(rad, hid));
    await neuLaden();
  };

  const ziele = zieleFuer(rad.typ, rad.unterart);
  const historie = [...rad.historie].reverse();

  return (
    <div class="stapel">
      <h1>{rad.name}</h1>
      {ziele.hinweise.map((h) => (
        <Hinweis art="warnung">{h}</Hinweis>
      ))}
      <Karte titel="Rad">
        <div class="raster">
          <Textfeld label="Name" wert={rad.name} onWert={(v) => setRad({ ...rad, name: v })} />
          <Auswahl label="Typ" wert={rad.typ} optionen={TYPEN} onWert={(t) => setRad({ ...rad, typ: t, unterart: t === 'ebike' ? (rad.unterart ?? 'trekking_city') : undefined })} />
          {rad.typ === 'ebike' && <Auswahl label="E-Bike-Unterart" wert={rad.unterart} optionen={UNTERARTEN} onWert={(u) => setRad({ ...rad, unterart: u })} />}
          <Zahlenfeld label="Laufrad-Außendurchmesser" einheit="mm" wert={rad.laufradDurchmesserMm} onWert={(v) => setRad({ ...rad, laufradDurchmesserMm: v })} hilfe="für die Kalibrierung, z. B. 672 (700×25c)" />
          <Zahlenfeld label="Radstand" einheit="mm" wert={rad.radstandMm} onWert={(v) => setRad({ ...rad, radstandMm: v })} hilfe="für die Kalibrierung (Geometrietabelle)" />
        </div>
      </Karte>
      <Karte titel="Einstellungen">
        <div class="raster">
          {FELDER.map((f) => (
            <Zahlenfeld label={f.label} einheit={f.einheit} schritt={f.schritt} hilfe={f.hilfe} wert={rad.einstellungen[f.key]} onWert={(v) => setE(f.key, v)} />
          ))}
          <Textfeld label="Pedalsystem" wert={rad.einstellungen.pedalsystem} onWert={(v) => setE('pedalsystem', v)} platzhalter="z. B. Shimano SPD-SL, Float 6°" />
          <Textfeld label="Schuhe" wert={rad.einstellungen.schuhsystem} onWert={(v) => setE('schuhsystem', v)} platzhalter="Modell, Größe, Einlagen" />
        </div>
        <Textfeld label="Notizen" mehrzeilig wert={rad.einstellungen.notizen} onWert={(v) => setE('notizen', v)} />
        <Textfeld label="Kommentar zur Änderung (Historie)" wert={kommentar} onWert={setKommentar} platzhalter="z. B. Sattel 5 mm höher nach Videoanalyse" />
        <div class="knopfleiste">
          <button class="primaer" onClick={speichern}>
            Speichern
          </button>
          {gespeichert && <span class="erfolg-text">✓ gespeichert</span>}
        </div>
      </Karte>

      <Karte titel={`Historie (${rad.historie.length})`}>
        {historie.length === 0 && <p class="klein">Noch keine Einträge.</p>}
        <div class="liste">
          {historie.map((h, i) => {
            const vorher = historie[i + 1]?.einstellungen;
            const diffs = vorher ? FELDER.filter((f) => vorher[f.key] !== h.einstellungen[f.key]) : [];
            return (
              <div class="listeneintrag">
                <strong>{datum(h.datum)}</strong>
                {h.kommentar && <span>{h.kommentar}</span>}
                <small>
                  {diffs.length
                    ? diffs.map((f) => `${f.label}: ${vorher![f.key] ?? '–'} → ${h.einstellungen[f.key] ?? '–'} ${f.einheit}`).join(' · ')
                    : i === historie.length - 1
                      ? 'Ausgangsstand'
                      : 'Textänderung'}
                </small>
                {i > 0 && (
                  <button class="klein-knopf" onClick={() => wiederherstellen(h.id)}>
                    ↺ Diesen Stand wiederherstellen
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Karte>

      <Karte titel={`Messungen (${messungen.length})`}>
        <div class="liste">
          {messungen.map((m) => (
            <a class="listeneintrag" href={`#/messung/${m.id}`}>
              <strong>{datum(m.datum)}</strong>
              <small>
                {MODUS_TEXT[m.modus]} · {m.werte.length} Werte
              </small>
            </a>
          ))}
        </div>
        {messungen.length >= 2 && (
          <a class="knopf" href={`#/vergleich?a=${messungen[1].id}&b=${messungen[0].id}`}>
            Letzte zwei vergleichen
          </a>
        )}
      </Karte>
      <Aufklapp titel="Zielbereiche dieses Radtyps">
        <p class="klein">Bearbeitbar in <code>src/config/zielbereiche.ts</code>.</p>
        <pre class="code">{JSON.stringify(ziele.bereiche, null, 1)}</pre>
      </Aufklapp>
      <button class="gefahr" onClick={loeschen}>
        Rad löschen
      </button>
    </div>
  );
}

export const MODUS_TEXT: Record<Messung['modus'], string> = {
  rechner: 'Rechner',
  foto: 'Foto-Analyse',
  video_fix: 'Video (Rollentrainer)',
  video_frei: 'Video (freie Fahrt)'
};
