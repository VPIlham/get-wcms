/**
 * Entry Taro: adapter + komponen siap pakai + hooks.
 *
 *   import { taroAdapter, WcmsText, WcmsImage, useWcms } from "miniapp-wcms-kit/taro";
 */

import Taro from "@tarojs/taro";
import { Image, Text, View } from "@tarojs/components";

import { globalWxInvoker, promisifyNativePlugin, showPluginAlert } from "../adapters/nativePlugin.js";
import type { NativePluginInvoker, PluginAlert, ShowModal } from "../adapters/nativePlugin.js";
import { syncStorage } from "../adapters/storage.js";
import type { SyncStorageApi } from "../adapters/storage.js";
import type { InvokePlugin, Logger, PlatformAdapter } from "../core/types.js";
import { createWcmsImage, createWcmsText } from "../react/index.js";

export interface TaroAdapterOptions {
  logger?: Logger;
  /** Ganti cara memanggil native plugin. Default: `wx.invokeNativePlugin` global. */
  invokePlugin?: InvokePlugin;
  /** Alternatif: beri fungsi gaya callback (mis. dari bridge app). */
  getInvoker?: () => NativePluginInvoker | undefined;
  /**
   * Popup saat invokeNativePlugin belum terdaftar / api gagal (sekali per api_name).
   * Default true (Taro.showModal). false untuk mematikan, atau beri fungsi sendiri.
   */
  pluginAlert?: boolean | PluginAlert;
}

type TaroLike = { invokeNativePlugin?: NativePluginInvoker; showModal?: ShowModal };

/** Taro.invokeNativePlugin bila ada, selain itu wx.invokeNativePlugin global. */
const taroInvoker = (): NativePluginInvoker | undefined => {
  const t = Taro as unknown as TaroLike;

  return t.invokeNativePlugin ? t.invokeNativePlugin.bind(t) : globalWxInvoker();
};

const taroAlert = (option: TaroAdapterOptions["pluginAlert"]): PluginAlert | undefined => {
  if (option === false) {
    return undefined;
  }
  if (typeof option === "function") {
    return option;
  }
  const t = Taro as unknown as TaroLike;

  return showPluginAlert((o) => t.showModal?.(o));
};

export const taroAdapter = (options: TaroAdapterOptions = {}): PlatformAdapter => ({
  storage: syncStorage(() => Taro as unknown as SyncStorageApi),
  invokePlugin:
    options.invokePlugin ??
    promisifyNativePlugin(options.getInvoker ?? taroInvoker, { alert: taroAlert(options.pluginAlert) }),
  logger: options.logger,
});

/** <WcmsText i18nKey="reward_title" /> dengan skeleton default. */
export const WcmsText = createWcmsText(Text);

/** <WcmsImage assetKey="reward_banner" className="banner" /> dengan skeleton default. */
export const WcmsImage = createWcmsImage(Image, View);

export * from "../react/index.js";
