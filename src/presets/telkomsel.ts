/**
 * Preset untuk mini app di super app Telkomsel.
 *
 * Mengisi default yang sama untuk semua mini app:
 *   - bahasa "id_ID" | "en_US", deteksi via plugin `getAppLanguage`
 *   - batch via plugin `getBatchWcmsTranslation` dengan lang "id" | "en"
 * Mini app cukup memberi adapter, prefix key, dan fallback lokalnya.
 */

import { createWcms } from "../core/createWcms.js";
import type { Lang, PlatformAdapter, WcmsConfig, WcmsInstance } from "../core/types.js";
import { withTimeout } from "../core/utils.js";

export const TELKOMSEL_LANGUAGES = ["id_ID", "en_US"] as const;
export type TelkomselLang = (typeof TELKOMSEL_LANGUAGES)[number];

const LANGUAGE_API = "getAppLanguage";
const LANGUAGE_TIMEOUT_MS = 3000;

/** "id" / "in" / "id-ID" → id_ID, selain itu → en_US. */
export const parseTelkomselLang = (raw: unknown): TelkomselLang | null => {
  const value = typeof raw === "object" && raw !== null ? (raw as { data?: unknown }).data : raw;
  if (typeof value !== "string" || !value) {
    return null;
  }

  return /^(id|in)/i.test(value) ? "id_ID" : "en_US";
};

/** Deteksi bahasa super app lewat plugin `getAppLanguage`. */
export const telkomselLangDetector =
  (adapter: PlatformAdapter) => async (): Promise<Lang | null> => {
    if (!adapter.invokePlugin) {
      return null;
    }

    return parseTelkomselLang(
      await withTimeout(adapter.invokePlugin(LANGUAGE_API), LANGUAGE_TIMEOUT_MS, LANGUAGE_API),
    );
  };

export interface TelkomselWcmsOptions
  extends Omit<WcmsConfig, "defaultLang" | "batch" | "languages"> {
  /** Prefix key WCMS mini app ini, mis. ["reward_", "miniapps_"]. */
  prefixes: readonly string[];
  /** Default "id_ID". */
  defaultLang?: TelkomselLang;
}

export const telkomselConfig = ({
  prefixes,
  defaultLang = "id_ID",
  ...rest
}: TelkomselWcmsOptions): WcmsConfig => ({
  defaultLang,
  languages: TELKOMSEL_LANGUAGES,
  detectLang: telkomselLangDetector(rest.adapter),
  batch: {
    prefixes,
    apiName: "getBatchWcmsTranslation",
    toPluginLang: (lang) => (lang === "en_US" ? "en" : "id"),
  },
  ...rest,
});

/** Satu baris untuk mini app Telkomsel. */
export const createTelkomselWcms = (options: TelkomselWcmsOptions): WcmsInstance =>
  createWcms(telkomselConfig(options));
