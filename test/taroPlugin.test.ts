/* eslint-disable @typescript-eslint/no-var-requires */
const plugin = require("../taro-plugin");
const loader = require("../taro-plugin/loader");
const { resolveOptions } = plugin._internal;

type Hook = (arg: any) => void; // eslint-disable-line @typescript-eslint/no-explicit-any

const raw = (text: string) => ({ source: () => text });

const run = (opts: Record<string, unknown>, appConfig: any, assets: Record<string, any>) => {
  const hooks: Record<string, Hook> = {};
  const ctx = {
    paths: { sourcePath: "/app/src" },
    modifyAppConfig: (fn: Hook) => (hooks.app = fn),
    modifyWebpackChain: (fn: Hook) => (hooks.chain = fn),
    modifyBuildAssets: (fn: Hook) => (hooks.assets = fn),
  };
  plugin(ctx, opts);
  hooks.app({ appConfig });
  hooks.assets({ assets });
  return { appConfig, assets };
};

const appAssets = () => ({
  "pages/home/index.json": raw("{}"),
  "pages/home/index.wxml": raw("<view>home</view>"),
  "pkg/detail/index.wxml": raw("<view>detail</view>"),
  "pkg/detail/index.json": raw("{}"),
  "components/card/index.wxml": raw("<view>card</view>"),
  "wcms-debug/index.json": raw('{"usingComponents":{}}'),
  "wcms-debug/index.wxml": raw("<view>debug</view>"),
});

test("default: label W, posisi kiri, route /wcms-debug/index", () => {
  const o = resolveOptions({ enabled: true });
  expect(o).toMatchObject({ label: "W", left: 16, pagePath: "wcms-debug/index", title: "WCMS Debug" });
});

test("aktif: daftar sub-package, tombol W di setiap halaman app saja", () => {
  const { appConfig, assets } = run(
    { enabled: true },
    { pages: ["pages/home/index"], subPackages: [{ root: "pkg", pages: ["detail/index"] }] },
    appAssets(),
  );

  expect(appConfig.subPackages).toContainEqual({ root: "wcms-debug", pages: ["index"] });
  expect(assets["pages/home/index.wxml"].source()).toContain('<wcms-debug-float url="/wcms-debug/index" label="W"');
  expect(assets["pkg/detail/index.wxml"].source()).toContain("wcms-debug-float");
  expect(JSON.parse(assets["pages/home/index.json"].source()).usingComponents["wcms-debug-float"]).toBe(
    "/components/wcms-debug-float/index",
  );
  // bukan halaman: komponen & halaman debug tidak disuntik
  expect(assets["components/card/index.wxml"].source()).not.toContain("wcms-debug-float");
  expect(assets["wcms-debug/index.wxml"].source()).not.toContain("wcms-debug-float");
  expect(JSON.parse(assets["wcms-debug/index.json"].source()).navigationBarTitleText).toBe("WCMS Debug");
  expect(assets["components/wcms-debug-float/index.wxss"].source()).toContain("wcms-debug-float");
});

test("mati: tidak mengubah apa pun", () => {
  const { appConfig, assets } = run({ enabled: false }, { pages: ["pages/home/index"] }, appAssets());
  expect(appConfig.subPackages).toBeUndefined();
  expect(assets["pages/home/index.wxml"].source()).toBe("<view>home</view>");
  expect(assets["components/wcms-debug-float/index.js"]).toBeUndefined();
});

test("loader menyalakan setWcmsDebug di entry app", () => {
  expect(loader("app();")).toMatch(/setWcmsDebug[\s\S]*__wcmsSetDebug\(true\);\napp\(\);$/);
});
