import type { Dict, Logger, Params } from "./types.js";

/**
 * Ganti "%name%" dengan params.name. Memakai split/join (tanpa RegExp baru
 * per panggilan) dan melewati key yang tidak ada di teks.
 */
export const interpolate = (text: string, params?: Params): string => {
  if (!params) {
    return text;
  }
  let out = text;
  for (const name of Object.keys(params)) {
    const token = `%${name}%`;
    if (out.includes(token)) {
      out = out.split(token).join(String(params[name]));
    }
  }

  return out;
};

/** Bandingkan dua map tanpa peduli urutan key. */
export const isSameDict = (x: Dict, y: Dict): boolean => {
  const keys = Object.keys(x);
  if (keys.length !== Object.keys(y).length) {
    return false;
  }

  return keys.every((k) => x[k] === y[k]);
};

/** Tolak promise yang lebih lama dari ms. */
export const withTimeout = <T>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timeout ${ms}ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });

/**
 * Ubah response plugin jadi map { key: value }.
 *
 * Menerima: map langsung, { data }, { result }, string JSON, atau
 * array [{ key, value | text | url }]. Nilai non-string dibuang.
 */
export const normalizeBatchResponse = (raw: unknown): Dict => {
  let value: unknown = raw;

  if (value && typeof value === "object" && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    if ("data" in obj) {
      value = obj.data;
    } else if ("result" in obj) {
      value = obj.result;
    }
  }

  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return {};
    }
  }

  const out: Dict = {};

  if (Array.isArray(value)) {
    for (const item of value) {
      if (!item || typeof item !== "object") {
        continue;
      }
      const { key, value: v, text, url } = item as Record<string, unknown>;
      const picked = v ?? text ?? url;
      if (typeof key === "string" && typeof picked === "string") {
        out[key] = picked;
      }
    }

    return out;
  }

  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (typeof v === "string") {
        out[k] = v;
      }
    }
  }

  return out;
};

const noop = (): void => undefined;

/** Logger diam (default). */
export const silentLogger: Logger = { debug: noop, info: noop, warn: noop, error: noop };

/** Logger ke console, berguna saat development. */
export const consoleLogger: Logger = {
  debug: (tag, msg, ...args) => console.debug(`[${tag}] ${msg}`, ...args),
  info: (tag, msg, ...args) => console.info(`[${tag}] ${msg}`, ...args),
  warn: (tag, msg, ...args) => console.warn(`[${tag}] ${msg}`, ...args),
  error: (tag, msg, ...args) => console.error(`[${tag}] ${msg}`, ...args),
};
