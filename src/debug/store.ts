/**
 * Saklar debug global (bebas platform). Dipakai tombol "W" di Taro maupun
 * komponen native wx. Default: mati.
 *
 *   setWcmsDebug(process.env.NODE_ENV !== "production");
 */

import { globalState } from "../core/globalState.js";

interface DebugStoreState {
  enabled: boolean;
  listeners: Set<() => void>;
}

// Disimpan di objek global agar semua salinan modul berbagi saklar yang sama:
// setWcmsDebug(true) di entry app harus terlihat oleh tombol "W" & halaman debug.
const state = globalState<DebugStoreState>("debugStore", () => ({
  enabled: false,
  listeners: new Set<() => void>(),
}));

export const setWcmsDebug = (on: boolean): void => {
  if (state.enabled === on) {
    return;
  }
  state.enabled = on;
  state.listeners.forEach((listener) => listener());
};

export const isWcmsDebugEnabled = (): boolean => state.enabled;

export const subscribeWcmsDebug = (listener: () => void): (() => void) => {
  state.listeners.add(listener);

  return () => {
    state.listeners.delete(listener);
  };
};

/** Path halaman debug default. Didaftarkan otomatis oleh miniapp-wcms-kit/taro-plugin. */
export const DEFAULT_DEBUG_PAGE = "/wcms-debug/index";
