/**
 * Setelah tsc:
 *  1. salin skeleton.css ke dist/
 *  2. susun miniprogram_dist/ untuk "npm build" WeChat DevTools:
 *     build CJS tanpa entry react/taro + komponen native wcms-text & wcms-image
 */
import { cpSync, mkdirSync } from "node:fs";

cpSync("src/skeleton.css", "dist/skeleton.css");

mkdirSync("miniprogram_dist", { recursive: true });
cpSync("dist/cjs", "miniprogram_dist", {
  recursive: true,
  // Tanpa entry yang butuh React/Taro: react/, taro/, debug/components, debug/taro, debug/page
  filter: (src) =>
    !/[\\/](react|taro)([\\/]|$)/.test(src) &&
    !/[\\/]debug[\\/](components|taro|page)\.js$/.test(src) &&
    !src.endsWith(".map"),
});
cpSync("miniprogram", "miniprogram_dist", { recursive: true });

console.log("postbuild: dist/skeleton.css + miniprogram_dist siap");
