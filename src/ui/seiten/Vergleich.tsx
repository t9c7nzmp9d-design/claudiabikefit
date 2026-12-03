import { useEffect, useState } from 'preact/hooks';
import type { Messung, MetrikId, Rad } from '../../core/types';
import { METRIK_INFO, zieleFuer } from '../../config/zielbereiche';
import { ampel, bereichText } from '../../core/bewertung';
import { holeMessung, holeRad, messungenFuerRad } from '../../data/db';
import { datum, gehe, zahl } from '../store';
import { AmpelPunkt } from '../komponenten/Basis';
import { BildMitOverlay } from '../komponenten/Ergebnis';
import { MODUS_TEXT } from './Raeder';

export function Vergleich({ a, b }: { a?: string; b?: string }) {
  const [ma, setMa] = useState<Messung>();
  const [mb, setMb] = useState<Messung>();
  const [rad, setRad] = useState<Rad>();
  const [alle, setAlle] = useState<Messung[]>([]);
  useEffect(() => {
    (async () => {
      const x = a ? await holeMessung(a) : undefined;
      const y = b ? await holeMessung(b) : undefined;
      setMa(x);
      setMb(y);
      const r = x ?? y;
      if (r) {
        setRad(await holeRad(r.radId));
        setAlle(await messungenFuerRad(r.radId));
      }
    })();
  }, [a, b]);
  if (!ma || !mb) return <p>Bitte zwei Messungen wählen. <a href="#/messungen">Zu den Messungen</a></p>;
  const ziele = zieleFuer(rad?.typ ?? 'rennrad', rad?.unterart);
  const metriken = (Object.keys(METRIK_INFO) as MetrikId[]).filter((k) => ma.werte.some((w) => w.metrik === k) || mb.werte.some((w) => w.metrik === k));
  const wahl = (seite: 'a' | 'b') => (
    <select value={seite === 'a' ? ma.id : mb.id} onChange={(e) => gehe(`vergleich?a=${seite === 'a' ? (e.currentTarget as HTMLSelectElement).value : ma.id}&b=${seite === 'b' ? (e.currentTarget as HTMLSelectElement).value : mb.id}`)}>
      {alle.map((m) => (
        <option value={m.id}>
          {datum(m.datum)} · {MODUS_TEXT[m.modus]}
        </option>
      ))}
    </select>
  );
  // Einstellungsänderungen zwischen den Messungen
  const ea = ma.einstellungen ?? {};
  const eb = mb.einstellungen ?? {};
  const geaendert = (Object.keys({ ...ea, ...eb }) as (keyof typeof ea)[]).filter((k) => k !== 'notizen' && ea[k] !== eb[k]);

  return (
    <div class="stapel">
      <h1>Vorher / Nachher</h1>
      <div class="vergleich-kopf">
        <div>
          <small>Vorher</small>
          {wahl('a')}
        </div>
        <div>
          <small>Nachher</small>
          {wahl('b')}
        </div>
      </div>
      {geaendert.length > 0 && (
        <p class="klein">
          Geänderte Einstellungen: {geaendert.map((k) => `${k.replace(/Mm$|Grad$/, '')}: ${ea[k] ?? '–'} → ${eb[k] ?? '–'}`).join(' · ')}
        </p>
      )}
      <div class="tabelle-wrap">
        <table class="tabelle">
          <thead>
            <tr>
              <th>Messgröße</th>
              <th>Vorher</th>
              <th>Nachher</th>
              <th>Δ</th>
              <th>Ziel</th>
            </tr>
          </thead>
          <tbody>
            {metriken.map((k) => {
              const x = ma.werte.find((w) => w.metrik === k);
              const y = mb.werte.find((w) => w.metrik === k);
              const e = METRIK_INFO[k].einheit;
              const b = ziele.bereiche[k];
              return (
                <tr>
                  <td>{METRIK_INFO[k].label}</td>
                  <td class="zahl">
                    {x && <AmpelPunkt a={ampel(x.wert, b)} />} {zahl(x?.wert)} {e}
                  </td>
                  <td class="zahl">
                    {y && <AmpelPunkt a={ampel(y.wert, b)} />} {zahl(y?.wert)} {e}
                  </td>
                  <td class="zahl">{x && y ? `${y.wert - x.wert > 0 ? '+' : ''}${zahl(y.wert - x.wert, 1)}` : '–'}</td>
                  <td class="zahl">{bereichText(b, e)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p class="klein">Unterschiede unter ca. 3–5° liegen im Bereich der Messunsicherheit.</p>
      {(['ut', 'drei_uhr', 'ot', 'griff'] as const).map((p) => {
        const bx = ma.bilder.find((x) => x.position === p);
        const by = mb.bilder.find((x) => x.position === p);
        if (!bx && !by) return null;
        return (
          <div class="nebeneinander">
            {bx ? <BildMitOverlay bild={bx} ziele={ziele} mmProPx={p === 'drei_uhr' ? ma.mmProPx : undefined} /> : <div />}
            {by ? <BildMitOverlay bild={by} ziele={ziele} mmProPx={p === 'drei_uhr' ? mb.mmProPx : undefined} /> : <div />}
          </div>
        );
      })}
    </div>
  );
}
