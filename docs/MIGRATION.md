# Migrasi dari mini-loyalty (`core/i18n`, `core/assets`, `core/wcms/batch`)

Library ini adalah versi umum dari kode mini-loyalty. Pemetaannya:

| mini-loyalty | miniapp-wcms-kit |
| --- | --- |
| `initI18n()` + `initWcmsBatch()` + `initAssets()` | `wcms.init()` |
| `refreshLang()` + `initWcmsBatch()` + relaunch | `wcms.refreshLang()` (halaman yang berlangganan render ulang sendiri) |
| `t(key, params)` | `wcms.t(key, params)` — sama, `%param%` |
| `a(key)` | `wcms.a(key)` |
| `getLang()` | `wcms.getLang()` |
| `getWcmsState()` / `subscribeWcmsState()` | `wcms.getState()` / `wcms.subscribe()` |
| `useWcmsState()` | `useWcms().state` / `.isPending` |
| `useI18nRevision()` | `useWcmsRevision()` |
| `<WcmsText i18nKey>` | `<WcmsText i18nKey>` dari `miniapp-wcms-kit/taro` |
| `WCMS_KEY_PREFIXES` | opsi `prefixes` |
| Storage key `wcmsBatch` (satu slot) | `wcms:id_ID`, `wcms:en_US` (per bahasa) |

## Langkah

1. Pasang library, lalu buat `src/core/wcms.ts` seperti pada README (preset super app,
   `taroAdapter`, prefix mini-loyalty, locale lokal, `getContentTranslation`, `getContentAssets`).
   Jika app punya bridge `wx` sendiri, kirim `taroAdapter({ getInvoker: () => wx.invokeNativePlugin })`.
2. Ganti isi `src/core/i18n/index.ts` dan `src/core/assets/index.ts` dengan re-export dari instance:
   ```ts
   export const t = wcms.t;
   export const a = wcms.a;
   export const getLang = wcms.getLang;
   ```
   Dengan begitu 187+ pemanggilan `t()` tidak perlu diubah.
3. `app.ts`: ganti rantai init dengan `wcms.init()`, dan `componentDidShow` dengan `wcms.refreshLang()`.
   Bungkus app dengan `<WcmsProvider instance={wcms}>`.
4. Ganti `useI18nRevision()` di halaman root dengan `useWcmsRevision()`.
5. Hapus `core/wcms/batch.ts`, `useWcmsState.ts`, `WcmsText.tsx` lama setelah semua import pindah.
6. Cache lama `wcmsBatch` tidak dibaca lagi. Launch pertama setelah update akan menampilkan skeleton
   satu kali. Hapus key lama bila perlu: `Taro.removeStorageSync("wcmsBatch")`.

## Perbedaan perilaku yang perlu dicek

- **Bahasa saat deteksi gagal:** mini-loyalty memakai `en_US`, preset memakai `defaultLang`
  (`id_ID`). Isi `defaultLang: "en_US"` bila ingin sama seperti dulu.
- **Skeleton timeout:** mini-loyalty tidak punya batas. Library memakai 4000 ms (`skeletonTimeoutMs`).
- **Relaunch saat ganti bahasa** tidak lagi wajib. Tetap bisa dipakai bila ada halaman yang belum
  berlangganan.
