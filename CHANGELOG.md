# Changelog

Format mengikuti [Keep a Changelog](https://keepachangelog.com/) dan [SemVer](https://semver.org/).

## [Unreleased]

### Added
- `inspect(key, type)` di `WcmsInstance` untuk debug satu key.
- Halaman WCMS Debug: `WcmsDebugPanel`, `WcmsDebugPage`, `WcmsDebugButton` (label "W", pojok kiri
  bawah) di `/debug`, serta komponen native `wcms-debug-button` / `wcms-debug-panel`.
- Taro plugin `miniapp-wcms-kit/taro-plugin`: daftarkan halaman debug sebagai sub-package,
  nyalakan `setWcmsDebug(true)`, dan suntik tombol "W" ke setiap halaman secara otomatis.
- Popup saat `invokeNativePlugin` belum terdaftar / api native gagal, berisi `api_name`
  (opsi `pluginAlert` di `taroAdapter` / `wxAdapter`, helper `showPluginAlert`).

### Changed
- `taroAdapter` memakai `Taro.invokeNativePlugin` lebih dulu, lalu `wx.invokeNativePlugin`.
- `DEFAULT_DEBUG_PAGE` menjadi `"/wcms-debug/index"`.

## [1.0.0] - 2026-12-07

### Added
- `createWcms()`: `t()` dan `a()` sinkron dengan urutan sumber batch WCMS → CMS → fallback lokal.
- Batch WCMS via native plugin: cache per bahasa, sync digabung per bahasa, penjaga bahasa,
  skip penulisan Storage bila isi sama, versi skema cache.
- Status `pending | ready | failed`, `subscribe()`, `getRevision()`, dan `skeletonTimeoutMs`.
- Preset Telkomsel `createTelkomselWcms()`.
- Adapter `taroAdapter`, `wxAdapter`, `memoryAdapter`.
- React/Taro: `WcmsProvider`, `useWcms`, `useWcmsRevision`, `<WcmsText>`, `<WcmsImage>` dengan
  skeleton default, plus factory `createWcmsText` / `createWcmsImage`.
- wx native: `bindWcms`, `wcmsBehavior`, komponen `wcms-text` dan `wcms-image`.
- Build ESM + CJS + `.d.ts` + `miniprogram_dist/`.
