// Kleine wiederverwendbare UI-Bausteine.
import type { ComponentChildren } from 'preact';
import type { Ampel } from '../../core/types';

export const AMPEL_TEXT: Record<Ampel, string> = { gruen: 'im Bereich', gelb: 'knapp außerhalb', rot: 'außerhalb', grau: 'nicht gemessen' };

export function AmpelPunkt({ a }: { a: Ampel }) {
  return <span class={`ampel ampel-${a}`} title={AMPEL_TEXT[a]} aria-label={AMPEL_TEXT[a]} />;
}

export function Hinweis({ art = 'info', titel, children }: { art?: 'info' | 'warnung' | 'erfolg'; titel?: string; children: ComponentChildren }) {
  return (
    <div class={`hinweis hinweis-${art}`} role={art === 'warnung' ? 'alert' : undefined}>
      {titel && <strong>{titel}</strong>}
      <div>{children}</div>
    </div>
  );
}

export function Karte({ titel, children, aktion }: { titel?: ComponentChildren; children: ComponentChildren; aktion?: ComponentChildren }) {
  return (
    <section class="karte">
      {(titel || aktion) && (
        <header class="karte-kopf">
          {titel && <h2>{titel}</h2>}
          {aktion}
        </header>
      )}
      {children}
    </section>
  );
}

interface ZahlProps {
  label: string;
  wert: number | undefined;
  onWert: (v: number | undefined) => void;
  einheit?: string;
  schritt?: number;
  min?: number;
  max?: number;
  hilfe?: string;
}

export function Zahlenfeld(p: ZahlProps) {
  return (
    <label class="feld">
      <span>{p.label}</span>
      <span class="feld-eingabe">
        <input
          type="number"
          inputMode="decimal"
          step={p.schritt ?? 1}
          min={p.min}
          max={p.max}
          value={p.wert ?? ''}
          onInput={(e) => {
            const s = (e.currentTarget as HTMLInputElement).value.replace(',', '.');
            const v = s === '' ? undefined : Number(s);
            p.onWert(v !== undefined && Number.isFinite(v) ? v : undefined);
          }}
        />
        {p.einheit && <em>{p.einheit}</em>}
      </span>
      {p.hilfe && <small>{p.hilfe}</small>}
    </label>
  );
}

export function Textfeld({ label, wert, onWert, mehrzeilig, platzhalter }: { label: string; wert?: string; onWert: (v: string) => void; mehrzeilig?: boolean; platzhalter?: string }) {
  return (
    <label class="feld">
      <span>{label}</span>
      {mehrzeilig ? (
        <textarea rows={3} value={wert ?? ''} placeholder={platzhalter} onInput={(e) => onWert((e.currentTarget as HTMLTextAreaElement).value)} />
      ) : (
        <input type="text" value={wert ?? ''} placeholder={platzhalter} onInput={(e) => onWert((e.currentTarget as HTMLInputElement).value)} />
      )}
    </label>
  );
}

export function Auswahl<T extends string>({ label, wert, optionen, onWert }: { label: string; wert: T | undefined; optionen: { wert: T; text: string }[]; onWert: (v: T) => void }) {
  return (
    <label class="feld">
      <span>{label}</span>
      <select value={wert ?? ''} onChange={(e) => onWert((e.currentTarget as HTMLSelectElement).value as T)}>
        {wert === undefined && <option value="">– bitte wählen –</option>}
        {optionen.map((o) => (
          <option value={o.wert}>{o.text}</option>
        ))}
      </select>
    </label>
  );
}

export function Segmente<T extends string>({ wert, optionen, onWert }: { wert: T; optionen: { wert: T; text: string }[]; onWert: (v: T) => void }) {
  return (
    <div class="segmente" role="radiogroup">
      {optionen.map((o) => (
        <button type="button" role="radio" aria-checked={o.wert === wert} class={o.wert === wert ? 'aktiv' : ''} onClick={() => onWert(o.wert)}>
          {o.text}
        </button>
      ))}
    </div>
  );
}

export function Aufklapp({ titel, children, offen }: { titel: string; children: ComponentChildren; offen?: boolean }) {
  return (
    <details class="aufklapp" open={offen}>
      <summary>{titel}</summary>
      <div class="aufklapp-inhalt">{children}</div>
    </details>
  );
}

export function Fortschritt({ wert, text }: { wert: number; text?: string }) {
  return (
    <div class="fortschritt">
      <div class="fortschritt-balken" style={{ width: `${Math.round(wert * 100)}%` }} />
      {text && <span>{text}</span>}
    </div>
  );
}
