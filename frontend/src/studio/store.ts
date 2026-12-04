/** Remembers the script and files in this browser (IndexedDB), so a page reload loses nothing. */

const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open('motion-studio', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Cannot open browser storage'));
  });

let db: Promise<IDBDatabase> | null = null;

async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const d = await (db ??= open());
  return new Promise((resolve, reject) => {
    const tx = d.transaction('kv', mode);
    const req = op(tx.objectStore('kv'));
    tx.oncomplete = () => resolve(req.result as T);
    tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('Browser storage failed'));
  });
}

export const storeGet = <T>(key: string): Promise<T | undefined> => run('readonly', (s) => s.get(key));
export const storeSet = (key: string, value: unknown): Promise<unknown> => run('readwrite', (s) => s.put(value, key));
export const storeDelete = (key: string): Promise<unknown> => run('readwrite', (s) => s.delete(key));
