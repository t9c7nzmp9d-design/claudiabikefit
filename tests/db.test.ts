import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { alleRaeder, messungenFuerRad, neuesRad, speichereMessung, speichereRad, stelleWiederHer, loescheRad, ladeApp } from '../src/data/db';
import { exportieren, importieren, pruefeExport } from '../src/data/exportImport';

describe('Datenmodell und Radprofile (IndexedDB)', () => {
  it('Rad anlegen, Historie bei Änderung, Wiederherstellen', async () => {
    let r = await speichereRad(neuesRad({ name: 'Renner', typ: 'rennrad', einstellungen: { sattelhoeheMm: 740 } }));
    expect(r.historie).toHaveLength(1);
    r = await speichereRad({ ...r, name: 'Renner 2' });
    expect(r.historie).toHaveLength(1); // nur Name geändert
    r = await speichereRad({ ...r, einstellungen: { sattelhoeheMm: 745 } }, 'höher');
    expect(r.historie).toHaveLength(2);
    r = await stelleWiederHer(r, r.historie[0].id);
    expect(r.einstellungen.sattelhoeheMm).toBe(740);
    expect(r.historie).toHaveLength(3);
    expect((await alleRaeder()).length).toBe(1);
  });

  it('Messungen je Rad, Export/Import, Löschen', async () => {
    const r = await speichereRad(neuesRad({ name: 'Gravel', typ: 'gravel' }));
    await speichereMessung({ id: 'm1', radId: r.id, datum: new Date().toISOString(), modus: 'foto', seite: 'rechts', werte: [{ metrik: 'knieUT', wert: 144, unsicherheit: 4, konfidenz: 0.9 }], bilder: [] });
    expect(await messungenFuerRad(r.id)).toHaveLength(1);
    const exp = pruefeExport(JSON.parse(JSON.stringify(await exportieren())));
    expect(exp.raeder.length).toBe(2);
    await loescheRad(r.id);
    expect(await messungenFuerRad(r.id)).toHaveLength(0);
    await importieren(exp, 'ersetzen');
    expect(await messungenFuerRad(r.id)).toHaveLength(1);
    expect((await ladeApp()).videosSpeichern).toBe(false);
  });

  it('ungültige Importdatei wird abgelehnt', () => {
    expect(() => pruefeExport({ foo: 1 })).toThrow();
  });
});
