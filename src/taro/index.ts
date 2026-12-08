/**
 * Entry Taro: adapter + komponen siap pakai + hooks.
 *
 *   import { taroAdapter, WcmsText, WcmsImage, useWcms } from "miniapp-wcms-kit/taro";
 */

import Taro from "@tarojs/taro";
import { Image, Text, View } from "@tarojs/components";

import {
  globalWxInvoker,
  promisifyNativePlugin,
  setPluginReporter,
  showPluginFailures,
} from "../adapters/nativePlugin.js";
import type { NativePluginInvoker, PluginAlert, PluginReporter, ShowModal } from "../adapters/nativePlugin.js";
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
   * Popup saat tombol "W" dibuka, berisi api yang belum terdaftar / gagal.
   * Tidak muncul otomatis. Default true (Taro.showModal). false untuk mematikan,
   * atau beri fungsi per api sendiri.
   */
  pluginAlert?: boolean | PluginAlert;
}

type TaroLike = { invokeNativePlugin?: NativePluginInvoker; showModal?: ShowModal };

/** Taro.invokeNativePlugin bila ada, selain itu wx.invokeNativePlugin global. */
const taroInvoker = (): NativePluginInvoker | undefined => {
  const t = Taro as unknown as TaroLike;

  return t.invokeNativePlugin ? t.invokeNativePlugin.bind(t) : globalWxInvoker();
};

const taroReporter = (option: TaroAdapterOptions["pluginAlert"]): PluginReporter | undefined => {
  if (option === false) {
    return undefined;
  }
  if (typeof option === "function") {
    return (infos) => infos.forEach((info) => option(info));
  }
  const t = Taro as unknown as TaroLike;

  return showPluginFailures((o) => t.showModal?.(o));
};

export const taroAdapter = (options: TaroAdapterOptions = {}): PlatformAdapter => {
  setPluginReporter(taroReporter(options.pluginAlert));

  return {
    storage: syncStorage(() => Taro as unknown as SyncStorageApi),
    invokePlugin: options.invokePlugin ?? promisifyNativePlugin(options.getInvoker ?? taroInvoker),
    logger: options.logger,
  };
};

/** <WcmsText i18nKey="reward_title" /> dengan skeleton default. */
export const WcmsText = createWcmsText(Text);

/** <WcmsImage assetKey="reward_banner" className="banner" /> dengan skeleton default. */
export const WcmsImage = createWcmsImage(Image, View);

export * from "../react/index.js";
