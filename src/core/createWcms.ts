/**
 * createWcms — satu instance untuk t() (terjemahan) dan a() (asset).
 *
 * Sumber data (prioritas tertinggi → terendah):
 *   1. Batch WCMS  — native plugin, di-cache per bahasa di Storage
 *   2. CMS API     — fetchTranslations / fetchAssets (opsional)
 *   3. Fallback    — file lokal yang dibundel app
 *
 * t() dan a() selalu sinkron dan O(1): tidak ada jaringan di dalamnya.
 * Perubahan data diumumkan lewat subscribe() + getRevision(), dipakai hook
 * React / behavior wx untuk render ulang dan skeleton.
 */

import type {
  Dict,
  KeyInspection,
  KeySource,
  KeyType,
  Lang,
  Params,
  WcmsConfig,
  WcmsInstance,
  WcmsState,
} from "./types.js";
import {
  interpolate,
  isSameDict,
  normalizeBatchResponse,
  silentLogger,
  withTimeout,
} from "./utils.js";

const TAG = "WCMS";
const CACHE_SCHEMA = 1;
const DEFAULT_API_NAME = "getBatchWcmsTranslation";
const DEFAULT_BATCH_TIMEOUT_MS = 5000;
const DEFAULT_SKELETON_TIMEOUT_MS = 4000;

interface CachedBatch {
  v: number;
  savedAt: number;
  text: Dict;
  assets: Dict;
}

const EMPTY: Dict = Object.freeze({}) as Dict;

export const createWcms = (config: WcmsConfig): WcmsInstance => {
  const { adapter, defaultLang } = config;
  const log = adapter.logger ?? silentLogger;
  const fallback = config.fallback ?? {};
  const fallbackAssets = config.fallbackAssets ?? EMPTY;
  const batchConfig = config.batch || null;
  const storageKey = config.storageKey ?? "wcms";
  const skeletonTimeoutMs = config.skeletonTimeoutMs ?? DEFAULT_SKELETON_TIMEOUT_MS;

  /* ── State ─────────────────────────────────────────────────────────────── */
  let lang: Lang = defaultLang;
  let initialized = false;
  let initPromise: Promise<void> | null = null;
  const cmsText: Record<Lang, Dict> = {};
  let cmsAssets: Dict = EMPTY;
  let batchText: { lang: Lang; map: Dict } | null = null;
  let batchAssets: Dict = EMPTY;
  let failedLang: Lang | null = null;
  let revision = 0;
  const listeners = new Set<() => void>();
  const syncs = new Map<Lang, Promise<boolean>>();
  const reportedMissing = new Set<string>();
  let skeletonTimer: ReturnType<typeof setTimeout> | null = null;

  /* ── Notify & state ────────────────────────────────────────────────────── */
  const notify = (): void => {
    revision += 1;
    listeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        log.error(TAG, "listener error", err);
      }
    });
  };

  const getState = (): WcmsState => {
    if (batchConfig ? batchText?.lang === lang : initialized) {
      return "ready";
    }

    return failedLang === lang ? "failed" : "pending";
  };

  const clearSkeletonTimer = (): void => {
    if (skeletonTimer) {
      clearTimeout(skeletonTimer);
      skeletonTimer = null;
    }
  };

  const markFailed = (forLang: Lang): void => {
    if (forLang !== lang || getState() !== "pending") {
      return;
    }
    failedLang = forLang;
    clearSkeletonTimer();
    notify();
  };

  /** Pastikan skeleton tidak tampil lebih lama dari skeletonTimeoutMs. */
  const armSkeletonTimer = (): void => {
    clearSkeletonTimer();
    if (skeletonTimeoutMs <= 0 || getState() !== "pending") {
      return;
    }
    const forLang = lang;
    skeletonTimer = setTimeout(() => {
      skeletonTimer = null;
      log.warn(TAG, `Skeleton timeout (${forLang}), pakai teks fallback`);
      markFailed(forLang);
    }, skeletonTimeoutMs);
  };

  /* ── Storage cache (per bahasa) ────────────────────────────────────────── */
  const cacheKey = (l: Lang): string => `${storageKey}:${l}`;

  const readCache = (l: Lang): CachedBatch | null => {
    const cached = adapter.storage.get<CachedBatch>(cacheKey(l));

    return cached && cached.v === CACHE_SCHEMA ? cached : null;
  };

  const applyBatch = (l: Lang, text: Dict, assets: Dict): void => {
    batchText = { lang: l, map: text };
    batchAssets = assets;
    clearSkeletonTimer();
    notify();
  };

  const restoreCache = (l: Lang): boolean => {
    if (!batchConfig) {
      return false;
    }
    const cached = readCache(l);
    if (!cached) {
      return false;
    }
    applyBatch(l, cached.text ?? EMPTY, cached.assets ?? EMPTY);

    return true;
  };

  /* ── Batch WCMS ────────────────────────────────────────────────────────── */
  const fetchBatch = async (type: "text" | "asset", l: Lang): Promise<Dict> => {
    if (!batchConfig || !adapter.invokePlugin) {
      return EMPTY;
    }
    const apiName = batchConfig.apiName ?? DEFAULT_API_NAME;
    try {
      const raw = await withTimeout(
        adapter.invokePlugin(apiName, {
          key_prefix: [...batchConfig.prefixes],
          type,
          lang: batchConfig.toPluginLang ? batchConfig.toPluginLang(l) : l,
        }),
        batchConfig.timeoutMs ?? DEFAULT_BATCH_TIMEOUT_MS,
        apiName,
      );

      return normalizeBatchResponse(raw);
    } catch (err) {
      log.warn(TAG, `${apiName} gagal (type=${type})`, err);

      return EMPTY;
    }
  };

  const runSync = async (l: Lang): Promise<boolean> => {
    const [text, assets] = await Promise.all([fetchBatch("text", l), fetchBatch("asset", l)]);
    const hasText = Object.keys(text).length > 0;
    const hasAssets = Object.keys(assets).length > 0;
    const cached = readCache(l);

    if (!hasText && !hasAssets) {
      log.info(TAG, `Batch kosong (${l}), pakai cache / fallback`);
      if (!cached) {
        markFailed(l);
      }

      return false;
    }

    // Bagian yang kosong dari plugin → pakai cache bahasa yang sama
    const nextText = hasText ? text : (cached?.text ?? EMPTY);
    const nextAssets = hasAssets ? assets : (cached?.assets ?? EMPTY);

    // Bahasa bisa berganti selama request: hasil disimpan ke cache bahasanya,
    // tapi hanya diterapkan ke memory bila bahasanya masih aktif.
    if (l === lang) {
      applyBatch(l, nextText, nextAssets);
    }

    if (cached && isSameDict(cached.text, nextText) && isSameDict(cached.assets, nextAssets)) {
      return false;
    }

    const saved: CachedBatch = { v: CACHE_SCHEMA, savedAt: Date.now(), text: nextText, assets: nextAssets };
    if (!adapter.storage.set(cacheKey(l), saved)) {
      log.warn(TAG, `Cache batch (${l}) gagal disimpan; berlaku sampai app ditutup`);
    }

    return true;
  };

  const sync = (l: Lang = lang): Promise<boolean> => {
    if (!batchConfig) {
      return Promise.resolve(false);
    }
    const inFlight = syncs.get(l);
    if (inFlight) {
      return inFlight;
    }
    // Tanpa .finally() agar aman di base library mini program lama (ES2017).
    const promise = runSync(l)
      .catch((err: unknown) => {
        log.warn(TAG, "sync gagal", err);
        markFailed(l);

        return false;
      })
      .then((changed) => {
        syncs.delete(l);

        return changed;
      });
    syncs.set(l, promise);

    return promise;
  };

  /* ── CMS API ───────────────────────────────────────────────────────────── */
  const loadCmsText = async (l: Lang): Promise<void> => {
    if (!config.fetchTranslations || cmsText[l]) {
      return;
    }
    try {
      cmsText[l] = (await config.fetchTranslations(l)) ?? EMPTY;
      if (l === lang) {
        notify();
      }
    } catch (err) {
      log.warn(TAG, `CMS translations gagal (${l}), pakai fallback`, err);
    }
  };

  const loadCmsAssets = async (): Promise<void> => {
    if (!config.fetchAssets) {
      return;
    }
    try {
      cmsAssets = (await config.fetchAssets()) ?? EMPTY;
      notify();
    } catch (err) {
      log.warn(TAG, "CMS assets gagal, pakai fallback", err);
    }
  };

  /* ── Bahasa ────────────────────────────────────────────────────────────── */
  const resolveLang = (candidate: Lang | null | undefined): Lang => {
    if (!candidate) {
      return defaultLang;
    }
    if (config.languages && !config.languages.includes(candidate)) {
      return defaultLang;
    }

    return candidate;
  };

  const detect = async (): Promise<Lang | null> => {
    if (!config.detectLang) {
      return null;
    }
    try {
      return (await config.detectLang()) ?? null;
    } catch (err) {
      log.warn(TAG, "Deteksi bahasa gagal", err);

      return null;
    }
  };

  /** Terapkan bahasa: cache dulu (sinkron), lalu batch di background. */
  const applyLang = (l: Lang): void => {
    lang = l;
    reportedMissing.clear();
    if (!restoreCache(l)) {
      notify();
    }
    armSkeletonTimer();
    void sync(l);
  };

  /* ── Public API ────────────────────────────────────────────────────────── */
  const init = (): Promise<void> => {
    if (initPromise) {
      return initPromise;
    }
    initPromise = (async () => {
      applyLang(resolveLang(await detect()));
      await Promise.all([loadCmsText(lang), loadCmsAssets()]);
      initialized = true;
      notify();
    })();

    return initPromise;
  };

  const setLang = async (next: Lang): Promise<boolean> => {
    const target = resolveLang(next);
    if (target === lang) {
      return false;
    }
    applyLang(target);
    await loadCmsText(target);

    return true;
  };

  const refreshLang = async (): Promise<boolean> => {
    if (initPromise) {
      await initPromise;
    }
    const detected = await detect();

    return detected ? setLang(detected) : false;
  };

  const t = (key: string, params?: Params): string => {
    const value =
      (batchText?.lang === lang ? batchText.map[key] : undefined) ||
      cmsText[lang]?.[key] ||
      fallback[lang]?.[key];

    if (!value) {
      if (config.onMissingKey && !reportedMissing.has(key)) {
        reportedMissing.add(key);
        config.onMissingKey(key, lang);
      }

      return key;
    }

    return interpolate(value, params);
  };

  const a = (key: string): string =>
    batchAssets[key] || cmsAssets[key] || fallbackAssets[key] || "";

  const inspect = (key: string, type: KeyType): KeyInspection => {
    const layers: Array<[KeySource, Dict | undefined]> =
      type === "text"
        ? [
            ["batch", batchText?.lang === lang ? batchText.map : undefined],
            ["cms", cmsText[lang]],
            ["fallback", fallback[lang]],
          ]
        : [
            ["batch", batchAssets],
            ["cms", cmsAssets],
            ["fallback", fallbackAssets],
          ];

    const sources: Partial<Record<KeySource, string>> = {};
    let source: KeySource | null = null;
    for (const [name, dict] of layers) {
      const value = dict?.[key];
      if (value) {
        sources[name] = value;
        source = source ?? name;
      }
    }

    return {
      key,
      type,
      lang,
      state: getState(),
      found: source !== null,
      source,
      value: source ? (sources[source] as string) : "",
      sources,
    };
  };

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  };

  const destroy = (): void => {
    clearSkeletonTimer();
    listeners.clear();
  };

  return {
    init,
    inspect,
    t,
    a,
    getLang: () => lang,
    setLang,
    refreshLang,
    sync,
    getState,
    getRevision: () => revision,
    subscribe,
    destroy,
  };
};
