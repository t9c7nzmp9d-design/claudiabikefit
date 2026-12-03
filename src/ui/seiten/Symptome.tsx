import { useState } from 'preact/hooks';
import { ARZT_HINWEIS, SYMPTOME } from '../../core/symptome';
import { KATEGORIE_LABEL, PRIORITAET } from '../../config/zielbereiche';
import { Hinweis, Karte } from '../komponenten/Basis';

export function Symptome() {
  const [id, setId] = useState<string>();
  const [erledigt, setErledigt] = useState<Record<string, boolean>>({});
  const s = SYMPTOME.find((x) => x.id === id);
  const ursachen = s ? [...s.ursachen].sort((a, b) => PRIORITAET.indexOf(a.kategorie) - PRIORITAET.indexOf(b.kategorie)) : [];
  return (
    <div class="stapel">
      <h1>Symptom-Assistent</h1>
      <p>Wo hast du Beschwerden?</p>
      <div class="chips">
        {SYMPTOME.map((x) => (
          <button class={x.id === id ? 'chip aktiv' : 'chip'} onClick={() => setId(x.id)}>
            {x.titel}
          </button>
        ))}
      </div>
      {s && (
        <Karte titel={s.titel}>
          <p class="klein">Wahrscheinliche Ursachen in Fitting-Reihenfolge. Probiere immer nur <strong>einen</strong> Schritt aus und teste ihn einige Ausfahrten lang.</p>
          <ol class="ursachen">
            {ursachen.map((u, i) => {
              const key = `${s.id}-${i}`;
              return (
                <li class={erledigt[key] ? 'erledigt' : ''}>
                  <small>{KATEGORIE_LABEL[u.kategorie]}</small>
                  <strong>{u.text}</strong>
                  <p>→ {u.schritt}</p>
                  <label class="check">
                    <input type="checkbox" checked={!!erledigt[key]} onChange={(e) => setErledigt({ ...erledigt, [key]: (e.currentTarget as HTMLInputElement).checked })} /> ausprobiert
                  </label>
                </li>
              );
            })}
          </ol>
          {s.arztHinweis && <Hinweis art="warnung">{s.arztHinweis}</Hinweis>}
        </Karte>
      )}
      <Hinweis art="warnung">{ARZT_HINWEIS}</Hinweis>
    </div>
  );
}
