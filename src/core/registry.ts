import { globalState } from "./globalState.js";
import type { WcmsInstance } from "./types.js";

/**
 * Instance default, dipakai komponen yang tidak menerima instance lewat
 * props/context (mis. komponen native wx `wcms-text`). Satu per mini app.
 *
 * Disimpan di objek global karena Taro membundel sub-package (mis. halaman
 * `wcms-debug`) terpisah dari main package, sehingga `let` modul biasa tidak
 * dibagi dan instance default akan terlihat kosong di salinan lain.
 */

interface RegistryState {
  instance: WcmsInstance | null;
}

const state = globalState<RegistryState>("registry", () => ({ instance: null }));

export const setDefaultWcms = (instance: WcmsInstance | null): void => {
  state.instance = instance;
};

export const getDefaultWcms = (): WcmsInstance | null => state.instance;
