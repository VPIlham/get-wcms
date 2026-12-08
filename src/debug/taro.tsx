/**
 * Sub-package debug untuk Taro: "miniapp-wcms-kit/debug".
 *
 *   setWcmsDebug(true);                 // nyalakan (mis. hanya di build dev/UAT)
 *   <WcmsDebugButton />                 // tombol "W" melayang, pojok kiri bawah
 *
 *
 * Cara termudah: tambahkan "miniapp-wcms-kit/taro-plugin" ke `plugins` di
 * config/index.ts. Halaman /wcms-debug/index + tombol "W" terpasang otomatis.
 */

import Taro from "@tarojs/taro";
import { Image, Input, Text, View } from "@tarojs/components";

import { createWcmsDebugButton, createWcmsDebugPanel } from "./components.js";

const navigate = (url: string): void => {
  Taro.navigateTo({ url }).catch(() => undefined);
};

export const WcmsDebugButton = createWcmsDebugButton({ View, Text, navigate });
export const WcmsDebugPanel = createWcmsDebugPanel({ View, Text, Input, Image });

/** Konfigurasi halaman debug (isi index.config.ts). */
export const wcmsDebugPageConfig = { navigationBarTitleText: "WCMS Debug" } as const;

/** Halaman debug lengkap: pakai langsung sebagai default export halaman. */
export const WcmsDebugPage = (): JSX.Element => (
  <View className="wcms-debug-page" style={{ minHeight: "100vh", backgroundColor: "#FFFFFF" }}>
    <WcmsDebugPanel />
  </View>
);

export {
  createWcmsDebugButton,
  createWcmsDebugPanel,
  useWcmsDebugEnabled,
} from "./components.js";
export type { DebugUi, WcmsDebugButtonProps, WcmsDebugPanelProps } from "./components.js";
export { DEFAULT_DEBUG_PAGE, isWcmsDebugEnabled, setWcmsDebug, subscribeWcmsDebug } from "./store.js";
