// Everything is stored on this device in IndexedDB. Nothing is sent anywhere.
const NAME = 'cyberquest';
const STORES = ['notes', 'cards', 'images', 'kv'];
let db;

export const state = { notes: new Map(), cards: new Map(), images: new Map(), kv: new Map() };

const wrap = (req) => new Promise((res, rej) => {
  req.onsuccess = () => res(req.result);
  req.onerror = () => rej(req.error);
});

export async function open() {
  const req = indexedDB.open(NAME, 1);
  req.onupgradeneeded = () => STORES.forEach((s) => req.result.createObjectStore(s, { keyPath: 'id' }));
  db = await wrap(req);
  for (const s of STORES) {
    const rows = await wrap(db.transaction(s).objectStore(s).getAll());
    rows.forEach((r) => state[s].set(r.id, r));
  }
}

// Other open tabs are told about each change, so an old copy there cannot overwrite a newer one.
const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel(NAME) : null;
export function onExternalChange(fn) {
  if (channel) channel.onmessage = ({ data: { store, row } }) => { state[store].set(row.id, row); fn(store, row); };
}

// Resolves to true once the row is really written to disk.
export function put(store, row) {
  state[store].set(row.id, row);
  return new Promise((res, rej) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(row);
    tx.oncomplete = () => { channel?.postMessage({ store, row }); res(true); };
    tx.onabort = tx.onerror = () => rej(tx.error);
  }).catch((e) => { alert('Could not save: ' + (e?.message || 'storage error') + '\nExport a backup from Settings.'); return false; });
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
// Deleted rows stay as empty markers so a merge from another device does not bring them back.
export const remove = (store, id) => put(store, { id, deleted: true, updated: Date.now() });
export const live = (store) => [...state[store].values()].filter((r) => !r.deleted);

export const getKV = (id, fallback) => state.kv.get(id)?.value ?? fallback;
export const setKV = (id, value) => put('kv', { id, value, updated: Date.now() });

export const today = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function logActivity() {
  const id = 'day:' + today();
  setKV(id, getKV(id, 0) + 1);
}

export function streak() {
  let n = 0;
  // A streak survives until the end of today, so start from yesterday if nothing is logged yet.
  let i = getKV('day:' + today(), 0) ? 0 : -1;
  while (getKV('day:' + today(i), 0)) { n++; i--; }
  return n;
}

export const exportData = () => JSON.stringify({
  app: NAME,
  version: 1,
  exported: new Date().toISOString(),
  ...Object.fromEntries(STORES.map((s) => [s, [...state[s].values()]])),
});

// Merge: for each id, the most recently updated copy wins.
export async function importData(text) {
  const data = JSON.parse(text);
  if (data.app !== NAME) throw new Error('This is not a CyberQuest backup file.');
  let changed = 0;
  for (const s of STORES) {
    for (const row of data[s] || []) {
      if (!row || typeof row.id !== 'string' || !/^[\w:.\-]+$/.test(row.id)) continue;
      const mine = state[s].get(row.id);
      if (mine && (mine.updated || 0) >= (row.updated || 0)) continue;
      await put(s, row);
      changed++;
    }
  }
  return changed;
}
