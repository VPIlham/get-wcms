/**
 * Tipe publik miniapp-wcms-kit.
 * Semua modul (core, react, taro, wx) memakai tipe dari file ini.
 */

/** Kode bahasa, bebas formatnya ("id_ID", "en_US", "id", ...). */
export type Lang = string;

/** Map key → nilai (terjemahan atau URL asset). */
export type Dict = Record<string, string>;

/** Parameter interpolasi untuk t(): "%name%" diganti params.name. */
export type Params = Record<string, unknown>;

/**
 * Status data WCMS untuk bahasa aktif:
 *  - "pending": belum ada jawaban → tampilkan skeleton
 *  - "ready":   data sudah diterapkan
 *  - "failed":  gagal / timeout → tampilkan teks fallback, skeleton berhenti
 */
export type WcmsState = "pending" | "ready" | "failed";

export interface Logger {
  debug(tag: string, message: string, ...args: unknown[]): void;
  info(tag: string, message: string, ...args: unknown[]): void;
  warn(tag: string, message: string, ...args: unknown[]): void;
  error(tag: string, message: string, ...args: unknown[]): void;
}

/** Storage sinkron (Taro.getStorageSync / wx.getStorageSync). */
export interface StorageAdapter {
  get<T>(key: string): T | null;
  /** @returns false bila gagal (mis. kuota penuh) */
  set<T>(key: string, value: T): boolean;
}

/** Pemanggil native plugin yang sudah dijadikan Promise. */
export type InvokePlugin = (apiName: string, data?: Record<string, unknown>) => Promise<unknown>;

/** Jembatan ke platform. Buat lewat taroAdapter(), wxAdapter() atau memoryAdapter(). */
export interface PlatformAdapter {
  storage: StorageAdapter;
  invokePlugin?: InvokePlugin;
  logger?: Logger;
}

/** Konfigurasi pengambilan batch WCMS lewat native plugin. */
export interface BatchConfig {
  /** Prefix key yang diambil, mis. ["reward_", "miniapps_"]. */
  prefixes: readonly string[];
  /** Nama API native plugin. Default "getBatchWcmsTranslation". */
  apiName?: string;
  /** Batas waktu per request plugin (ms). Default 5000. */
  timeoutMs?: number;
  /** Ubah kode bahasa app ke kode bahasa plugin. Default: apa adanya. */
  toPluginLang?: (lang: Lang) => string;
}

export interface WcmsConfig {
  adapter: PlatformAdapter;
  /** Bahasa awal dan bahasa bila deteksi gagal. */
  defaultLang: Lang;
  /** Bahasa yang didukung. Bahasa lain dari deteksi diganti defaultLang. */
  languages?: readonly Lang[];
  /** Terjemahan lokal per bahasa (dibundel di app). Prioritas terendah. */
  fallback?: Record<Lang, Dict>;
  /** URL asset lokal. Prioritas terendah. */
  fallbackAssets?: Dict;
  /** Deteksi bahasa device. Return null/undefined → defaultLang. */
  detectLang?: () => Promise<Lang | null | undefined>;
  /** Ambil terjemahan dari CMS API (opsional). */
  fetchTranslations?: (lang: Lang) => Promise<Dict>;
  /** Ambil URL asset dari CMS API (opsional). */
  fetchAssets?: () => Promise<Dict>;
  /** Batch WCMS via native plugin. false/undefined = nonaktif. */
  batch?: BatchConfig | false;
  /** Prefix key Storage untuk cache batch. Default "wcms". */
  storageKey?: string;
  /**
   * Batas maksimal skeleton tampil (ms). Setelah itu status jadi "failed"
   * dan teks fallback tampil. 0 = tanpa batas. Default 4000.
   */
  skeletonTimeoutMs?: number;
  /** Dipanggil sekali per key yang tidak ditemukan di sumber mana pun. */
  onMissingKey?: (key: string, lang: Lang) => void;
}

/** Jenis key yang diperiksa: terjemahan (t) atau asset (a). */
export type KeyType = "text" | "asset";

/** Sumber data, dari prioritas tertinggi. */
export type KeySource = "batch" | "cms" | "fallback";

/** Hasil inspect(): apakah key tersedia, dari mana, dan nilainya per sumber. */
export interface KeyInspection {
  key: string;
  type: KeyType;
  lang: Lang;
  state: WcmsState;
  /** true bila key punya nilai di salah satu sumber. */
  found: boolean;
  /** Sumber yang dipakai t()/a() saat ini, null bila tidak ditemukan. */
  source: KeySource | null;
  /** Nilai yang dipakai t()/a() ("" bila tidak ditemukan). */
  value: string;
  /** Nilai di tiap sumber, untuk melihat sumber mana yang menimpa. */
  sources: Partial<Record<KeySource, string>>;
}

export interface WcmsInstance {
  /** Periksa satu key (untuk debug): tersedia atau tidak, dan dari sumber mana. */
  inspect(key: string, type: KeyType): KeyInspection;
  /** Deteksi bahasa, terapkan cache, lalu muat CMS & batch. Aman dipanggil berkali-kali. */
  init(): Promise<void>;
  /** Terjemahan sinkron. Urutan: batch → CMS → fallback lokal → key. */
  t(key: string, params?: Params): string;
  /** URL asset sinkron. Urutan: batch → CMS → fallback lokal → "". */
  a(key: string): string;
  getLang(): Lang;
  /** Ganti bahasa. @returns true bila bahasa berubah. */
  setLang(lang: Lang): Promise<boolean>;
  /** Deteksi ulang bahasa device (panggil di onShow). @returns true bila berubah. */
  refreshLang(): Promise<boolean>;
  /** Sinkron batch WCMS untuk satu bahasa. Panggilan paralel bahasa sama digabung. */
  sync(lang?: Lang): Promise<boolean>;
  getState(): WcmsState;
  /** Naik setiap kali hasil t()/a() bisa berubah. */
  getRevision(): number;
  /** Dengarkan perubahan. @returns fungsi unsubscribe. */
  subscribe(listener: () => void): () => void;
  /** Hentikan timer dan lepas semua listener. */
  destroy(): void;
}
