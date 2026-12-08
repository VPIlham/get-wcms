/**
 * Saklar debug global (bebas platform). Dipakai tombol "W" di Taro maupun
 * komponen native wx. Default: mati.
 *
 *   setWcmsDebug(process.env.NODE_ENV !== "production");
 */

let enabled = false;
const listeners = new Set<() => void>();

export const setWcmsDebug = (on: boolean): void => {
  if (enabled === on) {
    return;
  }
  enabled = on;
  listeners.forEach((listener) => listener());
};

export const isWcmsDebugEnabled = (): boolean => enabled;

export const subscribeWcmsDebug = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

/** Path halaman debug default. Didaftarkan otomatis oleh miniapp-wcms-kit/taro-plugin. */
export const DEFAULT_DEBUG_PAGE = "/wcms-debug/index";
