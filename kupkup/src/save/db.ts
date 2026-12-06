/** IndexedDB storage for worlds (via idb). */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { countEdits, newWorldId, type SaveData, type WorldMeta } from './serialize';

interface KupDB extends DBSchema {
  meta: { key: string; value: WorldMeta };
  worlds: { key: string; value: SaveData };
}

let dbp: Promise<IDBPDatabase<KupDB>> | null = null;

function db() {
  if (!dbp) {
    dbp = openDB<KupDB>('kupkup', 1, {
      upgrade(d) {
        d.createObjectStore('meta', { keyPath: 'id' });
        d.createObjectStore('worlds', { keyPath: 'id' });
      },
    });
  }
  return dbp;
}

export async function listWorlds(): Promise<WorldMeta[]> {
  const all = await (await db()).getAll('meta');
  return all.sort((a, b) => b.updated - a.updated);
}

export async function loadWorld(id: string): Promise<SaveData | undefined> {
  return (await db()).get('worlds', id);
}

export async function saveWorld(data: SaveData, thumb?: string): Promise<void> {
  const d = await db();
  const prev = await d.get('meta', data.id);
  const meta: WorldMeta = {
    id: data.id,
    name: data.name,
    seed: data.seed,
    created: data.created,
    updated: data.updated,
    thumb: thumb ?? prev?.thumb,
    blocksChanged: countEdits(data.edits),
  };
  const tx = d.transaction(['meta', 'worlds'], 'readwrite');
  await Promise.all([tx.objectStore('worlds').put(data), tx.objectStore('meta').put(meta), tx.done]);
}

export async function renameWorld(id: string, name: string): Promise<void> {
  const d = await db();
  const data = await d.get('worlds', id);
  const meta = await d.get('meta', id);
  if (!data || !meta) return;
  data.name = name; meta.name = name;
  const tx = d.transaction(['meta', 'worlds'], 'readwrite');
  await Promise.all([tx.objectStore('worlds').put(data), tx.objectStore('meta').put(meta), tx.done]);
}

export async function deleteWorld(id: string): Promise<void> {
  const d = await db();
  const tx = d.transaction(['meta', 'worlds'], 'readwrite');
  await Promise.all([tx.objectStore('worlds').delete(id), tx.objectStore('meta').delete(id), tx.done]);
}

export async function copyWorld(id: string, name: string): Promise<SaveData | undefined> {
  const d = await db();
  const data = await d.get('worlds', id);
  const meta = await d.get('meta', id);
  if (!data) return undefined;
  const now = Date.now();
  const copy: SaveData = { ...structuredClone(data), id: newWorldId(), name, created: now, updated: now };
  await saveWorld(copy, meta?.thumb);
  return copy;
}

/** For tests. */
export async function _resetDbForTests() {
  if (dbp) (await dbp).close();
  dbp = null;
}
