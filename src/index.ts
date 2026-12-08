/**
 * miniapp-wcms-kit — t() & a() untuk mini program (Taro & wx native).
 *
 * Entry ini bebas dependensi platform. Untuk UI pakai:
 *   - "miniapp-wcms-kit/taro"  → adapter Taro + <WcmsText>/<WcmsImage> + hooks
 *   - "miniapp-wcms-kit/react" → hooks + factory komponen (React generik)
 *   - "miniapp-wcms-kit/wx"    → adapter wx native + bindWcms()/behavior
 */

export { createWcms } from "./core/createWcms.js";
export { setDefaultWcms, getDefaultWcms } from "./core/registry.js";
export {
  interpolate,
  normalizeBatchResponse,
  consoleLogger,
  silentLogger,
} from "./core/utils.js";
export {
  DEFAULT_DEBUG_PAGE,
  isWcmsDebugEnabled,
  setWcmsDebug,
  subscribeWcmsDebug,
} from "./debug/store.js";
export { memoryAdapter } from "./adapters/memory.js";
export type { MemoryAdapterOptions } from "./adapters/memory.js";
export {
  getPluginFailures,
  promisifyNativePlugin,
  reportPluginFailures,
  showPluginAlert,
  showPluginFailures,
} from "./adapters/nativePlugin.js";
export type { PluginAlert, PluginAlertInfo, PluginReporter } from "./adapters/nativePlugin.js";
export type { NativePluginInvoker, NativePluginOptions } from "./adapters/nativePlugin.js";
export {
  createTelkomselWcms,
  telkomselConfig,
  telkomselLangDetector,
  parseTelkomselLang,
  TELKOMSEL_LANGUAGES,
} from "./presets/telkomsel.js";
export type { TelkomselLang, TelkomselWcmsOptions } from "./presets/telkomsel.js";
export type {
  BatchConfig,
  Dict,
  InvokePlugin,
  KeyInspection,
  KeySource,
  KeyType,
  Lang,
  Logger,
  Params,
  PlatformAdapter,
  StorageAdapter,
  WcmsConfig,
  WcmsInstance,
  WcmsState,
} from "./core/types.js";
