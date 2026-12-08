/* Speicher: IndexedDB mit Datenversion, Migrationen, Export/Import und Logbuch. */
export const DATENVERSION = 1;
const DB_NAME = 'mundwerk';
export const SPEICHER = {
  profile: { keyPath: 'id' },
  karten: { keyPath: 'key', index: 'pid' },
  protokoll: { keyPath: 'nr', autoIncrement: true, index: 'pid' },   // nur anhängend
  antworten: { keyPath: 'nr', autoIncrement: true, index: 'pid' },
  einheiten: { keyPath: 'nr', autoIncrement: true, index: 'pid' },
  einstellungen: { keyPath: 'k' },
  logbuch: { keyPath: 'nr', autoIncrement: true }
};

/* Migrationen für Datenbestände (auch für importierte Dateien): Schlüssel = Zielversion */
export const MIGRATIONEN = {
  // 2: daten => { ...; return daten; }
};
export function migriere(paket, ziel = DATENVERSION, schritte = MIGRATIONEN) {
  if (!paket || paket.app !== 'mundwerk' || typeof paket.daten !== 'object') throw new Error('Das ist keine Mundwerk-Sicherung.');
  if (!Number.isInteger(paket.datenversion) || paket.datenversion < 1) throw new Error('Datenversion fehlt.');
  if (paket.datenversion > ziel) throw new Error('Die Sicherung stammt aus einer neueren App-Version. Bitte zuerst die App aktualisieren.');
  let daten = paket.daten;
  for (let v = paket.datenversion + 1; v <= ziel; v++) if (schritte[v]) daten = schritte[v](daten);
  return daten;
}

let dbVersprechen;
function oeffnen() {
  return dbVersprechen ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DATENVERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      for (const [name, o] of Object.entries(SPEICHER)) {
        if (db.objectStoreNames.contains(name)) continue;
        const s = db.createObjectStore(name, { keyPath: o.keyPath, autoIncrement: !!o.autoIncrement });
        if (o.index) s.createIndex(o.index, o.index);
      }
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); };
    r.onerror = () => rej(r.error);
  });
}
async function tx(namen, modus, fn) {
  const db = await oeffnen();
  return new Promise((res, rej) => {
    const t = db.transaction(namen, modus);
    let wert;
    const r = fn(t);
    if (r) r.onsuccess = () => { wert = r.result; };
    t.oncomplete = () => res(wert);
    t.onerror = t.onabort = () => rej(t.error);
  });
}

export const hole = (s, k) => tx(s, 'readonly', t => t.objectStore(s).get(k));
export const alle = (s, pid) => tx(s, 'readonly', t => pid === undefined ? t.objectStore(s).getAll() : t.objectStore(s).index('pid').getAll(pid));
export const setze = (s, v) => tx(s, 'readwrite', t => t.objectStore(s).put(v));
export const dazu = (s, v) => tx(s, 'readwrite', t => t.objectStore(s).add(v));
export const entferne = (s, k) => tx(s, 'readwrite', t => t.objectStore(s).delete(k));
export const leere = s => tx(s, 'readwrite', t => t.objectStore(s).clear());
export const einstellung = async (k, standard) => (await hole('einstellungen', k))?.v ?? standard;
export const merke = (k, v) => setze('einstellungen', { k, v });

export async function log(text, fehler = false) {
  try {
    await dazu('logbuch', { t: Date.now(), text: String(text).slice(0, 500), f: fehler });
    const l = await alle('logbuch');
    for (const e of l.slice(0, Math.max(0, l.length - 400))) await entferne('logbuch', e.nr);
  } catch (e) { console.warn('Logbuch nicht schreibbar', e); }
}

export async function exportiere(appVersion) {
  const daten = {};
  for (const s of Object.keys(SPEICHER)) daten[s] = await alle(s);
  return { app: 'mundwerk', appVersion, datenversion: DATENVERSION, erstellt: new Date().toISOString(), daten };
}

/* Prüft zuerst vollständig, ersetzt dann alles in EINER Transaktion (ganz oder gar nicht) */
export async function importiere(paket) {
  const daten = migriere(paket);
  const namen = Object.keys(SPEICHER);
  if (!Array.isArray(daten.profile)) throw new Error('Sicherung ist unvollständig.');
  for (const s of namen) {
    if (daten[s] !== undefined && !Array.isArray(daten[s])) throw new Error('Sicherung ist beschädigt: ' + s);
    for (const v of daten[s] || []) if (!v || (!SPEICHER[s].autoIncrement && typeof v[SPEICHER[s].keyPath] !== 'string')) throw new Error('Sicherung ist beschädigt: ' + s);
  }
  await tx(namen, 'readwrite', t => {
    for (const s of namen) { const os = t.objectStore(s); os.clear(); for (const v of daten[s] || []) os.put(v); }
  });
}

export async function allesLoeschen() {
  await tx(Object.keys(SPEICHER), 'readwrite', t => { for (const s of Object.keys(SPEICHER)) t.objectStore(s).clear(); });
}
