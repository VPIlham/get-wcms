# Panduan kontribusi

## Setup

```bash
npm install
npm run verify   # typecheck + test + build
```

## Struktur

```
src/
  core/        createWcms, tipe, util, registry   ← bebas platform
  adapters/    storage, nativePlugin, memory
  presets/     superapp
  react/       hooks + factory komponen
  taro/        adapter + komponen Taro siap pakai
  wx/          adapter + bindWcms + behavior
miniprogram/   komponen native wcms-text, wcms-image (disalin ke miniprogram_dist/)
test/          unit test Jest (+ mocks @tarojs/*)
types/         deklarasi minimal @tarojs/* untuk build
```

## Aturan

1. **Core tidak boleh import platform** (`@tarojs/*`, `wx`, `react`). Akses platform lewat adapter.
2. **`t()` dan `a()` tetap sinkron dan O(1).** Tidak ada I/O, `await`, atau alokasi besar di dalamnya.
3. **Setiap perubahan data memanggil `notify()`**, supaya UI yang berlangganan ikut update.
4. **Kompatibilitas ES2017:** jangan pakai `Promise.prototype.finally`, `Array.prototype.flat`, dll.
   Sintaks baru (`?.`, `??`) boleh karena ditranspile oleh `tsc`.
5. **Test dulu.** Bug fix diawali test yang gagal. Coverage minimal 90% (dijaga `jest.config.js`).
6. **API publik** hanya yang diekspor dari `src/index.ts`, `src/react`, `src/taro`, dan `src/wx`.
   Perubahan yang memecah API publik = versi major (semver) dan dicatat di `CHANGELOG.md`.
7. Pesan commit: `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`, `test: ...`, `chore: ...`.

## Rilis

1. Perbarui `CHANGELOG.md` dan `version` di `package.json` (semver).
2. `npm run verify`.
3. `npm publish --access public` — paket publik di npm (`miniapp-wcms-kit`, lisensi MIT).
   `private` sudah dihapus dan `publishConfig.access` diset `public`.
4. Bila akun memakai 2FA, publish non-interaktif butuh **Granular Access Token** dengan opsi
   **"Bypass 2FA"**, atau jalankan `npm publish --otp <kode>`. Publish paket baru diproses
   asinkron (HTTP 202), jadi mungkin perlu beberapa menit sebelum versi muncul di registry.
