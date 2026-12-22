import { COLLECTIONS, type KV, type Row } from './kv';

const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const finished = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error); });

export async function openIdb(name = 'lectopace'): Promise<KV> {
  const req = indexedDB.open(name, 1);
  req.onupgradeneeded = () => { for (const c of COLLECTIONS) req.result.createObjectStore(c, { keyPath: 'id' }); };
  const db = await done(req);
  return {
    all: (c) => done(db.transaction(c).objectStore(c).getAll() as IDBRequest<Row[]>),
    get: async (c, id) => ((await done(db.transaction(c).objectStore(c).get(id))) as Row | undefined)?.value,
    async put(rows) {
      if (!rows.length) return;
      const t = db.transaction([...new Set(rows.map((r) => r.c))], 'readwrite');
      for (const { c, id, value } of rows) t.objectStore(c).put({ id, value });
      await finished(t);
    },
    async del(rows) {
      if (!rows.length) return;
      const t = db.transaction([...new Set(rows.map((r) => r.c))], 'readwrite');
      for (const { c, id } of rows) t.objectStore(c).delete(id);
      await finished(t);
    },
    async clear() {
      const t = db.transaction([...COLLECTIONS], 'readwrite');
      for (const c of COLLECTIONS) t.objectStore(c).clear();
      await finished(t);
    },
  };
}
