import type { WcmsInstance } from "./types.js";

/**
 * Instance default, dipakai komponen yang tidak menerima instance lewat
 * props/context (mis. komponen native wx `wcms-text`). Satu per mini app.
 */
let defaultInstance: WcmsInstance | null = null;

export const setDefaultWcms = (instance: WcmsInstance | null): void => {
  defaultInstance = instance;
};

export const getDefaultWcms = (): WcmsInstance | null => defaultInstance;
