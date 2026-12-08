import { createTelkomselWcms, parseTelkomselLang, telkomselLangDetector } from "../src/presets/telkomsel";
import { flush, memoryAdapter } from "./helpers";

describe("preset Telkomsel", () => {
  it("parseTelkomselLang: id/in → id_ID, lainnya → en_US, kosong → null", () => {
    expect(parseTelkomselLang("id")).toBe("id_ID");
    expect(parseTelkomselLang({ data: "in-ID" })).toBe("id_ID");
    expect(parseTelkomselLang("en_US")).toBe("en_US");
    expect(parseTelkomselLang("ja")).toBe("en_US");
    expect(parseTelkomselLang("")).toBeNull();
    expect(parseTelkomselLang({ data: 1 })).toBeNull();
  });

  it("detector null bila plugin tidak ada", async () => {
    await expect(telkomselLangDetector(memoryAdapter())()).resolves.toBeNull();
  });

  it("mendeteksi bahasa via getAppLanguage dan memanggil batch dengan lang id/en", async () => {
    const invokePlugin = jest.fn(async (api: string, data?: Record<string, unknown>) => {
      if (api === "getAppLanguage") {
        return { data: "en" };
      }

      return { data: data?.type === "text" ? { reward_title: "Rewards" } : {} };
    });
    const wcms = createTelkomselWcms({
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
    const wcms = createTelkomselWcms({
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
