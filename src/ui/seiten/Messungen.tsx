import { useEffect, useState } from 'preact/hooks';
import type { Messung } from '../../core/types';
import { messungenFuerRad } from '../../data/db';
import { ampel } from '../../core/bewertung';
import { zieleFuer } from '../../config/zielbereiche';
import { datum, useZustand } from '../store';
import { Hinweis } from '../komponenten/Basis';
import { MODUS_TEXT } from './Raeder';

export function Messungen() {
  const { aktivesRad } = useZustand();
  const [liste, setListe] = useState<Messung[]>([]);
  const [wahl, setWahl] = useState<string[]>([]);
  useEffect(() => {
    if (aktivesRad) messungenFuerRad(aktivesRad.id).then(setListe);
  }, [aktivesRad?.id]);
  if (!aktivesRad) return <Hinweis>Noch kein Rad angelegt.</Hinweis>;
  const ziele = zieleFuer(aktivesRad.typ, aktivesRad.unterart);
  const umschalten = (id: string) => setWahl((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w.slice(-1), id]));
  return (
    <div class="stapel">
      <h1>Messungen · {aktivesRad.name}</h1>
      {liste.length === 0 && <p>Noch keine Messungen. Starte mit der <a href="#/foto">Foto-</a> oder <a href="#/video">Videoanalyse</a>.</p>}
      {liste.length >= 2 && <p class="klein">Zwei Messungen anhaken, um sie zu vergleichen.</p>}
      <div class="liste">
        {liste.map((m) => {
          const a = m.werte.map((w) => ampel(w.wert, ziele.bereiche[w.metrik]));
          return (
            <div class="listeneintrag zeile">
              {liste.length >= 2 && <input type="checkbox" aria-label="Für Vergleich wählen" checked={wahl.includes(m.id)} onChange={() => umschalten(m.id)} />}
              <a href={`#/messung/${m.id}`} class="wachsen">
                <strong>{datum(m.datum)}</strong>
                <small>
                  {MODUS_TEXT[m.modus]} · {a.filter((x) => x === 'gruen').length} grün · {a.filter((x) => x === 'gelb').length} gelb · {a.filter((x) => x === 'rot').length} rot
                  {m.notiz ? ` · ${m.notiz}` : ''}
                </small>
              </a>
              {m.bilder[0] && <img class="mini" src={m.bilder[0].dataUrl} alt="" />}
            </div>
          );
        })}
      </div>
      {wahl.length === 2 && (
        <a class="knopf primaer" href={`#/vergleich?a=${wahl[0]}&b=${wahl[1]}`}>
          Vergleichen
        </a>
      )}
    </div>
  );
}
