import { useEffect, useState } from 'preact/hooks';
import { setzeApp, neuLaden, useZustand } from '../store';
import { Hinweis, Karte, Segmente } from '../komponenten/Basis';
import { exportieren, importieren, pruefeExport } from '../../data/exportImport';
import { ladeModell, modellImCache, type ModellVariante } from '../../pose/landmarker';
import { Fortschritt } from '../komponenten/Basis';
import { db } from '../../data/db';

export function EinstellungenSeite() {
  const { app } = useZustand();
  const [imCache, setImCache] = useState<boolean>();
  const [laden, setLaden] = useState<number>();
  const [meldung, setMeldung] = useState<{ art: 'erfolg' | 'warnung'; text: string }>();
  const [mitBildern, setMitBildern] = useState(true);
  const [speicher, setSpeicher] = useState<string>();

  useEffect(() => {
    modellImCache(app.modell).then(setImCache);
  }, [app.modell, laden]);
  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setSpeicher(`${Math.round((e.usage ?? 0) / 1e6)} MB belegt`));
  }, []);

  const exportStarten = async () => {
    const d = await exportieren({ mitBildern });
    const blob = new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bikefit-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  const importStarten = async (f: File, modus: 'ersetzen' | 'ergaenzen') => {
    try {
      const d = pruefeExport(JSON.parse(await f.text()));
      if (modus === 'ersetzen' && !confirm('Alle vorhandenen Daten werden ersetzt. Fortfahren?')) return;
      const r = await importieren(d, modus);
      await neuLaden();
      setMeldung({ art: 'erfolg', text: `Importiert: ${r.raeder} Räder, ${r.messungen} Messungen.` });
    } catch (e) {
      setMeldung({ art: 'warnung', text: e instanceof Error ? e.message : String(e) });
    }
  };

  const allesLoeschen = async () => {
    if (!confirm('Wirklich ALLE Räder, Messungen, Videos und Einstellungen löschen?')) return;
    const d = await db();
    for (const s of ['raeder', 'messungen', 'videos', 'app'] as const) await d.clear(s);
    await neuLaden();
    setMeldung({ art: 'erfolg', text: 'Alle Daten gelöscht.' });
  };

  return (
    <div class="stapel">
      <h1>Einstellungen</h1>
      {meldung && <Hinweis art={meldung.art}>{meldung.text}</Hinweis>}
      <a class="knopf primaer gross" href="#/hilfe">
        📖 Anleitung &amp; Vorgehensweise
      </a>
      <Karte titel="Darstellung">
        <Segmente
          wert={app.theme}
          optionen={[
            { wert: 'auto', text: 'System' },
            { wert: 'dunkel', text: 'Dunkel' },
            { wert: 'hell', text: 'Hell' }
          ]}
          onWert={(t) => setzeApp({ theme: t })}
        />
      </Karte>
      <Karte titel="Posenerkennung">
        <Segmente<ModellVariante>
          wert={app.modell}
          optionen={[
            { wert: 'lite', text: 'Lite (schnell)' },
            { wert: 'full', text: 'Full (Standard)' },
            { wert: 'heavy', text: 'Heavy (genau, langsam)' }
          ]}
          onWert={(m) => setzeApp({ modell: m })}
        />
        <p class="klein">
          Das Modell wird einmalig von Google (storage.googleapis.com) geladen und danach aus dem Cache verwendet – offline nutzbar. Status:{' '}
          {imCache === undefined ? '…' : imCache ? '✓ im Cache' : 'noch nicht geladen'}
        </p>
        {laden !== undefined && laden < 1 && <Fortschritt wert={laden} text={`${Math.round(laden * 100)} %`} />}
        <button
          onClick={async () => {
            setLaden(0);
            try {
              await ladeModell(app.modell, setLaden);
            } catch (e) {
              setMeldung({ art: 'warnung', text: String(e) });
            }
            setLaden(1);
          }}
        >
          Modell jetzt für Offline-Nutzung laden
        </button>
      </Karte>
      <Karte titel="Datenschutz &amp; Speicher">
        <label class="check">
          <input type="checkbox" checked={app.videosSpeichern} onChange={(e) => setzeApp({ videosSpeichern: (e.currentTarget as HTMLInputElement).checked })} /> Videos zusätzlich zu den Messwerten
          lokal speichern
        </label>
        <p class="klein">Standard: aus – nur Messwerte und einzelne Standbilder werden gespeichert. {speicher}</p>
        <p class="klein">Keine Uploads, kein Tracking, keine Cookies. Einziger externer Request: einmaliges Laden des Posenmodells.</p>
      </Karte>
      <Karte titel="Export / Import">
        <label class="check">
          <input type="checkbox" checked={mitBildern} onChange={(e) => setMitBildern((e.currentTarget as HTMLInputElement).checked)} /> Standbilder mit exportieren
        </label>
        <div class="knopfleiste">
          <button class="primaer" onClick={exportStarten}>
            ⬇ Als JSON exportieren
          </button>
          <label class="knopf">
            ⬆ Import (ergänzen)
            <input type="file" accept="application/json,.json" hidden onChange={(e) => { const f = (e.currentTarget as HTMLInputElement).files?.[0]; if (f) importStarten(f, 'ergaenzen'); }} />
          </label>
          <label class="knopf">
            ⬆ Import (ersetzen)
            <input type="file" accept="application/json,.json" hidden onChange={(e) => { const f = (e.currentTarget as HTMLInputElement).files?.[0]; if (f) importStarten(f, 'ersetzen'); }} />
          </label>
        </div>
        <p class="klein">Videos werden nicht exportiert.</p>
      </Karte>
      <Karte titel="Zurücksetzen">
        <button class="gefahr" onClick={allesLoeschen}>
          Alle Daten löschen
        </button>
      </Karte>
      <p class="klein">Zielbereiche anpassen: <code>src/config/zielbereiche.ts</code> (siehe README).</p>
    </div>
  );
}
