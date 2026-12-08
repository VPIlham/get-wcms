# Changelog

Format mengikuti [Keep a Changelog](https://keepachangelog.com/) dan [SemVer](https://semver.org/).

## [Unreleased]

### Fixed
- Instance default, catatan kegagalan plugin, dan saklar debug kini disimpan di objek global,
  sehingga halaman `wcms-debug` (sub-package) melihat instance yang sama dengan app dan tidak lagi
  melempar "Instance tidak ditemukan" saat tombol "W" dibuka.

### Added
- `inspect(key, type)` di `WcmsInstance` untuk debug satu key.
- Halaman WCMS Debug: `WcmsDebugPanel`, `WcmsDebugPage`, `WcmsDebugButton` (label "W", pojok kiri
  bawah) di `/debug`, serta komponen native `wcms-debug-button` / `wcms-debug-panel`.
- Taro plugin `miniapp-wcms-kit/taro-plugin`: daftarkan halaman debug sebagai sub-package,
  nyalakan `setWcmsDebug(true)`, dan suntik tombol "W" ke setiap halaman secara otomatis.
- Popup daftar api native yang belum terdaftar / gagal (berisi `api_name`), muncul saat tombol "W"
  dibuka (opsi `pluginAlert` di `taroAdapter` / `wxAdapter`, helper `showPluginAlert` /
  `showPluginFailures`, `reportPluginFailures()`, `getPluginFailures()`).

### Changed
- Preset digeneralisasi jadi API umum: `createSuperAppWcms`, `superAppConfig`,
  `superAppLangDetector`, `parseSuperAppLang`, `SUPERAPP_LANGUAGES`.
- `taroAdapter` memakai `Taro.invokeNativePlugin` lebih dulu, lalu `wx.invokeNativePlugin`.
- `DEFAULT_DEBUG_PAGE` menjadi `"/wcms-debug/index"`.
- Popup plugin belum terdaftar **tidak lagi muncul otomatis** saat app dibuka; kegagalan hanya
  dicatat dan ditampilkan saat tombol "W" (halaman debug) dibuka.

## [1.0.0] - 2026-12-07

### Added
- `createWcms()`: `t()` dan `a()` sinkron dengan urutan sumber batch WCMS → CMS → fallback lokal.
- Batch WCMS via native plugin: cache per bahasa, sync digabung per bahasa, penjaga bahasa,
  skip penulisan Storage bila isi sama, versi skema cache.
- Status `pending | ready | failed`, `subscribe()`, `getRevision()`, dan `skeletonTimeoutMs`.
- Preset super app `createSuperAppWcms()`.
- Adapter `taroAdapter`, `wxAdapter`, `memoryAdapter`.
- React/Taro: `WcmsProvider`, `useWcms`, `useWcmsRevision`, `<WcmsText>`, `<WcmsImage>` dengan
  skeleton default, plus factory `createWcmsText` / `createWcmsImage`.
- wx native: `bindWcms`, `wcmsBehavior`, komponen `wcms-text` dan `wcms-image`.
- Build ESM + CJS + `.d.ts` + `miniprogram_dist/`.
