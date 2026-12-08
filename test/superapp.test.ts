import { createSuperAppWcms, parseSuperAppLang, superAppLangDetector } from "../src/presets/superapp";
import { flush, memoryAdapter } from "./helpers";

describe("preset super app", () => {
  it("parseSuperAppLang: id/in → id_ID, lainnya → en_US, kosong → null", () => {
    expect(parseSuperAppLang("id")).toBe("id_ID");
    expect(parseSuperAppLang({ data: "in-ID" })).toBe("id_ID");
    expect(parseSuperAppLang("en_US")).toBe("en_US");
    expect(parseSuperAppLang("ja")).toBe("en_US");
    expect(parseSuperAppLang("")).toBeNull();
    expect(parseSuperAppLang({ data: 1 })).toBeNull();
  });

  it("detector null bila plugin tidak ada", async () => {
    await expect(superAppLangDetector(memoryAdapter())()).resolves.toBeNull();
  });

  it("mendeteksi bahasa via getAppLanguage dan memanggil batch dengan lang id/en", async () => {
    const invokePlugin = jest.fn(async (api: string, data?: Record<string, unknown>) => {
      if (api === "getAppLanguage") {
        return { data: "en" };
      }

      return { data: data?.type === "text" ? { reward_title: "Rewards" } : {} };
    });
    const wcms = createSuperAppWcms({
      adapter: memoryAdapter({ invokePlugin }),
      prefixes: ["reward_"],
      fallback: { id_ID: {}, en_US: {} },
    });

    await wcms.init();
    await flush();

    expect(wcms.getLang()).toBe("en_US");
    expect(invokePlugin).toHaveBeenCalledWith("getBatchWcmsTranslation", {
      key_prefix: ["reward_"],
      type: "text",
      lang: "en",
    });
    expect(wcms.t("reward_title")).toBe("Rewards");
  });

  it("default id_ID bila deteksi gagal", async () => {
    const wcms = createSuperAppWcms({
      adapter: memoryAdapter({
        invokePlugin: async () => {
          throw new Error("x");
        },
      }),
      prefixes: [],
    });
    await wcms.init();
    expect(wcms.getLang()).toBe("id_ID");
  });
});
