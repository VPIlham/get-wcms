import type { InvokePlugin, Logger, PlatformAdapter } from "../core/types.js";

export interface MemoryAdapterOptions {
  invokePlugin?: InvokePlugin;
  logger?: Logger;
  /** Isi awal storage. */
  initial?: Record<string, unknown>;
}

/**
 * Adapter in-memory untuk unit test, Storybook, atau H5.
 * `store` terbuka agar test bisa memeriksa isi cache.
 */
export const memoryAdapter = (
  options: MemoryAdapterOptions = {},
): PlatformAdapter & { store: Map<string, unknown> } => {
  const store = new Map<string, unknown>(Object.entries(options.initial ?? {}));

  return {
    store,
    storage: {
      get: <T>(key: string) => (store.has(key) ? (store.get(key) as T) : null),
      set: (key, value) => {
        store.set(key, value);

        return true;
      },
    },
    invokePlugin: options.invokePlugin,
    logger: options.logger,
  };
};
