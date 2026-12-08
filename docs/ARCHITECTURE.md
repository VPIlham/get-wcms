# Arsitektur & keputusan desain

## Lapisan

```
┌───────────────────────────────────────────────────────────────┐
│ UI binding   /taro (WcmsText, WcmsImage)   /wx (bindWcms,     │
│              /react (hooks, factory)        wcms-text/-image) │
├───────────────────────────────────────────────────────────────┤
│ Preset       createTelkomselWcms (bahasa, plugin, lang id/en)  │
├───────────────────────────────────────────────────────────────┤
│ Core         createWcms: t(), a(), state, cache, batch, notify │
├───────────────────────────────────────────────────────────────┤
│ Adapter      taroAdapter | wxAdapter | memoryAdapter | custom  │
└───────────────────────────────────────────────────────────────┘
```

- **Core** tidak mengenal Taro, wx, atau React. Semua akses platform lewat `PlatformAdapter`.
  Karena itu core bisa dites penuh dengan `memoryAdapter` dan dipakai di platform baru
  cukup dengan adapter baru.
- **Preset** menyimpan konvensi Telkomsel di satu tempat, sehingga mini app tidak menyalin ulang
  nama plugin, mapping bahasa, dan timeout.
- **Binding UI** tipis: hanya berlangganan (`subscribe`) dan menampilkan `state`.

## Alur init

```
init()
 ├─ detectLang()                     → bahasa aktif (atau defaultLang)
 ├─ applyLang(lang)
 │    ├─ restoreCache(lang)           sinkron → state "ready" bila ada cache
 │    ├─ armSkeletonTimer()           batas skeleton
 │    └─ sync(lang)  ──────────────┐  background (tidak ditunggu)
 ├─ loadCmsText + loadCmsAssets    │  paralel dengan batch
 └─ initialized = true, notify      │
                                   ▼
         plugin text + asset (paralel) → apply (bila bahasa masih sama)
                                       → simpan cache (bila isinya berubah)
```

## Keputusan (dan alasannya)

| Keputusan | Alasan |
| --- | --- |
| `t()`/`a()` sinkron, data di memory | Dipanggil ratusan kali per render; tidak boleh ada I/O |
| Notifikasi lewat `revision` + `subscribe` | Cocok dengan `useSyncExternalStore` (React 18) dan `setData` wx; render ulang hanya saat data berubah |
| Cache per bahasa (`wcms:<lang>`) | Ganti bahasa bolak-balik tetap punya cache; hasil bahasa lama yang telat datang aman disimpan tanpa menimpa bahasa aktif |
| Field `v` (versi skema) di cache | Format cache bisa diubah tanpa membaca data lama yang salah bentuk |
| Sync digabung **per bahasa** | Request ganda bahasa sama dihemat, tapi ganti bahasa tidak menunggu request bahasa lain |
| Hasil diterapkan hanya bila bahasa masih aktif | Mencegah teks/asset bahasa lama tampil setelah user ganti bahasa |
| Storage tidak ditulis bila isinya sama | Mengurangi I/O sinkron di setiap launch |
| `skeletonTimeoutMs` | Skeleton tidak pernah macet; batch yang telat tetap diterapkan saat datang |
| Interpolasi `split/join` | Tanpa membuat `RegExp` baru di setiap panggilan |
| Target ES2017, tanpa `Promise.finally` | Aman untuk base library mini program lama dan komponen native yang tidak ditranspile |
| React & Taro sebagai peer dependency opsional | Entry root dan `/wx` tidak menarik React |
| Komponen React via factory | Satu implementasi untuk Taro, H5, dan RN |

## Batasan yang diketahui

- `t()` di luar komponen yang berlangganan tidak memicu render ulang. Pasang `useWcms()` atau
  `useWcmsRevision()` di root halaman agar semua `t()` di dalamnya ikut terbaru.
- Saat bahasa berganti, asset batch bahasa lama tetap dipakai sampai cache atau batch bahasa baru
  tersedia. Ini disengaja: kebanyakan asset tidak bergantung bahasa, dan gambar kosong lebih buruk.
- Komponen native `wcms-text`/`wcms-image` membaca instance dari `setDefaultWcms()`: satu
  instance per mini app.
