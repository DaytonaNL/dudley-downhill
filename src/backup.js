// A second copy of the progress in IndexedDB, the phone's other on-device storage. Nothing leaves the device.
const open = () => new Promise((ok, no) => {
  const q = indexedDB.open('dudley-downhill', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('save'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => no(q.error);
});
let db;
const work = async (mode, fn) => {
  const d = await (db ||= open());
  return new Promise((ok, no) => { const t = d.transaction('save', mode), q = fn(t.objectStore('save')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
};
export async function readBackup() { try { return await Promise.race([work('readonly', (s) => s.get('main')), new Promise((r) => setTimeout(r, 2500))]); } catch { return null; } }
export async function writeBackup(save) { try { await work('readwrite', (s) => s.put(JSON.parse(JSON.stringify(save)), 'main')); return true; } catch { return false; } }
