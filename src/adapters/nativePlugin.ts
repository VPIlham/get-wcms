import { globalState } from "../core/globalState.js";
import type { InvokePlugin } from "../core/types.js";

/** Bentuk `wx.invokeNativePlugin` (super app Telkomsel / mPaaS). */
export interface NativePluginOptions {
  api_name: string;
  data?: Record<string, unknown>;
  success?: (res: unknown) => void;
  fail?: (err: unknown) => void;
}

export type NativePluginInvoker = (options: NativePluginOptions) => void;

/** Info plugin yang belum terdaftar / gagal. */
export interface PluginAlertInfo {
  apiName: string;
  /** missing: invokeNativePlugin tidak ada. failed: native menolak (mis. api belum terdaftar). */
  reason: "missing" | "failed";
  error?: unknown;
}

/** Popup per api gagal (dipanggil sekali per api saat tombol "W" dibuka). */
export type PluginAlert = (info: PluginAlertInfo) => void;

/** Popup gabungan: menerima semua api gagal sekaligus. */
export type PluginReporter = (infos: PluginAlertInfo[]) => void;

/* ── Pencatatan kegagalan ────────────────────────────────────────────────── */
// Kegagalan dicatat diam-diam. Popup TIDAK muncul otomatis; baru ditampilkan
// saat reportPluginFailures() dipanggil (tombol "W" / halaman debug dibuka).

interface NativePluginState {
  failures: Map<string, PluginAlertInfo>;
  reporter: PluginReporter | undefined;
}

// Disimpan di objek global agar semua salinan modul (main package, sub-package
// debug, prebundle) berbagi catatan kegagalan & reporter yang sama.
const state = globalState<NativePluginState>("nativePlugin", () => ({
  failures: new Map<string, PluginAlertInfo>(),
  reporter: undefined,
}));

const recordFailure = (info: PluginAlertInfo): void => {
  if (!state.failures.has(info.apiName)) {
    state.failures.set(info.apiName, info);
  }
};

/** Daftar api yang tercatat gagal / belum terdaftar sejak app dibuka. */
export const getPluginFailures = (): PluginAlertInfo[] => [...state.failures.values()];

/** Pasang popup yang dipakai reportPluginFailures(). `undefined` = tanpa popup. */
export const setPluginReporter = (fn: PluginReporter | undefined): void => {
  state.reporter = fn;
};

/**
 * Tampilkan popup untuk semua api yang gagal. Dipanggil dari tombol "W"
 * (lewat halaman debug). Tanpa kegagalan, tidak ada popup.
 */
export const reportPluginFailures = (): void => {
  const infos = getPluginFailures();
  if (!state.reporter || infos.length === 0) {
    return;
  }
  try {
    state.reporter(infos);
  } catch {
    // popup tidak boleh mematahkan alur
  }
};

/** Reset catatan (untuk test). */
export const clearPluginFailures = (): void => {
  state.failures.clear();
  state.reporter = undefined;
};

export interface PromisifyOptions {
  /** @deprecated Popup tidak lagi otomatis; gunakan reportPluginFailures(). Diabaikan. */
  alert?: PluginAlert;
}

/**
 * Ubah pemanggil gaya callback menjadi Promise.
 * `getInvoker` dipanggil saat request, jadi aman dipakai sebelum `wx` siap.
 */
export const promisifyNativePlugin = (
  getInvoker: () => NativePluginInvoker | undefined,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _options: PromisifyOptions = {},
): InvokePlugin => {
  return (apiName, data) =>
    new Promise((resolve, reject) => {
      const invoker = getInvoker();
      if (!invoker) {
        recordFailure({ apiName, reason: "missing" });
        reject(new Error("invokeNativePlugin tidak tersedia"));

        return;
      }
      const fail = (error: unknown): void => {
        recordFailure({ apiName, reason: "failed", error });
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

const formatFailure = ({ apiName, reason, error }: PluginAlertInfo): string =>
  reason === "missing"
    ? `• ${apiName}: invokeNativePlugin belum tersedia`
    : `• ${apiName}: belum terdaftar / gagal${error ? ` (${errorText(error)})` : ""}`;

/** Popup satu modal yang memuat semua api gagal (default). */
export const showPluginFailures =
  (showModal: ShowModal): PluginReporter =>
  (infos) => {
    showModal({
      title: "Native plugin belum terdaftar",
      content: infos.map(formatFailure).join("\n"),
      showCancel: false,
      confirmText: "OK",
    });
  };

/** Popup default untuk satu api (showModal). */
export const showPluginAlert =
  (showModal: ShowModal): PluginAlert =>
  (info) => {
    showPluginFailures(showModal)([info]);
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
