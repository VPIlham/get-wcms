/**
 * State yang HARUS dibagi antar salinan modul.
 *
 * Taro membundel tiap sub-package secara terpisah, dan "prebundle" bisa
 * menghasilkan beberapa salinan library yang sama di dalam satu app. Karena itu
 * `let` di level modul tidak bisa dipakai untuk state yang harus satu per mini
 * app (instance default, catatan kegagalan plugin, saklar debug) — tiap salinan
 * akan punya nilai sendiri. Simpan di objek global agar semua salinan berbagi
 * objek holder yang sama.
 */

const getGlobalObject = (): Record<string, unknown> => {
  if (typeof globalThis !== "undefined") {
    return globalThis as unknown as Record<string, unknown>;
  }
  if (typeof self !== "undefined") {
    return self as unknown as Record<string, unknown>;
  }
  if (typeof window !== "undefined") {
    return window as unknown as Record<string, unknown>;
  }
  // Seharusnya tidak tercapai di target library ini (Taro, wx, Node, browser).
  return {} as Record<string, unknown>;
};

const GLOBAL_KEY = "__miniappWcmsKit__";

/**
 * Ambil state global `slot` (dibuat sekali lewat `initial`). Semua salinan modul
 * memakai objek holder yang sama, jadi perubahan di satu salinan terlihat di
 * salinan lain.
 */
export const globalState = <T>(slot: string, initial: () => T): T => {
  const root = getGlobalObject();
  let store = root[GLOBAL_KEY] as Record<string, unknown> | undefined;
  if (!store) {
    store = {};
    root[GLOBAL_KEY] = store;
  }
  if (!(slot in store)) {
    store[slot] = initial();
  }

  return store[slot] as T;
};
