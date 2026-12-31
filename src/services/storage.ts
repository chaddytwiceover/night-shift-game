import type { PlayerSettings, SaveSnapshot, StoryEndingId } from '../types/game';

const DB_NAME = 'nightshift_floor14_db';
const DB_VERSION = 2;
const STORE_SAVES = 'saves';
const STORE_SETTINGS = 'settings';
const STORE_META = 'meta';

const ACTIVE_SAVE_KEY = 'active_shift';
const SETTINGS_KEY = 'player_settings';
const UNLOCKED_ENDINGS_KEY = 'unlocked_endings';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    dbPromise = Promise.resolve(null);
    return dbPromise;
  }

  dbPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      resolve(db);
    };

    const guardTimer = window.setTimeout(() => {
      finish(null);
    }, 2500);

    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_SAVES)) {
          db.createObjectStore(STORE_SAVES);
        }
        if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
          db.createObjectStore(STORE_SETTINGS);
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
      };

      request.onsuccess = () => {
        window.clearTimeout(guardTimer);
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        finish(db);
      };
      request.onblocked = () => {
        window.clearTimeout(guardTimer);
        finish(null);
      };
      request.onerror = () => {
        window.clearTimeout(guardTimer);
        finish(null);
      };
    } catch {
      window.clearTimeout(guardTimer);
      finish(null);
    }
  });

  return dbPromise;
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut<T>(storeName: string, key: string, value: T): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function idbDelete(storeName: string, key: string): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export const storageService = {
  async loadSettings(): Promise<Partial<PlayerSettings> | null> {
    return idbGet<Partial<PlayerSettings>>(STORE_SETTINGS, SETTINGS_KEY);
  },

  async saveSettings(settings: PlayerSettings): Promise<boolean> {
    return idbPut(STORE_SETTINGS, SETTINGS_KEY, settings);
  },

  async loadShiftSave(): Promise<SaveSnapshot | null> {
    return idbGet<SaveSnapshot>(STORE_SAVES, ACTIVE_SAVE_KEY);
  },

  async saveShift(snapshot: SaveSnapshot): Promise<boolean> {
    const ok = await idbPut(STORE_SAVES, ACTIVE_SAVE_KEY, snapshot);
    if (ok) {
      await idbPut(STORE_META, 'last_saved_at', snapshot.savedAt);
    }
    return ok;
  },

  async clearShiftSave(): Promise<boolean> {
    return idbDelete(STORE_SAVES, ACTIVE_SAVE_KEY);
  },

  async loadUnlockedEndings(): Promise<StoryEndingId[]> {
    const stored = await idbGet<StoryEndingId[]>(STORE_META, UNLOCKED_ENDINGS_KEY);
    return Array.isArray(stored) ? stored : [];
  },

  async saveUnlockedEnding(endingId: StoryEndingId): Promise<StoryEndingId[]> {
    const current = await this.loadUnlockedEndings();
    if (current.includes(endingId)) return current;
    const next = [...current, endingId];
    await idbPut(STORE_META, UNLOCKED_ENDINGS_KEY, next);
    return next;
  },
};

