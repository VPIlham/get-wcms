import { createWcms } from "../src/core/createWcms";
import { bindWcms, setDefaultWcms, wcmsBehavior } from "../src/wx";
import { controlledPlugin, flush, instantPlugin, memoryAdapter } from "./helpers";

const setup = () => {
  const plugin = controlledPlugin();
  const wcms = createWcms({
    adapter: memoryAdapter({ invokePlugin: plugin.invokePlugin }),
    defaultLang: "id_ID",
    fallback: { id_ID: { reward_title: "Lokal" } },
    batch: { prefixes: ["reward_"] },
    skeletonTimeoutMs: 0,
  });

  return { wcms, plugin };
};

const fakeContext = () => {
  const ctx = { data: {} as Record<string, unknown>, setData: jest.fn() };
  ctx.setData.mockImplementation((patch: Record<string, unknown>) => Object.assign(ctx.data, patch));

  return ctx;
};

afterEach(() => setDefaultWcms(null));

describe("bindWcms", () => {
  it("mengisi data.wcms (alias & array), update saat batch masuk, unbind berhenti", async () => {
    const { wcms, plugin } = setup();
    void wcms.init();
    const ctx = fakeContext();

    const unbind = bindWcms(ctx, { instance: wcms, texts: { title: "reward_title" }, assets: ["reward_logo"] });

    expect(ctx.data.wcms).toEqual({
      lang: "id_ID",
      state: "pending",
      pending: true,
      t: { title: "Lokal" },
      a: { reward_logo: "" },
    });

    await flush(); // tunggu init() mengirim request
    plugin.respond({ text: { reward_title: "Batch" }, asset: { reward_logo: "logo.png" } });
    await flush();

    expect(ctx.data.wcms).toEqual(
      expect.objectContaining({ pending: false, t: { title: "Batch" }, a: { reward_logo: "logo.png" } }),
    );

    unbind();
    const calls = ctx.setData.mock.calls.length;
    await wcms.setLang("en_US");
    expect(ctx.setData.mock.calls.length).toBe(calls);
  });

  it("tidak memanggil setData bila hasil tidak berubah", async () => {
    const wcms = createWcms({
      adapter: memoryAdapter({ invokePlugin: instantPlugin({ text: { reward_title: "Batch" } }) }),
      defaultLang: "id_ID",
      batch: { prefixes: ["reward_"] },
    });
    await wcms.init();
    await flush();
    const ctx = fakeContext();
    bindWcms(ctx, { instance: wcms, texts: ["reward_title"], dataKey: "i18n" });
    const calls = ctx.setData.mock.calls.length;
    const revision = wcms.getRevision();

    await wcms.sync(); // data sama → notify terjadi, tampilan tidak berubah

    expect(wcms.getRevision()).toBeGreaterThan(revision);
    expect(ctx.setData.mock.calls.length).toBe(calls);
    expect(ctx.data.i18n).toEqual(expect.objectContaining({ t: { reward_title: "Batch" } }));
  });

  it("error jelas tanpa instance; memakai instance default bila ada", () => {
    expect(() => bindWcms(fakeContext())).toThrow("setDefaultWcms");

    const { wcms } = setup();
    setDefaultWcms(wcms);
    const ctx = fakeContext();
    bindWcms(ctx);
    expect(ctx.data.wcms).toBeDefined();
  });
});

describe("wcmsBehavior", () => {
  it("bind saat attached dan lepas saat detached", () => {
    const { wcms } = setup();
    const behavior = wcmsBehavior({ instance: wcms, texts: ["reward_title"] });
    const ctx = fakeContext() as ReturnType<typeof fakeContext> & { __wcmsUnbind?: () => void };

    behavior.lifetimes.attached.call(ctx);
    expect(ctx.__wcmsUnbind).toEqual(expect.any(Function));

    behavior.lifetimes.detached.call(ctx);
    expect(ctx.__wcmsUnbind).toBeUndefined();
  });
});
