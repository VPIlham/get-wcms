/**
 * Preset untuk mini app di dalam super app (native plugin).
 *
 * Mengisi default yang sama untuk semua mini app:
 *   - bahasa "id_ID" | "en_US", deteksi via plugin `getAppLanguage`
 *   - batch via plugin `getBatchWcmsTranslation` dengan lang "id" | "en"
 * Mini app cukup memberi adapter, prefix key, dan fallback lokalnya.
 */

import { createWcms } from "../core/createWcms.js";
import type { Lang, PlatformAdapter, WcmsConfig, WcmsInstance } from "../core/types.js";
import { withTimeout } from "../core/utils.js";

export const SUPERAPP_LANGUAGES = ["id_ID", "en_US"] as const;
export type SuperAppLang = (typeof SUPERAPP_LANGUAGES)[number];

const LANGUAGE_API = "getAppLanguage";
const LANGUAGE_TIMEOUT_MS = 3000;

/** "id" / "in" / "id-ID" → id_ID, selain itu → en_US. */
export const parseSuperAppLang = (raw: unknown): SuperAppLang | null => {
  const value = typeof raw === "object" && raw !== null ? (raw as { data?: unknown }).data : raw;
  if (typeof value !== "string" || !value) {
    return null;
  }

  return /^(id|in)/i.test(value) ? "id_ID" : "en_US";
};

/** Deteksi bahasa super app lewat plugin `getAppLanguage`. */
export const superAppLangDetector =
  (adapter: PlatformAdapter) => async (): Promise<Lang | null> => {
    if (!adapter.invokePlugin) {
      return null;
    }

    return parseSuperAppLang(
      await withTimeout(adapter.invokePlugin(LANGUAGE_API), LANGUAGE_TIMEOUT_MS, LANGUAGE_API),
    );
  };

export interface SuperAppWcmsOptions
  extends Omit<WcmsConfig, "defaultLang" | "batch" | "languages"> {
  /** Prefix key WCMS mini app ini, mis. ["reward_", "miniapps_"]. */
  prefixes: readonly string[];
  /** Default "id_ID". */
  defaultLang?: SuperAppLang;
}

export const superAppConfig = ({
  prefixes,
  defaultLang = "id_ID",
  ...rest
}: SuperAppWcmsOptions): WcmsConfig => ({
  defaultLang,
  languages: SUPERAPP_LANGUAGES,
  detectLang: superAppLangDetector(rest.adapter),
  batch: {
    prefixes,
    apiName: "getBatchWcmsTranslation",
    toPluginLang: (lang) => (lang === "en_US" ? "en" : "id"),
  },
  ...rest,
});

/** Satu baris untuk mini app di super app. */
export const createSuperAppWcms = (options: SuperAppWcmsOptions): WcmsInstance =>
  createWcms(superAppConfig(options));
