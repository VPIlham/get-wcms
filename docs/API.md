# API reference

## `createWcms(config): WcmsInstance`

Membuat satu instance yang menyatukan terjemahan dan asset. Buat **satu per mini app**.

### `WcmsConfig`

| Opsi | Tipe | Default | Keterangan |
| --- | --- | --- | --- |
| `adapter` | `PlatformAdapter` | — (wajib) | `taroAdapter()`, `wxAdapter()`, atau `memoryAdapter()` |
| `defaultLang` | `string` | — (wajib) | Bahasa awal dan bahasa bila deteksi gagal |
| `languages` | `string[]` | semua | Bahasa yang didukung. Hasil deteksi di luar daftar → `defaultLang` |
| `fallback` | `Record<lang, Dict>` | `{}` | Terjemahan lokal yang dibundel |
| `fallbackAssets` | `Dict` | `{}` | URL asset lokal |
| `detectLang` | `() => Promise<lang \| null>` | — | Deteksi bahasa device |
| `fetchTranslations` | `(lang) => Promise<Dict>` | — | Terjemahan dari CMS API |
| `fetchAssets` | `() => Promise<Dict>` | — | URL asset dari CMS API |
| `batch` | `BatchConfig \| false` | nonaktif | Batch WCMS via native plugin |
| `storageKey` | `string` | `"wcms"` | Prefix key cache (`wcms:<lang>`) |
| `skeletonTimeoutMs` | `number` | `4000` | Batas skeleton; `0` = tanpa batas |
| `onMissingKey` | `(key, lang) => void` | — | Dipanggil sekali per key yang tidak ditemukan |

### `BatchConfig`

| Opsi | Tipe | Default | Keterangan |
| --- | --- | --- | --- |
| `prefixes` | `string[]` | — (wajib) | Prefix key, mis. `["reward_"]`. Key yang dipakai harus termasuk salah satunya |
| `apiName` | `string` | `"getBatchWcmsTranslation"` | Nama API plugin |
| `timeoutMs` | `number` | `5000` | Timeout per request |
| `toPluginLang` | `(lang) => string` | identitas | Ubah kode bahasa app ke kode plugin |

Plugin dipanggil dua kali per bahasa, satu untuk `type: "text"` dan satu untuk `type: "asset"`, dengan
`data = { key_prefix, type, lang }`. Response yang diterima: map, `{ data }`, `{ result }`,
string JSON, atau array `[{ key, value | text | url }]`.

### `WcmsInstance`

| Method | Keterangan |
| --- | --- |
| `init(): Promise<void>` | Deteksi bahasa → terapkan cache → batch (background) + CMS. Idempoten |
| `t(key, params?)` | Terjemahan sinkron. `%name%` diganti `params.name` |
| `a(key)` | URL asset sinkron, `""` bila tidak ada |
| `getLang()` | Bahasa aktif |
| `setLang(lang): Promise<boolean>` | Ganti bahasa; `true` bila berubah |
| `refreshLang(): Promise<boolean>` | Deteksi ulang (panggil di `onShow`); `true` bila berubah |
| `sync(lang?): Promise<boolean>` | Ambil batch; `true` bila cache diperbarui. Panggilan paralel bahasa sama digabung |
| `getState()` | `"pending" \| "ready" \| "failed"` |
| `getRevision()` | Naik setiap hasil `t()`/`a()` bisa berubah |
| `subscribe(fn): () => void` | Dengarkan perubahan; return unsubscribe |
| `inspect(key, type): KeyInspection` | Debug satu key (`type`: `"text" \| "asset"`): `{ found, source, value, sources, lang, state }` |
| `destroy()` | Hentikan timer & lepas listener |

## Preset Telkomsel

```ts
createTelkomselWcms(options)  // = createWcms(telkomselConfig(options))
```

Mengisi: `defaultLang: "id_ID"`, `languages: ["id_ID", "en_US"]`, deteksi via plugin
`getAppLanguage` (timeout 3 detik; `id`/`in` → `id_ID`, lainnya → `en_US`), dan batch
`getBatchWcmsTranslation` dengan `lang: "id" | "en"`. Opsi lain dari `WcmsConfig` tetap bisa diisi.

Helper: `telkomselConfig`, `telkomselLangDetector`, `parseTelkomselLang`, `TELKOMSEL_LANGUAGES`.

## Adapter

| Fungsi | Entry | Keterangan |
| --- | --- | --- |
| `taroAdapter({ logger?, invokePlugin?, getInvoker?, pluginAlert? })` | `/taro` | Storage Taro; plugin via `Taro.invokeNativePlugin`, lalu `wx.invokeNativePlugin` |
| `wxAdapter({ logger?, invokePlugin?, getInvoker?, pluginAlert? })` | `/wx` | Storage & plugin `wx` |
| `memoryAdapter({ invokePlugin?, logger?, initial? })` | root | Untuk test / H5; `.store` bisa diperiksa |
| `promisifyNativePlugin(getInvoker, { alert? })` | root | Ubah plugin gaya callback jadi Promise; `alert` dipanggil sekali per api_name saat gagal |
| `showPluginAlert(showModal)` | root | Buat `PluginAlert` berbasis `showModal` |

`pluginAlert`: `true` (default, popup `showModal` berisi semua api gagal), `false`, atau `(info: PluginAlertInfo) => void` (sekali per api gagal). Popup muncul saat tombol "W" dibuka, bukan otomatis.
dengan `PluginAlertInfo = { apiName, reason: "missing" | "failed", error? }`.

Adapter sendiri cukup memenuhi `PlatformAdapter`: `{ storage: { get, set }, invokePlugin?, logger? }`.

## React / Taro

| Export | Keterangan |
| --- | --- |
| `<WcmsProvider instance>` | Sediakan instance untuk hooks & komponen |
| `useWcms(instance?)` | `{ t, a, lang, state, isPending, setLang }`, reaktif |
| `useWcmsRevision(instance?)` | Hanya memicu render ulang; pasang di root halaman |
| `useWcmsInstance(instance?)` | Ambil instance: argumen → Provider → `setDefaultWcms` |
| `<WcmsText i18nKey params? className? style? skeleton? skeletonClassName? skeletonStyle? instance?>` | Teks + skeleton |
| `<WcmsImage assetKey className? style? skeleton? fallback? ...imageProps>` | Gambar + skeleton |
| `createWcmsText(Text)`, `createWcmsImage(Image, View)` | Factory untuk UI selain Taro (`/react`) |
| `DEFAULT_SKELETON_STYLE`, `SKELETON_CLASS`, `skeletonWidth()` | Kustomisasi skeleton |

`<WcmsText>` dan `<WcmsImage>` siap pakai ada di `/taro`. Di `/react` tersedia factory-nya.

## wx native

| Export / komponen | Keterangan |
| --- | --- |
| `bindWcms(ctx, { texts?, assets?, dataKey?, instance? })` | Isi `data.wcms` = `{ lang, state, pending, t, a }`; return unbind. `setData` hanya bila berubah |
| `wcmsBehavior(options)` | Definisi behavior untuk `Component()` |
| `setDefaultWcms(instance)` / `getDefaultWcms()` | Instance global untuk komponen native |
| `<wcms-text i18n-key params skeleton ext-class skeleton-class>` | Komponen teks + skeleton |
| `<wcms-image asset-key mode lazy-load skeleton ext-class bind:load bind:error>` | Komponen gambar + skeleton |

`texts` / `assets` menerima array key (`["reward_title"]`, akses `wcms.t.reward_title`) atau map
alias (`{ title: "reward_title" }`, akses `wcms.t.title`).

## Debug

| Export | Entry | Keterangan |
| --- | --- | --- |
| `default` (Taro plugin) | `/taro-plugin` | Halaman `/wcms-debug/index` + tombol W otomatis. Lihat README |
| `setWcmsDebug(on)`, `isWcmsDebugEnabled()`, `subscribeWcmsDebug(fn)` | `/debug` | Saklar debug global (default mati) |
| `<WcmsDebugButton pagePath? label? color? left? bottom? forceVisible?>` | `/debug` | Tombol "W", default kiri 16 / bawah 96 px |
| `<WcmsDebugPanel instance? title?>` | `/debug` | Form Key + Type + Submit + hasil `inspect()` |
| `WcmsDebugPage`, `wcmsDebugPageConfig` | `/debug` | Halaman lengkap + config judul |
| `DEFAULT_DEBUG_PAGE` | `/debug` | `"/wcms-debug/index"` |
| `<wcms-debug-button>`, `<wcms-debug-panel>` | wx native | Versi komponen native |

## Util

`interpolate(text, params)`, `normalizeBatchResponse(raw)`, `consoleLogger`, `silentLogger`.
