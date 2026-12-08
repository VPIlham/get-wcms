/**
 * miniapp-wcms-kit — t() & a() untuk mini program (Taro & wx native).
 *
 * Entry ini bebas dependensi platform. Untuk UI pakai:
 *   - "miniapp-wcms-kit/taro"  → adapter Taro + <WcmsText>/<WcmsImage> + hooks
 *   - "miniapp-wcms-kit/react" → hooks + factory komponen (React generik)
 *   - "miniapp-wcms-kit/wx"    → adapter wx native + bindWcms()/behavior
 */

export { createWcms } from "./core/createWcms";
export { setDefaultWcms, getDefaultWcms } from "./core/registry";
export {
  interpolate,
  normalizeBatchResponse,
  consoleLogger,
  silentLogger,
} from "./core/utils";
export {
  DEFAULT_DEBUG_PAGE,
  isWcmsDebugEnabled,
  setWcmsDebug,
  subscribeWcmsDebug,
} from "./debug/store";
export { memoryAdapter } from "./adapters/memory";
export type { MemoryAdapterOptions } from "./adapters/memory";
export { promisifyNativePlugin, showPluginAlert } from "./adapters/nativePlugin";
export type { PluginAlert, PluginAlertInfo } from "./adapters/nativePlugin";
export type { NativePluginInvoker, NativePluginOptions } from "./adapters/nativePlugin";
export {
  createTelkomselWcms,
  telkomselConfig,
  telkomselLangDetector,
  parseTelkomselLang,
  TELKOMSEL_LANGUAGES,
} from "./presets/telkomsel";
export type { TelkomselLang, TelkomselWcmsOptions } from "./presets/telkomsel";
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
} from "./core/types";
