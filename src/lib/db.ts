import { openDB } from 'idb';

const DB_NAME = 'optical-store';
const DB_VERSION = 1;
const STORE = 'images';

async function db() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    },
  });
}

export async function saveImage(id: string, blob: Blob): Promise<void> {
  const d = await db();
  await d.put(STORE, blob, id);
}

export async function getImage(id: string): Promise<Blob | undefined> {
  const d = await db();
  return d.get(STORE, id);
}

export async function deleteImage(id: string): Promise<void> {
  const d = await db();
  await d.delete(STORE, id);
}

export async function getImageUrl(id: string): Promise<string | null> {
  const blob = await getImage(id);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}
