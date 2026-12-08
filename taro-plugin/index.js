/**
 * Taro plugin: halaman WCMS Debug + tombol "W" otomatis.
 *
 *   // config/index.ts
 *   plugins: [
 *     ["miniapp-wcms-kit/taro-plugin", { enabled: process.env.TARO_APP_ENABLE_DEBUG === "true" }],
 *   ]
 *
 * Saat aktif, plugin:
 *  1. mendaftarkan sub-package "wcms-debug" (route /wcms-debug/index) ke app config,
 *  2. mengarahkan halaman itu ke WcmsDebugPage milik library (tanpa file di src/),
 *  3. menyalakan setWcmsDebug(true) di entry app,
 *  4. menyuntik tombol "W" (pojok kiri bawah) ke setiap halaman.
 * Saat mati: tidak mengubah apa pun.
 *
 * Opsi: enabled (default: NODE_ENV === "development"), subPackage (default "wcms-debug"),
 *       label ("W"), color ("#E50914"), left (16), injectButton (true), title ("WCMS Debug").
 */
"use strict";

const path = require("path");
const fs = require("fs");

const FLOAT_DIR = "components/wcms-debug-float";
const FLOAT_FILES = ["index.js", "index.json", "index.wxml", "index.wxss"];
const TEMPLATE_EXT = /\.(wxml|axml|ttml|swan|qml)$/;

const rawSource = (text) => {
  const buf = Buffer.from(text, "utf-8");
  return {
    source: () => text,
    size: () => buf.length,
    buffer: () => buf,
    map: () => null,
    sourceAndMap: () => ({ source: text, map: null }),
    updateHash: (hash) => hash.update(buf),
  };
};

const readAsset = (asset) => {
  const src = asset.source();
  return typeof src === "string" ? src : src.toString();
};

const resolveOptions = (opts = {}) => {
  const root = String(opts.subPackage || "wcms-debug").replace(/^\/+|\/+$/g, "");
  return {
    enabled: opts.enabled !== undefined ? !!opts.enabled : process.env.NODE_ENV === "development",
    root,
    pagePath: `${root}/index`,
    label: opts.label || "W",
    color: opts.color || "#E50914",
    left: opts.left !== undefined ? Number(opts.left) : 16,
    injectButton: opts.injectButton !== false,
    title: opts.title || "WCMS Debug",
  };
};

/** Daftarkan sub-package debug. Mengembalikan daftar halaman app (untuk injeksi tombol). */
const registerPage = (appConfig, o) => {
  const key = Array.isArray(appConfig.subpackages) && !Array.isArray(appConfig.subPackages) ? "subpackages" : "subPackages";
  if (!Array.isArray(appConfig[key])) appConfig[key] = [];
  if (!appConfig[key].some((p) => p && p.root === o.root)) {
    appConfig[key].push({ root: o.root, pages: ["index"] });
  }

  const pages = new Set(appConfig.pages || []);
  appConfig[key].forEach((sub) => {
    if (sub && sub.root !== o.root) (sub.pages || []).forEach((p) => pages.add(`${sub.root}/${p}`));
  });
  return pages;
};

/** Patch asset hasil build: config halaman debug + tombol "W" di setiap halaman app. */
const patchAssets = (assets, o, appPages) => {
  const floatSrc = path.join(__dirname, "float");
  FLOAT_FILES.forEach((file) => {
    const dest = `${FLOAT_DIR}/${file}`;
    if (!assets[dest]) assets[dest] = rawSource(fs.readFileSync(path.join(floatSrc, file), "utf-8"));
  });

  const debugJson = `${o.pagePath}.json`;
  if (assets[debugJson]) {
    const json = JSON.parse(readAsset(assets[debugJson]));
    json.navigationBarTitleText = o.title;
    assets[debugJson] = rawSource(JSON.stringify(json));
  }

  if (!o.injectButton) return;
  const tag = `\n<wcms-debug-float url="/${o.pagePath}" label="${o.label}" color="${o.color}" left="{{${o.left}}}" />\n`;

  Object.keys(assets).forEach((name) => {
    const page = name.replace(/\.[a-z]+$/, "");
    if (!appPages.has(page)) return;

    if (name.endsWith(".json")) {
      const json = JSON.parse(readAsset(assets[name]));
      json.usingComponents = json.usingComponents || {};
      if (!json.usingComponents["wcms-debug-float"]) {
        json.usingComponents["wcms-debug-float"] = `/${FLOAT_DIR}/index`;
        assets[name] = rawSource(JSON.stringify(json));
      }
    } else if (TEMPLATE_EXT.test(name)) {
      const text = readAsset(assets[name]);
      if (!text.includes("wcms-debug-float")) assets[name] = rawSource(text + tag);
    }
  });
};

const findAppEntry = (sourcePath) => {
  for (const file of ["app.ts", "app.tsx", "app.js", "app.jsx"]) {
    const full = path.join(sourcePath, file);
    if (fs.existsSync(full)) return full;
  }
  return "";
};

const norm = (p) => path.resolve(p).replace(/\\/g, "/").replace(/\.[a-zA-Z0-9]+$/, "");

function wcmsTaroPlugin(ctx, opts) {
  const o = resolveOptions(opts);
  let appPages = new Set();

  ctx.modifyAppConfig(({ appConfig }) => {
    if (!o.enabled || !appConfig) return;
    appPages = registerPage(appConfig, o);
    console.log(`[miniapp-wcms-kit] WCMS Debug aktif di route "/${o.pagePath}"`);
  });

  ctx.modifyWebpackChain(({ chain }) => {
    if (!o.enabled) return;

    // Halaman virtual → WcmsDebugPage (ESM, agar registry sama dengan milik app)
    const pageModule = require.resolve("../dist/esm/debug/page.js");
    const virtual = path.join(ctx.paths.sourcePath, ...o.pagePath.split("/"));
    [virtual, virtual.replace(/\\/g, "/")].forEach((base) => {
      ["", ".tsx", ".ts", ".jsx", ".js"].forEach((ext) => chain.resolve.alias.set(base + ext, pageModule));
    });
    chain.resolve.alias.set(o.pagePath, pageModule);

    // Nyalakan saklar debug di entry app
    const entry = findAppEntry(ctx.paths.sourcePath);
    if (entry) {
      chain.module
        .rule("wcms-debug-app-injector")
        .test((file) => !!file && /\.(ts|tsx|js|jsx)$/.test(file) && norm(file) === norm(entry))
        .use("wcms-debug-loader")
        .loader(path.join(__dirname, "loader.js"))
        .end();
    }
  });

  ctx.modifyBuildAssets(({ assets }) => {
    if (!o.enabled) return;
    patchAssets(assets, o, appPages);
  });
}

module.exports = wcmsTaroPlugin;
module.exports.default = wcmsTaroPlugin;
module.exports._internal = { resolveOptions, registerPage, patchAssets };
