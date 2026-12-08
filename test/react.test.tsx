/**
 * @jest-environment jsdom
 */
import { act, render, renderHook, screen } from "@testing-library/react";

import { createWcms } from "../src/core/createWcms";
import { setDefaultWcms } from "../src/core/registry";
import { skeletonWidth, useWcms, useWcmsInstance, useWcmsRevision, WcmsProvider } from "../src/react";
import { WcmsImage, WcmsText } from "../src/taro";
import { controlledPlugin, memoryAdapter } from "./helpers";

const setup = () => {
  const plugin = controlledPlugin();
  const wcms = createWcms({
    adapter: memoryAdapter({ invokePlugin: plugin.invokePlugin }),
    defaultLang: "id_ID",
    fallback: { id_ID: { title: "Judul Lokal" } },
    fallbackAssets: {},
    batch: { prefixes: ["reward_"] },
    skeletonTimeoutMs: 0,
  });

  return { wcms, plugin };
};

const respondAndFlush = async (plugin: ReturnType<typeof controlledPlugin>, byType: Parameters<typeof plugin.respond>[0]) => {
  await act(async () => {
    // init() memanggil plugin setelah microtask: tunggu request terdaftar dulu
    await new Promise((r) => setTimeout(r, 0));
    plugin.respond(byType);
    await new Promise((r) => setTimeout(r, 0));
  });
};

afterEach(() => setDefaultWcms(null));

describe("hooks", () => {
  it("useWcmsInstance: error jelas bila tidak ada instance", () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => renderHook(() => useWcmsInstance())).toThrow("Instance tidak ditemukan");
  });

  it("useWcms reaktif: isPending → false dan t() terbaru setelah batch masuk", async () => {
    const { wcms, plugin } = setup();
    void wcms.init();
    const { result } = renderHook(() => useWcms(), {
      wrapper: ({ children }) => <WcmsProvider instance={wcms}>{children}</WcmsProvider>,
    });

    expect(result.current.isPending).toBe(true);
    expect(result.current.t("title")).toBe("Judul Lokal");

    await respondAndFlush(plugin, { text: { title: "Judul Batch" } });

    expect(result.current.isPending).toBe(false);
    expect(result.current.state).toBe("ready");
    expect(result.current.t("title")).toBe("Judul Batch");
  });

  it("useWcmsRevision naik dan memakai instance default", async () => {
    const { wcms, plugin } = setup();
    setDefaultWcms(wcms);
    void wcms.init();
    const { result } = renderHook(() => useWcmsRevision());
    const before = result.current;

    await respondAndFlush(plugin, { text: { title: "x" } });

    expect(result.current).toBeGreaterThan(before);
  });
});

describe("<WcmsText> & <WcmsImage>", () => {
  it("WcmsText: skeleton default lalu teks", async () => {
    const { wcms, plugin } = setup();
    void wcms.init();
    const { container } = render(<WcmsText instance={wcms} i18nKey="title" className="judul" />);

    const skeleton = container.querySelector(".wcms-skeleton") as HTMLElement;
    expect(skeleton).not.toBeNull();
    expect(skeleton.style.width).toBe(skeletonWidth("Judul Lokal"));

    await respondAndFlush(plugin, { text: { title: "Judul Batch" } });

    expect(screen.getByText("Judul Batch").className).toBe("judul");
    expect(container.querySelector(".wcms-skeleton")).toBeNull();
  });

  it("WcmsText: skeleton={false} langsung teks, skeleton custom dirender", () => {
    const { wcms } = setup();
    void wcms.init();

    render(<WcmsText instance={wcms} i18nKey="title" skeleton={false} />);
    expect(screen.getByText("Judul Lokal")).toBeTruthy();

    render(<WcmsText instance={wcms} i18nKey="title" skeleton={<b>memuat</b>} />);
    expect(screen.getByText("memuat")).toBeTruthy();
  });

  it("WcmsImage: skeleton saat pending, gambar saat URL ada, fallback bila tidak ada", async () => {
    const { wcms, plugin } = setup();
    void wcms.init();
    const { container, rerender } = render(<WcmsImage instance={wcms} assetKey="logo" className="logo" />);

    expect(container.querySelector(".wcms-skeleton.logo")).not.toBeNull();

    await respondAndFlush(plugin, { asset: { logo: "https://cdn/logo.png" } });
    expect(container.querySelector("img")?.getAttribute("src")).toBe("https://cdn/logo.png");

    rerender(<WcmsImage instance={wcms} assetKey="tidak_ada" fallback={<i>kosong</i>} />);
    expect(screen.getByText("kosong")).toBeTruthy();
  });

  it("skeletonWidth dibatasi min/max", () => {
    expect(skeletonWidth("ab")).toBe("2.4em");
    expect(skeletonWidth("x".repeat(100))).toBe("14.4em");
  });
});
