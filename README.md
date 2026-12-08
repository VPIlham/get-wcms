# miniapp-wcms-kit

`t()` (terjemahan) dan `a()` (URL asset) dalam satu library untuk mini program
**Taro** dan **wx native (WeChat / Tencent)**, dengan cache, batch WCMS lewat
native plugin, dan **skeleton default** selama data dimuat.

- `t()` dan `a()` sinkron dan O(1): aman dipanggil di render, tanpa jaringan.
- Data terbaru otomatis tampil: komponen dan halaman render ulang saat batch atau CMS masuk.
- Cache per bahasa di Storage: launch kedua langsung tampil tanpa skeleton.
- Skeleton default (bisa dimatikan atau diganti) dan tidak pernah macet (ada timeout).
- Preset super app: cukup isi adapter, prefix key, dan fallback lokal.
- Tanpa dependency runtime. React dan Taro adalah peer dependency opsional.

---

## Instalasi

```bash
npm install miniapp-wcms-kit
```

Paket di [npm](https://www.npmjs.com/package/miniapp-wcms-kit) sudah menyertakan `dist/`
(ESM + CJS + `.d.ts`) dan `miniprogram_dist/` hasil build, jadi tidak perlu build manual.

| Platform | Entry | Kebutuhan |
| --- | --- | --- |
| Taro (React) | `miniapp-wcms-kit/taro` | `@tarojs/taro`, `@tarojs/components`, `react >= 18` |
| React generik (H5/RN) | `miniapp-wcms-kit/react` | `react >= 18` |
| wx native | `miniapp-wcms-kit/wx` + komponen `wcms-text`, `wcms-image` | WeChat DevTools → *Tools › Build npm* |
| Tanpa UI (logic saja) | `miniapp-wcms-kit` | — |

---

## Quick start — Taro

**1. Buat instance (sekali, mis. `src/core/wcms.ts`)**

```ts
import { createSuperAppWcms } from "miniapp-wcms-kit";
import { taroAdapter } from "miniapp-wcms-kit/taro";
import idID from "./locales/id-ID";
import enUS from "./locales/en-US";

export const wcms = createSuperAppWcms({
  adapter: taroAdapter(),
  prefixes: ["reward_", "rewards_", "miniapps_", "myrewards_"],
  fallback: { id_ID: idID, en_US: enUS },
  // opsional: CMS API
  fetchTranslations: (lang) => getContentTranslation(lang === "en_US" ? "en" : "id"),
  fetchAssets: () => getContentAssets(),
});

export const { t, a } = wcms;
```

**2. Init di `app.ts`, cek ulang bahasa di `onShow`**

```tsx
import { WcmsProvider } from "miniapp-wcms-kit/taro";
import "miniapp-wcms-kit/skeleton.css"; // animasi pulse (opsional)
import { wcms } from "@/core/wcms";

class App extends Component {
  componentDidMount() { wcms.init(); }
  componentDidShow() { wcms.refreshLang(); }
  render() {
    return <WcmsProvider instance={wcms}>{this.props.children}</WcmsProvider>;
  }
}
```

**3. Pakai di halaman**

```tsx
import { WcmsText, WcmsImage, useWcms } from "miniapp-wcms-kit/taro";

export default function RewardPage() {
  const { t, a, isPending } = useWcms(); // halaman render ulang saat data berubah

  return (
    <View>
      <WcmsText i18nKey="reward_title" className="title" />            {/* skeleton default */}
      <WcmsText i18nKey="reward_point" params={{ point: 120 }} />    {/* "%point% poin" */}
      <WcmsImage assetKey="reward_banner" className="banner" mode="widthFix" />
      <Text>{t("reward_subtitle")}</Text>                               {/* tanpa skeleton */}
    </View>
  );
}
```

---

## Quick start — wx native

**1. `app.js`**

```js
const { createSuperAppWcms } = require("miniapp-wcms-kit");
const { wxAdapter, setDefaultWcms } = require("miniapp-wcms-kit/wx");

const wcms = createSuperAppWcms({
  adapter: wxAdapter(),
  prefixes: ["reward_", "miniapps_"],
  fallback: { id_ID: require("./locales/id-ID"), en_US: require("./locales/en-US") },
});
setDefaultWcms(wcms);

App({
  onLaunch() { wcms.init(); },
  onShow() { wcms.refreshLang(); },
});
```

**2a. Komponen siap pakai (skeleton default)**

```json
{ "usingComponents": {
    "wcms-text": "miniapp-wcms-kit/wcms-text",
    "wcms-image": "miniapp-wcms-kit/wcms-image"
} }
```

```html
<wcms-text i18n-key="reward_title" ext-class="title" />
<wcms-image asset-key="reward_banner" ext-class="banner" mode="widthFix" />
```

**2b. Atau binding data (untuk teks di dalam atribut, kondisi, dsb.)**

```js
const { bindWcms } = require("miniapp-wcms-kit/wx");

Page({
  onLoad() {
    this.unbindWcms = bindWcms(this, {
      texts: { title: "reward_title", cta: "reward_button_claim" },
      assets: { banner: "reward_banner" },
    });
  },
  onUnload() { this.unbindWcms(); },
});
```

```html
<view wx:if="{{wcms.pending}}" class="wcms-skeleton" />
<text wx:else>{{wcms.t.title}}</text>
<image src="{{wcms.a.banner}}" />
```

Untuk `Component()`, pakai `behaviors: [Behavior(wcmsBehavior({ texts: [...] }))]`.

---

## Skeleton

| Kondisi | `state` | Yang tampil |
| --- | --- | --- |
| Batch belum ada jawaban & tidak ada cache | `pending` | skeleton |
| Cache / batch sudah diterapkan | `ready` | teks WCMS |
| Plugin gagal / kosong / lewat `skeletonTimeoutMs` | `failed` | teks fallback (CMS / lokal) |

- Lebar skeleton teks mengikuti panjang teks fallback, jadi layout tidak melompat.
- `skeleton={false}` → langsung teks. `skeleton={<MySkeleton />}` → skeleton sendiri.
- `skeletonTimeoutMs` (default 4000 ms) memastikan skeleton **tidak pernah macet**.

---

## Urutan sumber data

```
t(key): batch WCMS (bahasa aktif) → CMS API → fallback lokal → key
a(key): batch WCMS                → CMS API → fallback lokal → ""
```

---

## Popup native plugin belum terdaftar

Bila `Taro.invokeNativePlugin` / `wx.invokeNativePlugin` tidak ada, atau native menolak
`getAppLanguage` / `getBatchWcmsTranslation`, adapter **mencatat** `api_name` yang gagal.
Popup (`showModal`) berisi daftar api tersebut **hanya muncul saat tombol "W" diklik** (halaman
debug dibuka), tidak otomatis saat app jalan. Alur tetap lanjut ke CMS → fallback lokal.

```ts
taroAdapter();                                   // default: popup aktif
taroAdapter({ pluginAlert: false });             // matikan (mis. build production)
taroAdapter({ pluginAlert: ({ apiName, reason, error }) => { /* per api, saat tombol W dibuka */ } });
```

`wxAdapter()` menerima opsi yang sama. Catatan: native tidak membedakan "api belum terdaftar"
dari gagal lain, jadi popup `reason: "failed"` juga muncul untuk error native lain. Timeout tidak
memicu popup.

---

## Halaman WCMS Debug (tombol "W")

Halaman untuk mengecek satu key: isi **Key**, pilih **Translasi / Asset**, Submit → tampil
status terdaftar, sumber yang dipakai, value, dan nilai di tiap sumber (Batch / CMS / Fallback).

### Taro — otomatis lewat plugin

```ts
// config/index.ts
plugins: [
  ["miniapp-wcms-kit/taro-plugin", { enabled: process.env.TARO_APP_ENABLE_DEBUG === "true" }],
],
```

Saat `enabled: true`, plugin otomatis:

1. mendaftarkan sub-package `wcms-debug` (route `/wcms-debug/index`) — tanpa file di `src/`,
2. memanggil `setWcmsDebug(true)` di entry app,
3. menyuntik tombol bulat **W** di pojok kiri bawah setiap halaman app.

Saat `enabled: false` tidak ada yang diubah. Default `enabled`: `NODE_ENV === "development"`.

| Opsi | Default | Keterangan |
| --- | --- | --- |
| `enabled` | `NODE_ENV === "development"` | Nyalakan halaman + tombol |
| `subPackage` | `"wcms-debug"` | Root sub-package; route `/<root>/index` |
| `label` | `"W"` | Teks tombol |
| `color` | `"#E50914"` | Warna tombol |
| `left` | `16` | Jarak dari kiri (px) |
| `injectButton` | `true` | `false` = halaman tetap ada, tanpa tombol |
| `title` | `"WCMS Debug"` | Judul navbar halaman |

App tetap perlu `setDefaultWcms(instance)` agar halaman debug tahu instance mana yang diperiksa.

### Manual (Taro tanpa plugin / wx native)

- Taro: `import { WcmsDebugButton, WcmsDebugPage, setWcmsDebug } from "miniapp-wcms-kit/debug"`,
  jadikan `WcmsDebugPage` default export halaman, lalu daftarkan halamannya di `app.config`.
- wx native: komponen `wcms-debug-button` dan `wcms-debug-panel`; halaman harus didaftarkan
  di `app.json` (mini program tidak mengizinkan paket npm menambah halaman).

---

## Dokumentasi lanjutan

- [API reference](docs/API.md)
- [Arsitektur & keputusan desain](docs/ARCHITECTURE.md)
- [Migrasi dari mini-loyalty `core/i18n` + `core/assets`](docs/MIGRATION.md)
- [Panduan kontribusi](docs/CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## Scripts

| Perintah | Fungsi |
| --- | --- |
| `npm test` | Unit test (Jest) |
| `npm run test:coverage` | Test + coverage (threshold 90%) |
| `npm run typecheck` | Cek tipe TypeScript |
| `npm run build` | Build ESM, CJS, `.d.ts`, `skeleton.css`, dan `miniprogram_dist/` |
| `npm run verify` | typecheck + test + build (jalan otomatis sebelum publish) |

---

## Lisensi

[MIT](LICENSE) © VPIlham
