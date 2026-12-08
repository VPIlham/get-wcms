import type { StorageAdapter } from "../core/types.js";

export interface SyncStorageApi {
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, value: unknown): void;
}

/** Storage dari API sinkron Taro / wx (keduanya punya bentuk yang sama). */
export const syncStorage = (getApi: () => SyncStorageApi): StorageAdapter => ({
  get: <T>(key: string): T | null => {
    try {
      const value = getApi().getStorageSync(key);

      return value === "" || value === null || value === undefined ? null : (value as T);
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    try {
      getApi().setStorageSync(key, value);

      return true;
    } catch {
      return false;
    }
  },
});
