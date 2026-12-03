import { setzeApp, useRoute, useZustand } from './store';
import { Start } from './seiten/Start';
import { Raeder, RadDetail } from './seiten/Raeder';
import { Rechner } from './seiten/Rechner';
import { Symptome } from './seiten/Symptome';
import { Anleitung } from './seiten/Anleitung';
import { Foto } from './seiten/Foto';
import { Video } from './seiten/Video';
import { MessungSeite } from './seiten/Messung';
import { Vergleich } from './seiten/Vergleich';
import { Bericht } from './seiten/Bericht';
import { EinstellungenSeite } from './seiten/Einstellungen';
import { Messungen } from './seiten/Messungen';
import { Hilfe } from './seiten/Hilfe';

const NAV: { pfad: string; text: string; icon: string }[] = [
  { pfad: '', text: 'Start', icon: '⌂' },
  { pfad: 'raeder', text: 'Räder', icon: '🚲' },
  { pfad: 'rechner', text: 'Rechner', icon: '📐' },
  { pfad: 'foto', text: 'Foto', icon: '📷' },
  { pfad: 'video', text: 'Video', icon: '🎥' },
  { pfad: 'messungen', text: 'Messungen', icon: '📊' }
];

export function App() {
  const { pfad, query } = useRoute();
  const z = useZustand();
  const [seite, id] = pfad;

  let inhalt;
  switch (seite) {
    case 'raeder':
      inhalt = <Raeder />;
      break;
    case 'rad':
      inhalt = <RadDetail id={id} />;
      break;
    case 'rechner':
      inhalt = <Rechner />;
      break;
    case 'symptome':
      inhalt = <Symptome />;
      break;
    case 'anleitung':
      inhalt = <Anleitung abschnitt={id} />;
      break;
    case 'foto':
      inhalt = <Foto />;
      break;
    case 'video':
      inhalt = <Video modus={query.get('modus') === 'frei' ? 'frei' : 'fix'} />;
      break;
    case 'messungen':
      inhalt = <Messungen />;
      break;
    case 'messung':
      inhalt = <MessungSeite id={id} />;
      break;
    case 'vergleich':
      inhalt = <Vergleich a={query.get('a') ?? undefined} b={query.get('b') ?? undefined} />;
      break;
    case 'bericht':
      inhalt = <Bericht id={id} />;
      break;
    case 'hilfe':
      inhalt = <Hilfe />;
      break;
    case 'einstellungen':
      inhalt = <EinstellungenSeite />;
      break;
    default:
      inhalt = <Start />;
  }

  const aktiv = seite ?? '';
  return (
    <div class={`app ${seite === 'bericht' ? 'app-druck' : ''}`}>
      <header class="kopf">
        <a href="#/" class="logo">
          <img src="icon.svg" alt="" width={28} height={28} /> BikeFit
        </a>
        {z.raeder.length > 0 && (
          <select
            class="rad-wahl"
            aria-label="Aktives Rad"
            value={z.app.aktivesRadId}
            onChange={(e) => setzeApp({ aktivesRadId: (e.currentTarget as HTMLSelectElement).value })}
          >
            {z.raeder.map((r) => (
              <option value={r.id}>{r.name}</option>
            ))}
          </select>
        )}
        <a href="#/einstellungen" class="kopf-knopf" aria-label="Einstellungen">
          ⚙︎
        </a>
      </header>
      <main class="inhalt">{z.geladen ? inhalt : <p>Lade …</p>}</main>
      <nav class="navleiste">
        {NAV.map((n) => (
          <a href={`#/${n.pfad}`} class={aktiv === n.pfad || (n.pfad === 'raeder' && aktiv === 'rad') || (n.pfad === 'messungen' && (aktiv === 'messung' || aktiv === 'vergleich')) ? 'aktiv' : ''}>
            <span aria-hidden="true">{n.icon}</span>
            {n.text}
          </a>
        ))}
      </nav>
    </div>
  );
}
