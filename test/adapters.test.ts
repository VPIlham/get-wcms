import {
  clearPluginFailures,
  getPluginFailures,
  globalWxInvoker,
  promisifyNativePlugin,
  reportPluginFailures,
  setPluginReporter,
  showPluginAlert,
} from "../src/adapters/nativePlugin";
import type { NativePluginOptions } from "../src/adapters/nativePlugin";
import { syncStorage } from "../src/adapters/storage";
import { taroAdapter } from "../src/taro";
import { wxAdapter } from "../src/wx";

type GlobalWithWx = typeof globalThis & { wx?: unknown };

afterEach(() => {
  delete (globalThis as GlobalWithWx).wx;
  clearPluginFailures();
});

describe("promisifyNativePlugin", () => {
  it("meneruskan api_name & data dan resolve dari success", async () => {
    const invoker = jest.fn((opts: NativePluginOptions) => opts.success?.({ data: "ok" }));
    const invoke = promisifyNativePlugin(() => invoker);

    await expect(invoke("api", { a: 1 })).resolves.toEqual({ data: "ok" });
    expect(invoker).toHaveBeenCalledWith(expect.objectContaining({ api_name: "api", data: { a: 1 } }));
  });

  it("reject dari fail, exception, atau invoker tidak ada", async () => {
    await expect(promisifyNativePlugin(() => (o) => o.fail?.("err"))("api")).rejects.toBe("err");
    await expect(
      promisifyNativePlugin(() => () => {
        throw new Error("crash");
      })("api"),
    ).rejects.toThrow("crash");
    await expect(promisifyNativePlugin(() => undefined)("api")).rejects.toThrow("tidak tersedia");
  });

  it("globalWxInvoker membaca wx.invokeNativePlugin saat dipanggil", () => {
    expect(globalWxInvoker()).toBeUndefined();
    (globalThis as GlobalWithWx).wx = { invokeNativePlugin: jest.fn() };
    expect(typeof globalWxInvoker()).toBe("function");
  });
});

describe("syncStorage", () => {
  it("string kosong/null → null, exception → null/false", () => {
    const api = { getStorageSync: jest.fn(() => ""), setStorageSync: jest.fn() };
    const storage = syncStorage(() => api);
    expect(storage.get("k")).toBeNull();
    expect(storage.set("k", 1)).toBe(true);

    const broken = syncStorage(() => ({
      getStorageSync: () => {
        throw new Error("x");
      },
      setStorageSync: () => {
        throw new Error("penuh");
      },
    }));
    expect(broken.get("k")).toBeNull();
    expect(broken.set("k", 1)).toBe(false);
  });
});

describe("taroAdapter & wxAdapter", () => {
  it("taroAdapter memakai storage Taro", () => {
    const adapter = taroAdapter();
    expect(adapter.storage.set("k", { a: 1 })).toBe(true);
    expect(adapter.storage.get("k")).toEqual({ a: 1 });
    expect(adapter.storage.get("tidak_ada")).toBeNull();
  });

  it("wxAdapter memakai storage & plugin wx global", async () => {
    const data = new Map<string, unknown>();
    (globalThis as GlobalWithWx).wx = {
      getStorageSync: (k: string) => data.get(k) ?? "",
      setStorageSync: (k: string, v: unknown) => data.set(k, v),
      invokeNativePlugin: (o: NativePluginOptions) => o.success?.({ data: { a: "1" } }),
    };
    const adapter = wxAdapter();

    adapter.storage.set("k", "v");
    expect(adapter.storage.get("k")).toBe("v");
    await expect(adapter.invokePlugin?.("api")).resolves.toEqual({ data: { a: "1" } });
  });

  it("wxAdapter: storage aman saat wx tidak ada", () => {
    expect(wxAdapter().storage.get("k")).toBeNull();
  });

  it("invokePlugin bisa diganti", () => {
    const invokePlugin = jest.fn();
    expect(taroAdapter({ invokePlugin }).invokePlugin).toBe(invokePlugin);
    expect(wxAdapter({ invokePlugin }).invokePlugin).toBe(invokePlugin);
  });
});

describe("popup plugin belum terdaftar (dibuka lewat tombol W)", () => {
  it("kegagalan dicatat, tapi popup TIDAK muncul otomatis", async () => {
    const reporter = jest.fn();
    setPluginReporter(reporter);
    await expect(promisifyNativePlugin(() => undefined)("getAppLanguage")).rejects.toThrow("tidak tersedia");
    await expect(
      promisifyNativePlugin(() => (o) => o.fail?.({ errMsg: "api not found" }))("getBatchWcmsTranslation"),
    ).rejects.toBeDefined();

    expect(reporter).not.toHaveBeenCalled();
    expect(getPluginFailures().map((f) => [f.apiName, f.reason])).toEqual([
      ["getAppLanguage", "missing"],
      ["getBatchWcmsTranslation", "failed"],
    ]);
  });

  it("reportPluginFailures memanggil reporter dengan semua api gagal (sekali per api)", async () => {
    const reporter = jest.fn();
    setPluginReporter(reporter);
    await expect(promisifyNativePlugin(() => undefined)("getAppLanguage")).rejects.toThrow();
    await expect(promisifyNativePlugin(() => undefined)("getAppLanguage")).rejects.toThrow();
    await expect(promisifyNativePlugin(() => undefined)("getBatchWcmsTranslation")).rejects.toThrow();

    reportPluginFailures();
    expect(reporter).toHaveBeenCalledTimes(1);
    expect(reporter.mock.calls[0][0].map((f: { apiName: string }) => f.apiName)).toEqual([
      "getAppLanguage",
      "getBatchWcmsTranslation",
    ]);
  });

  it("tanpa kegagalan, reportPluginFailures tidak memunculkan popup", () => {
    const reporter = jest.fn();
    setPluginReporter(reporter);
    reportPluginFailures();
    expect(reporter).not.toHaveBeenCalled();
  });

  it("sukses → tidak tercatat", async () => {
    await promisifyNativePlugin(() => (o) => o.success?.("id"))("getAppLanguage");
    expect(getPluginFailures()).toEqual([]);
  });

  it("showPluginAlert memanggil showModal berisi api_name", () => {
    const showModal = jest.fn();
    showPluginAlert(showModal)({ apiName: "getAppLanguage", reason: "missing" });
    expect(showModal).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Native plugin belum terdaftar", showCancel: false }),
    );
    expect(showModal.mock.calls[0][0].content).toContain("getAppLanguage");
  });
});

describe("adapter Taro / wx: popup default", () => {
  const Taro = require("@tarojs/taro").default;
  const { taroAdapter } = require("../src/taro");
  const { wxAdapter } = require("../src/wx");

  afterEach(() => {
    delete (globalThis as { wx?: unknown }).wx;
    Taro.invokeNativePlugin = undefined;
    Taro.showModal.mockClear();
  });

  it("taroAdapter: api gagal → tidak ada popup sebelum tombol W dibuka", async () => {
    await expect(taroAdapter().invokePlugin!("getAppLanguage")).rejects.toThrow();
    expect(Taro.showModal).not.toHaveBeenCalled();
  });

  it("taroAdapter: tombol W (reportPluginFailures) → Taro.showModal berisi api_name", async () => {
    await expect(taroAdapter().invokePlugin!("getAppLanguage")).rejects.toThrow();
    reportPluginFailures();
    expect(Taro.showModal).toHaveBeenCalledTimes(1);
    expect(Taro.showModal.mock.calls[0][0].content).toContain("getAppLanguage");
  });

  it("taroAdapter: memakai Taro.invokeNativePlugin bila ada", async () => {
    Taro.invokeNativePlugin = (o: { success: (r: unknown) => void }) => o.success("en");
    await expect(taroAdapter().invokePlugin!("getAppLanguage")).resolves.toBe("en");
    reportPluginFailures();
    expect(Taro.showModal).not.toHaveBeenCalled();
  });

  it("taroAdapter: pluginAlert false → tanpa popup walau tombol W dibuka", async () => {
    taroAdapter({ pluginAlert: false });
    await expect(taroAdapter({ pluginAlert: false }).invokePlugin!("getAppLanguage")).rejects.toThrow();
    reportPluginFailures();
    expect(Taro.showModal).not.toHaveBeenCalled();
  });

  it("wxAdapter: tombol W → wx.showModal berisi api_name", async () => {
    const showModal = jest.fn();
    (globalThis as { wx?: unknown }).wx = { showModal };
    await expect(wxAdapter().invokePlugin!("getBatchWcmsTranslation")).rejects.toThrow();
    expect(showModal).not.toHaveBeenCalled();
    reportPluginFailures();
    expect(showModal.mock.calls[0][0].content).toContain("getBatchWcmsTranslation");
  });
});
