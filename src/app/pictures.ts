// Fetches private pictures once and remembers them. The ones behind the countdown are also kept on the phone,
// so the app opens with its picture straight away and offline. Unpairing clears them.
import { onPair, send } from './state.ts';

const seen = new Map<string, string>(), asking = new Map<string, Promise<string>>();

let shelf: Promise<IDBDatabase | null> | undefined;
const open = () => shelf ??= new Promise(done => {
  try {
    const r = indexedDB.open('ww', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pictures');
    r.onsuccess = () => done(r.result); r.onerror = r.onblocked = () => done(null);
  } catch { done(null); } // private browsing, say: pictures are then fetched each time
});
async function use<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const db = await open(); if (!db) return undefined;
  return new Promise(done => { try { const r = work(db.transaction('pictures', mode).objectStore('pictures')); r.onsuccess = () => done(r.result); r.onerror = () => done(undefined); } catch { done(undefined); } });
}

export const ready = (id: string) => seen.get(id);
/** One that was sent from here needn't be fetched back. */
export const know = (id: string, data: string): void => { seen.set(id, data); };
/** Empty when it cannot be fetched just now. */
export function picture(id: string, keep = false): Promise<string> {
  const have = seen.get(id); if (have) return Promise.resolve(have);
  const going = asking.get(id); if (going) return going;
  const get = (async () => {
    let data = keep ? await use<string>('readonly', s => s.get(id)) ?? '' : '';
    if (!data) { data = (await send({ action: 'picture', pictureId: id })).picture ?? ''; if (data && keep) void use('readwrite', s => s.put(data, id)); }
    if (data) seen.set(id, data);
    return data;
  })().finally(() => asking.delete(id));
  asking.set(id, get);
  return get;
}
/** Lets go of any that have been taken out of the pool. */
export async function keepOnly(ids: string[]): Promise<void> {
  for (const k of await use('readonly', s => s.getAllKeys()) ?? []) if (!ids.includes(String(k))) void use('readwrite', s => s.delete(k));
}
onPair.push(() => { seen.clear(); void use('readwrite', s => s.clear()); });
