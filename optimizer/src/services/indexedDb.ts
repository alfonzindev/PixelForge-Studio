import type { FavoriteItem, ProcessHistoryRecord, UserPreferences } from '../types';

const DB_NAME = 'pixelforge_local_v1';
const DB_VERSION = 1;
const STORE_HISTORY = 'history';
const STORE_FAVORITES = 'favorites';
const STORE_PREFERENCES = 'preferences';
const STORE_BLOBS = 'localBlobs';
const MAX_CACHED_BLOBS = 24;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  defaultFormat: 'image/webp',
  defaultQuality: 82,
  defaultMaxWidth: 1920,
  defaultMaxHeight: 1920,
  keepAspectRatio: true,
  autoZipThreshold: 3,
  filenameSuffix: '',
  keepTemporaryLocalBlobs: true,
};

interface CachedBlobEntry {
  id: string;
  historyId: string;
  name: string;
  blob: Blob;
  savedAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_FAVORITES)) {
        db.createObjectStore(STORE_FAVORITES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PREFERENCES)) {
        db.createObjectStore(STORE_PREFERENCES, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        const blobStore = db.createObjectStore(STORE_BLOBS, { keyPath: 'id' });
        blobStore.createIndex('historyId', 'historyId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('No se pudo abrir IndexedDB'));
    };
  });

  return dbPromise;
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

// --- Preferences ---
export async function getLocalPreferences(): Promise<UserPreferences> {
  try {
    const record = await runTx<{ key: string; value: UserPreferences } | undefined>(
      STORE_PREFERENCES,
      'readonly',
      (store) => store.get('user_prefs')
    );
    return { ...DEFAULT_PREFERENCES, ...(record?.value ?? {}) };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function saveLocalPreferences(prefs: UserPreferences): Promise<void> {
  await runTx(STORE_PREFERENCES, 'readwrite', (store) =>
    store.put({ key: 'user_prefs', value: prefs })
  );
}

// --- History ---
export async function getAllHistory(): Promise<ProcessHistoryRecord[]> {
  try {
    const records = await runTx<ProcessHistoryRecord[]>(STORE_HISTORY, 'readonly', (store) =>
      store.getAll()
    );
    return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function saveHistoryRecord(
  record: ProcessHistoryRecord,
  blobsToCache?: Array<{ id: string; name: string; blob: Blob }>
): Promise<void> {
  await runTx(STORE_HISTORY, 'readwrite', (store) => store.put(record));

  if (blobsToCache && blobsToCache.length > 0) {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      const store = tx.objectStore(STORE_BLOBS);
      const now = Date.now();
      for (const item of blobsToCache) {
        // Guard against caching huge raw images unnecessarily (> 8 MB per item)
        if (item.blob.size <= 8 * 1024 * 1024) {
          const entry: CachedBlobEntry = {
            id: item.id,
            historyId: record.id,
            name: item.name,
            blob: item.blob,
            savedAt: now,
          };
          store.put(entry);
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    await pruneCachedBlobs();
  }
}

async function pruneCachedBlobs(): Promise<void> {
  try {
    const all = await runTx<CachedBlobEntry[]>(STORE_BLOBS, 'readonly', (store) => store.getAll());
    if (all.length <= MAX_CACHED_BLOBS) return;
    const sorted = all.sort((a, b) => b.savedAt - a.savedAt);
    const toRemove = sorted.slice(MAX_CACHED_BLOBS);
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      const store = tx.objectStore(STORE_BLOBS);
      for (const entry of toRemove) {
        store.delete(entry.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // non-fatal cleanup
  }
}

export async function getCachedBlob(fileId: string): Promise<CachedBlobEntry | undefined> {
  try {
    return await runTx<CachedBlobEntry | undefined>(STORE_BLOBS, 'readonly', (store) =>
      store.get(fileId)
    );
  } catch {
    return undefined;
  }
}

export async function getCachedBlobsForHistory(historyId: string): Promise<CachedBlobEntry[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const index = tx.objectStore(STORE_BLOBS).index('historyId');
      const req = index.getAll(historyId);
      req.onsuccess = () => resolve(req.result as CachedBlobEntry[]);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function deleteHistoryRecord(historyId: string): Promise<void> {
  await runTx(STORE_HISTORY, 'readwrite', (store) => store.delete(historyId));
  const blobs = await getCachedBlobsForHistory(historyId);
  if (blobs.length > 0) {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      const store = tx.objectStore(STORE_BLOBS);
      for (const entry of blobs) {
        store.delete(entry.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
}

export async function clearAllHistory(): Promise<void> {
  await runTx(STORE_HISTORY, 'readwrite', (store) => store.clear());
  await runTx(STORE_BLOBS, 'readwrite', (store) => store.clear());
}

// --- Favorites ---
export async function getAllFavorites(): Promise<FavoriteItem[]> {
  try {
    const list = await runTx<FavoriteItem[]>(STORE_FAVORITES, 'readonly', (store) => store.getAll());
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function saveFavoriteItem(item: FavoriteItem): Promise<void> {
  await runTx(STORE_FAVORITES, 'readwrite', (store) => store.put(item));
}

export async function deleteFavoriteItem(id: string): Promise<void> {
  await runTx(STORE_FAVORITES, 'readwrite', (store) => store.delete(id));
}

// --- Full Local Data Reset ---
export async function purgeAllLocalData(): Promise<void> {
  await runTx(STORE_HISTORY, 'readwrite', (store) => store.clear());
  await runTx(STORE_FAVORITES, 'readwrite', (store) => store.clear());
  await runTx(STORE_PREFERENCES, 'readwrite', (store) => store.clear());
  await runTx(STORE_BLOBS, 'readwrite', (store) => store.clear());
}

export async function estimateLocalStorageUsage(): Promise<{
  historyCount: number;
  favoritesCount: number;
  cachedBlobCount: number;
  cachedBlobBytes: number;
}> {
  const [history, favorites, blobs] = await Promise.all([
    getAllHistory(),
    getAllFavorites(),
    runTx<CachedBlobEntry[]>(STORE_BLOBS, 'readonly', (store) => store.getAll()).catch(() => []),
  ]);

  const cachedBlobBytes = blobs.reduce((acc, item) => acc + (item.blob?.size || 0), 0);
  return {
    historyCount: history.length,
    favoritesCount: favorites.length,
    cachedBlobCount: blobs.length,
    cachedBlobBytes,
  };
}
