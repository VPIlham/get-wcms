/**
 * Deklarasi minimal @tarojs/* untuk build library tanpa memasang Taro.
 * Di project pengguna, tipe asli Taro yang dipakai.
 */
declare module "@tarojs/taro" {
  const Taro: {
    getStorageSync(key: string): unknown;
    setStorageSync(key: string, value: unknown): void;
    navigateTo(options: { url: string }): Promise<unknown>;
  };
  export default Taro;
}

declare module "@tarojs/components" {
  import type { ComponentType } from "react";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const Text: ComponentType<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const View: ComponentType<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const Image: ComponentType<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const Input: ComponentType<any>;
}
