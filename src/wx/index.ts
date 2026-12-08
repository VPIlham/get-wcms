/**
 * Entry wx native (WeChat / Tencent mini program tanpa Taro).
 *
 *   const { wxAdapter, bindWcms, wcmsBehavior } = require("miniapp-wcms-kit/wx");
 *
 * WXML tidak bisa memanggil fungsi, jadi teks & URL dihitung di JS lalu
 * dikirim lewat setData ke `data.wcms`:
 *   {{wcms.t.title}}  {{wcms.a.banner}}  {{wcms.pending}}
 */

import {
  globalShowModal,
  globalWxInvoker,
  promisifyNativePlugin,
  setPluginReporter,
  showPluginFailures,
} from "../adapters/nativePlugin.js";
import type { NativePluginInvoker, PluginAlert, PluginReporter } from "../adapters/nativePlugin.js";
import { syncStorage } from "../adapters/storage.js";
import type { SyncStorageApi } from "../adapters/storage.js";
import { getDefaultWcms } from "../core/registry.js";
import type { Dict, InvokePlugin, Lang, Logger, PlatformAdapter, WcmsInstance, WcmsState } from "../core/types.js";

const getWx = (): SyncStorageApi => {
  const wxGlobal = (globalThis as { wx?: SyncStorageApi }).wx;
  if (!wxGlobal) {
    throw new Error("wx tidak tersedia");
  }

  return wxGlobal;
};

export interface WxAdapterOptions {
  logger?: Logger;
  invokePlugin?: InvokePlugin;
  getInvoker?: () => NativePluginInvoker | undefined;
  /** Popup saat tombol "W" dibuka (bukan otomatis). Default true (wx.showModal). */
  pluginAlert?: boolean | PluginAlert;
}

const wxReporter = (option: WxAdapterOptions["pluginAlert"]): PluginReporter | undefined => {
  if (option === false) {
    return undefined;
  }
  if (typeof option === "function") {
    return (infos) => infos.forEach((info) => option(info));
  }

  return showPluginFailures((o) => globalShowModal()?.(o));
};

export const wxAdapter = (options: WxAdapterOptions = {}): PlatformAdapter => {
  setPluginReporter(wxReporter(options.pluginAlert));

  return {
    storage: syncStorage(getWx),
    invokePlugin: options.invokePlugin ?? promisifyNativePlugin(options.getInvoker ?? globalWxInvoker),
    logger: options.logger,
  };
};

/* ── Binding ke Page / Component ─────────────────────────────────────────── */

/** Daftar key, atau map alias → key (alias dipakai di WXML). */
export type KeyList = readonly string[] | Readonly<Record<string, string>>;

export interface BindWcmsOptions {
  texts?: KeyList;
  assets?: KeyList;
  /** Nama field di data. Default "wcms". */
  dataKey?: string;
  instance?: WcmsInstance;
}

export interface WcmsData {
  lang: Lang;
  state: WcmsState;
  pending: boolean;
  t: Dict;
  a: Dict;
}

interface SetDataContext {
  setData(data: Record<string, unknown>): void;
}

const toEntries = (keys: KeyList | undefined): Array<[string, string]> => {
  if (!keys) {
    return [];
  }

  return Array.isArray(keys)
    ? (keys as readonly string[]).map((k) => [k, k])
    : Object.entries(keys as Record<string, string>);
};

/**
 * Isi `data.wcms` dan perbarui otomatis saat data berubah.
 * setData hanya dipanggil bila hasilnya benar-benar berbeda.
 *
 * @returns fungsi untuk melepas binding (panggil di onUnload / detached)
 */
export const bindWcms = (ctx: SetDataContext, options: BindWcmsOptions = {}): (() => void) => {
  const wcms = options.instance ?? getDefaultWcms();
  if (!wcms) {
    throw new Error("[miniapp-wcms-kit] Instance tidak ditemukan. Panggil setDefaultWcms() di app.js.");
  }
  const dataKey = options.dataKey ?? "wcms";
  const texts = toEntries(options.texts);
  const assets = toEntries(options.assets);
  let last = "";

  const update = (): void => {
    const state = wcms.getState();
    const next: WcmsData = { lang: wcms.getLang(), state, pending: state === "pending", t: {}, a: {} };
    for (const [alias, key] of texts) {
      next.t[alias] = wcms.t(key);
    }
    for (const [alias, key] of assets) {
      next.a[alias] = wcms.a(key);
    }
    const serialized = JSON.stringify(next);
    if (serialized !== last) {
      last = serialized;
      ctx.setData({ [dataKey]: next });
    }
  };

  update();

  return wcms.subscribe(update);
};

interface BehaviorThis extends SetDataContext {
  __wcmsUnbind?: () => void;
}

/**
 * Definisi behavior untuk Component():
 *   Component({ behaviors: [Behavior(wcmsBehavior({ texts: ["title"] }))] })
 */
export const wcmsBehavior = (options: BindWcmsOptions = {}) => ({
  lifetimes: {
    attached(this: BehaviorThis) {
      this.__wcmsUnbind = bindWcms(this, options);
    },
    detached(this: BehaviorThis) {
      this.__wcmsUnbind?.();
      this.__wcmsUnbind = undefined;
    },
  },
});

export { getDefaultWcms, setDefaultWcms } from "../core/registry.js";
export {
  DEFAULT_DEBUG_PAGE,
  isWcmsDebugEnabled,
  setWcmsDebug,
  subscribeWcmsDebug,
} from "../debug/store.js";
