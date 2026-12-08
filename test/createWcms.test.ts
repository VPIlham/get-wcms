import { createWcms } from "../src/core/createWcms";
import type { WcmsConfig } from "../src/core/types";
import { controlledPlugin, flush, instantPlugin, memoryAdapter, spyLogger } from "./helpers";

const FALLBACK = {
  id_ID: { title: "Judul Lokal", greet: "Halo %name%, poin %point%" },
  en_US: { title: "Local Title" },
};

const batchConfig = { prefixes: ["reward_"] };

describe("createWcms — t() & a()", () => {
  it("urutan t(): batch → CMS → fallback → key, plus interpolasi", async () => {
    const wcms = createWcms({
      adapter: memoryAdapter({ invokePlugin: instantPlugin({ text: { title: "Judul Batch" } }) }),
      defaultLang: "id_ID",
      fallback: FALLBACK,
      fetchTranslations: async () => ({ title: "Judul CMS", cms_only: "Dari CMS" }),
      batch: batchConfig,
    });

    expect(wcms.t("title")).toBe("Judul Lokal");
    await wcms.init();
    await flush();

    expect(wcms.t("title")).toBe("Judul Batch");
    expect(wcms.t("cms_only")).toBe("Dari CMS");
    expect(wcms.t("greet", { name: "Ani", point: 10 })).toBe("Halo Ani, poin 10");
    expect(wcms.t("tidak_ada")).toBe("tidak_ada");
  });

  it("melaporkan key hilang sekali per bahasa", () => {
    const onMissingKey = jest.fn();
    const wcms = createWcms({ adapter: memoryAdapter(), defaultLang: "id_ID", onMissingKey });

    wcms.t("x");
    wcms.t("x");

    expect(onMissingKey).toHaveBeenCalledTimes(1);
    expect(onMissingKey).toHaveBeenCalledWith("x", "id_ID");
  });

  it("urutan a(): batch → CMS → fallback → string kosong", async () => {
    const wcms = createWcms({
      adapter: memoryAdapter({ invokePlugin: instantPlugin({ asset: { logo: "batch.png" } }) }),
      defaultLang: "id_ID",
      fallbackAssets: { logo: "local.png", icon: "icon-local.png", banner: "banner-local.png" },
      fetchAssets: async () => ({ logo: "cms.png", icon: "icon-cms.png" }),
      batch: batchConfig,
    });

    expect(wcms.a("logo")).toBe("local.png");
    await wcms.init();
    await flush();

    expect(wcms.a("logo")).toBe("batch.png");
    expect(wcms.a("icon")).toBe("icon-cms.png");
    expect(wcms.a("banner")).toBe("banner-local.png");
    expect(wcms.a("tidak_ada")).toBe("");
  });
});

describe("createWcms — bahasa", () => {
  it("memakai hasil deteksi, atau defaultLang bila tidak didukung / gagal", async () => {
    const make = (detectLang: WcmsConfig["detectLang"]) =>
      createWcms({ adapter: memoryAdapter(), defaultLang: "id_ID", languages: ["id_ID", "en_US"], detectLang });

    const en = make(async () => "en_US");
    await en.init();
    expect(en.getLang()).toBe("en_US");

    const unknown = make(async () => "fr_FR");
    await unknown.init();
    expect(unknown.getLang()).toBe("id_ID");

    const failing = make(async () => {
      throw new Error("plugin mati");
    });
    await failing.init();
    expect(failing.getLang()).toBe("id_ID");
  });

  it("setLang memuat CMS bahasa baru dan mengembalikan false bila sama", async () => {
    const fetchTranslations = jest.fn(async (lang: string) => ({ title: `CMS ${lang}` }));
    const wcms = createWcms({ adapter: memoryAdapter(), defaultLang: "id_ID", fetchTranslations });
    await wcms.init();

    await expect(wcms.setLang("id_ID")).resolves.toBe(false);
    await expect(wcms.setLang("en_US")).resolves.toBe(true);
    expect(wcms.t("title")).toBe("CMS en_US");
    expect(fetchTranslations).toHaveBeenCalledTimes(2);
  });

  it("refreshLang mendeteksi ulang dan mengganti bahasa", async () => {
    let device = "id_ID";
    const wcms = createWcms({ adapter: memoryAdapter(), defaultLang: "id_ID", detectLang: async () => device });
    await wcms.init();

    device = "en_US";
    await expect(wcms.refreshLang()).resolves.toBe(true);
    expect(wcms.getLang()).toBe("en_US");
    await expect(wcms.refreshLang()).resolves.toBe(false);
  });
});

describe("createWcms — batch & cache", () => {
  it("menerapkan cache Storage secara sinkron sebelum plugin menjawab", async () => {
    const plugin = controlledPlugin();
    const adapter = memoryAdapter({
      invokePlugin: plugin.invokePlugin,
      initial: { "wcms:id_ID": { v: 1, savedAt: 1, text: { title: "Dari Cache" }, assets: { logo: "cache.png" } } },
    });
    const wcms = createWcms({ adapter, defaultLang: "id_ID", batch: batchConfig });

    void wcms.init();
    await flush();

    expect(wcms.getState()).toBe("ready");
    expect(wcms.t("title")).toBe("Dari Cache");
    expect(wcms.a("logo")).toBe("cache.png");
  });

  it("mengirim prefix, type, dan lang plugin; menyimpan hasil per bahasa", async () => {
    const invokePlugin = instantPlugin({ text: { title: "T" } });
    const adapter = memoryAdapter({ invokePlugin });
    const wcms = createWcms({
      adapter,
      defaultLang: "en_US",
      batch: { prefixes: ["reward_"], apiName: "batchApi", toPluginLang: () => "en" },
    });

    await wcms.init();
    await flush();

    expect(invokePlugin).toHaveBeenCalledWith("batchApi", { key_prefix: ["reward_"], type: "text", lang: "en" });
    expect(invokePlugin).toHaveBeenCalledWith("batchApi", { key_prefix: ["reward_"], type: "asset", lang: "en" });
    expect(adapter.store.get("wcms:en_US")).toEqual(
      expect.objectContaining({ v: 1, text: { title: "T" }, assets: {} }),
    );
  });

  it("menggabungkan sync paralel bahasa sama, bahasa lain tetap jalan sendiri", async () => {
    const plugin = controlledPlugin();
    const wcms = createWcms({ adapter: memoryAdapter({ invokePlugin: plugin.invokePlugin }), defaultLang: "id_ID", batch: batchConfig });

    const a1 = wcms.sync("id_ID");
    const a2 = wcms.sync("id_ID");
    const b = wcms.sync("en_US");

    expect(a1).toBe(a2);
    expect(plugin.invokePlugin).toHaveBeenCalledTimes(4);
    plugin.respond({ text: { title: "x" } });
    await Promise.all([a1, b]);
  });

  it("tidak menerapkan hasil bahasa lama, tapi menyimpannya ke cache bahasanya", async () => {
    const plugin = controlledPlugin();
    const adapter = memoryAdapter({ invokePlugin: plugin.invokePlugin });
    const wcms = createWcms({ adapter, defaultLang: "id_ID", batch: batchConfig, fallback: FALLBACK });
    void wcms.init();
    await flush();

    void wcms.setLang("en_US");
    plugin.respond({ text: { title: "Judul ID" }, asset: { logo: "id.png" } }, "id_ID");
    await flush();

    expect(wcms.getLang()).toBe("en_US");
    expect(wcms.t("title")).toBe("Local Title");
    expect(wcms.a("logo")).toBe("");
    expect(adapter.store.get("wcms:id_ID")).toEqual(expect.objectContaining({ text: { title: "Judul ID" } }));
  });

  it("tidak menulis ulang Storage bila isi sama dengan cache", async () => {
    const adapter = memoryAdapter({
      invokePlugin: instantPlugin({ text: { title: "Sama" } }),
      initial: { "wcms:id_ID": { v: 1, savedAt: 1, text: { title: "Sama" }, assets: {} } },
    });
    const setSpy = jest.spyOn(adapter.storage, "set");
    const wcms = createWcms({ adapter, defaultLang: "id_ID", batch: batchConfig });

    await wcms.init();
    await expect(wcms.sync()).resolves.toBe(false);
    expect(setSpy).not.toHaveBeenCalled();
  });

  it("mengabaikan cache dengan versi skema berbeda", async () => {
    const adapter = memoryAdapter({
      invokePlugin: controlledPlugin().invokePlugin,
      initial: { "wcms:id_ID": { v: 0, savedAt: 1, text: { title: "Lama" }, assets: {} } },
    });
    const wcms = createWcms({ adapter, defaultLang: "id_ID", batch: batchConfig });
    void wcms.init();
    await flush();

    expect(wcms.getState()).toBe("pending");
    expect(wcms.t("title")).toBe("title");
  });

  it("status failed bila plugin kosong dan tidak ada cache", async () => {
    const wcms = createWcms({ adapter: memoryAdapter({ invokePlugin: instantPlugin({}) }), defaultLang: "id_ID", batch: batchConfig });
    await wcms.init();
    await flush();

    expect(wcms.getState()).toBe("failed");
  });

  it("status failed bila plugin melempar error / tidak tersedia", async () => {
    const logger = spyLogger();
    const invokePlugin = jest.fn(async () => {
      throw new Error("boom");
    });
    const wcms = createWcms({ adapter: memoryAdapter({ invokePlugin, logger }), defaultLang: "id_ID", batch: batchConfig });
    await wcms.init();
    await flush();
    expect(wcms.getState()).toBe("failed");
    expect(logger.warn).toHaveBeenCalled();

    const noPlugin = createWcms({ adapter: memoryAdapter(), defaultLang: "id_ID", batch: batchConfig });
    await noPlugin.init();
    await flush();
    expect(noPlugin.getState()).toBe("failed");
  });

  it("memberi warning bila Storage gagal menyimpan", async () => {
    const logger = spyLogger();
    const adapter = memoryAdapter({ invokePlugin: instantPlugin({ text: { title: "T" } }), logger });
    adapter.storage.set = () => false;
    const wcms = createWcms({ adapter, defaultLang: "id_ID", batch: batchConfig });

    await wcms.init();
    await expect(wcms.sync()).resolves.toBe(true);
    expect(logger.warn).toHaveBeenCalledWith("WCMS", expect.stringContaining("gagal disimpan"));
    expect(wcms.t("title")).toBe("T");
  });

  it("melengkapi bagian kosong dari plugin dengan cache bahasa yang sama", async () => {
    const adapter = memoryAdapter({
      invokePlugin: instantPlugin({ text: { title: "Baru" } }),
      initial: { "wcms:id_ID": { v: 1, savedAt: 1, text: { title: "Lama" }, assets: { logo: "cache.png" } } },
    });
    const wcms = createWcms({ adapter, defaultLang: "id_ID", batch: batchConfig });
    await wcms.init();
    await flush();

    expect(wcms.t("title")).toBe("Baru");
    expect(wcms.a("logo")).toBe("cache.png");
  });
});

describe("createWcms — skeleton & notifikasi", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("status pending berubah jadi failed setelah skeletonTimeoutMs", async () => {
    jest.useFakeTimers();
    const plugin = controlledPlugin();
    const wcms = createWcms({
      adapter: memoryAdapter({ invokePlugin: plugin.invokePlugin }),
      defaultLang: "id_ID",
      batch: { prefixes: ["reward_"], timeoutMs: 60_000 },
      skeletonTimeoutMs: 1000,
    });
    void wcms.init();
    await Promise.resolve();
    await Promise.resolve();

    expect(wcms.getState()).toBe("pending");
    jest.advanceTimersByTime(1000);
    expect(wcms.getState()).toBe("failed");

    // Batch yang datang terlambat tetap diterapkan
    plugin.respond({ text: { title: "Telat" } });
    jest.useRealTimers();
    await flush();
    expect(wcms.getState()).toBe("ready");
    expect(wcms.t("title")).toBe("Telat");
  });

  it("tanpa batch: pending sampai init selesai, lalu ready", async () => {
    const wcms = createWcms({ adapter: memoryAdapter(), defaultLang: "id_ID" });
    expect(wcms.getState()).toBe("pending");
    await wcms.init();
    expect(wcms.getState()).toBe("ready");
    await expect(wcms.sync()).resolves.toBe(false);
  });

  it("subscribe dipanggil dan revisi naik saat data berubah; unsubscribe berhenti", async () => {
    const wcms = createWcms({
      adapter: memoryAdapter({ invokePlugin: instantPlugin({ text: { title: "T" } }) }),
      defaultLang: "id_ID",
      batch: batchConfig,
    });
    const listener = jest.fn();
    const unsubscribe = wcms.subscribe(listener);
    const before = wcms.getRevision();

    await wcms.init();
    await flush();

    expect(listener).toHaveBeenCalled();
    expect(wcms.getRevision()).toBeGreaterThan(before);

    unsubscribe();
    listener.mockClear();
    await wcms.setLang("en_US");
    expect(listener).not.toHaveBeenCalled();
  });

  it("listener yang error tidak menghentikan listener lain", async () => {
    const logger = spyLogger();
    const wcms = createWcms({ adapter: memoryAdapter({ logger }), defaultLang: "id_ID" });
    const good = jest.fn();
    wcms.subscribe(() => {
      throw new Error("listener rusak");
    });
    wcms.subscribe(good);

    await wcms.init();

    expect(good).toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalled();
  });

  it("destroy melepas semua listener dan timer", async () => {
    jest.useFakeTimers();
    const wcms = createWcms({
      adapter: memoryAdapter({ invokePlugin: controlledPlugin().invokePlugin }),
      defaultLang: "id_ID",
      batch: batchConfig,
    });
    const listener = jest.fn();
    wcms.subscribe(listener);
    void wcms.init();
    await Promise.resolve();
    listener.mockClear();

    wcms.destroy();
    jest.advanceTimersByTime(10_000);
    expect(listener).not.toHaveBeenCalled();
    expect(wcms.getState()).toBe("pending");
  });

  it("init aman dipanggil berkali-kali", async () => {
    const detectLang = jest.fn(async () => "id_ID");
    const wcms = createWcms({ adapter: memoryAdapter(), defaultLang: "id_ID", detectLang });

    await Promise.all([wcms.init(), wcms.init()]);
    expect(detectLang).toHaveBeenCalledTimes(1);
  });

  it("CMS gagal tetap memakai fallback", async () => {
    const wcms = createWcms({
      adapter: memoryAdapter(),
      defaultLang: "id_ID",
      fallback: FALLBACK,
      fetchTranslations: async () => {
        throw new Error("down");
      },
      fetchAssets: async () => {
        throw new Error("down");
      },
      fallbackAssets: { logo: "local.png" },
    });
    await wcms.init();

    expect(wcms.t("title")).toBe("Judul Lokal");
    expect(wcms.a("logo")).toBe("local.png");
  });
});
