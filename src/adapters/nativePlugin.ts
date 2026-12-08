import type { InvokePlugin } from "../core/types.js";

/** Bentuk `wx.invokeNativePlugin` (super app Telkomsel / mPaaS). */
export interface NativePluginOptions {
  api_name: string;
  data?: Record<string, unknown>;
  success?: (res: unknown) => void;
  fail?: (err: unknown) => void;
}

export type NativePluginInvoker = (options: NativePluginOptions) => void;

/** Info untuk popup saat native plugin belum terdaftar / gagal. */
export interface PluginAlertInfo {
  apiName: string;
  /** missing: invokeNativePlugin tidak ada. failed: native menolak (mis. api belum terdaftar). */
  reason: "missing" | "failed";
  error?: unknown;
}

export type PluginAlert = (info: PluginAlertInfo) => void;

export interface PromisifyOptions {
  /** Dipanggil sekali per api_name saat plugin tidak tersedia / gagal. */
  alert?: PluginAlert;
}

/**
 * Ubah pemanggil gaya callback menjadi Promise.
 * `getInvoker` dipanggil saat request, jadi aman dipakai sebelum `wx` siap.
 */
export const promisifyNativePlugin = (
  getInvoker: () => NativePluginInvoker | undefined,
  options: PromisifyOptions = {},
): InvokePlugin => {
  const alerted = new Set<string>();
  const notify = (info: PluginAlertInfo): void => {
    if (!options.alert || alerted.has(info.apiName)) {
      return;
    }
    alerted.add(info.apiName);
    try {
      options.alert(info);
    } catch {
      // popup tidak boleh mematahkan alur
    }
  };

  return (apiName, data) =>
    new Promise((resolve, reject) => {
      const invoker = getInvoker();
      if (!invoker) {
        notify({ apiName, reason: "missing" });
        reject(new Error("invokeNativePlugin tidak tersedia"));

        return;
      }
      const fail = (error: unknown): void => {
        notify({ apiName, reason: "failed", error });
        reject(error);
      };
      try {
        invoker({ api_name: apiName, data: data ? { ...data } : undefined, success: resolve, fail });
      } catch (err) {
        fail(err);
      }
    });
};

const errorText = (error: unknown): string => {
  if (!error) {
    return "";
  }
  if (typeof error === "string") {
    return error;
  }
  const e = error as { errMsg?: string; message?: string; error?: unknown };

  return e.errMsg ?? e.message ?? (typeof e.error === "string" ? e.error : JSON.stringify(error));
};

export type ShowModal = (options: { title: string; content: string; showCancel?: boolean; confirmText?: string }) => unknown;

/** Popup default lewat showModal (wx / Taro). */
export const showPluginAlert =
  (showModal: ShowModal): PluginAlert =>
  ({ apiName, reason, error }) => {
    const content =
      reason === "missing"
        ? `wx.invokeNativePlugin / Taro.invokeNativePlugin belum terdaftar.
api_name: ${apiName}`
        : `api_name: ${apiName}
Plugin belum terdaftar atau gagal dipanggil.${error ? `
${errorText(error)}` : ""}`;
    showModal({ title: "Native plugin belum terdaftar", content, showCancel: false, confirmText: "OK" });
  };

interface WxLike {
  invokeNativePlugin?: NativePluginInvoker;
  showModal?: ShowModal;
}

/** Ambil `wx.invokeNativePlugin` dari global (bila ada). */
export const globalWxInvoker = (): NativePluginInvoker | undefined => {
  const wxGlobal = (globalThis as { wx?: WxLike }).wx;

  return wxGlobal?.invokeNativePlugin ? wxGlobal.invokeNativePlugin.bind(wxGlobal) : undefined;
};

/** showModal dari wx global (bila ada). */
export const globalShowModal = (): ShowModal | undefined => {
  const wxGlobal = (globalThis as { wx?: WxLike }).wx;

  return wxGlobal?.showModal ? wxGlobal.showModal.bind(wxGlobal) : undefined;
};
