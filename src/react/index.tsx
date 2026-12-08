/**
 * Binding React generik (Taro React, React Native, H5).
 *
 * Komponen dibuat lewat factory agar tidak bergantung pada paket UI tertentu:
 *   const WcmsText = createWcmsText(Text)          // Text dari @tarojs/components, dsb.
 *   const WcmsImage = createWcmsImage(Image, View)
 * Untuk Taro, pakai saja "miniapp-wcms-kit/taro" yang sudah siap pakai.
 */

import { createContext, useContext, useSyncExternalStore } from "react";
import type { ComponentType, CSSProperties, ReactNode } from "react";

import { getDefaultWcms } from "../core/registry.js";
import type { Lang, Params, WcmsInstance, WcmsState } from "../core/types.js";

/* ── Context & hooks ─────────────────────────────────────────────────────── */

const WcmsContext = createContext<WcmsInstance | null>(null);

export interface WcmsProviderProps {
  instance: WcmsInstance;
  children?: ReactNode;
}

/** Sediakan instance untuk semua hook & komponen di bawahnya. */
export const WcmsProvider = ({ instance, children }: WcmsProviderProps) => (
  <WcmsContext.Provider value={instance}>{children}</WcmsContext.Provider>
);

/** Instance dari argumen → Provider → setDefaultWcms(). */
export const useWcmsInstance = (instance?: WcmsInstance): WcmsInstance => {
  const fromContext = useContext(WcmsContext);
  const resolved = instance ?? fromContext ?? getDefaultWcms();
  if (!resolved) {
    throw new Error(
      "[miniapp-wcms-kit] Instance tidak ditemukan. Pakai <WcmsProvider>, setDefaultWcms(), atau kirim instance.",
    );
  }

  return resolved;
};

/**
 * Render ulang komponen setiap data terjemahan/asset berubah.
 * Pasang sekali di root halaman agar semua t() di dalamnya ikut terbaru.
 */
export const useWcmsRevision = (instance?: WcmsInstance): number => {
  const wcms = useWcmsInstance(instance);

  return useSyncExternalStore(wcms.subscribe, wcms.getRevision, wcms.getRevision);
};

export interface UseWcmsResult {
  t: (key: string, params?: Params) => string;
  a: (key: string) => string;
  lang: Lang;
  state: WcmsState;
  /** true selama data belum ada jawaban → tampilkan skeleton. */
  isPending: boolean;
  setLang: (lang: Lang) => Promise<boolean>;
}

/** Hook utama: t(), a(), status, dan bahasa, reaktif terhadap perubahan. */
export const useWcms = (instance?: WcmsInstance): UseWcmsResult => {
  const wcms = useWcmsInstance(instance);
  useWcmsRevision(wcms);
  const state = wcms.getState();

  return {
    t: wcms.t,
    a: wcms.a,
    lang: wcms.getLang(),
    state,
    isPending: state === "pending",
    setLang: wcms.setLang,
  };
};

/* ── Skeleton default ────────────────────────────────────────────────────── */

const SKELETON_MIN_CHARS = 4;
const SKELETON_MAX_CHARS = 24;
const SKELETON_EM_PER_CHAR = 0.6;

/** Gaya skeleton default (inline, tanpa CSS tambahan). */
export const DEFAULT_SKELETON_STYLE: CSSProperties = {
  display: "inline-block",
  verticalAlign: "middle",
  height: "1em",
  borderRadius: "4px",
  backgroundColor: "#E5E7EB",
};

/** Lebar skeleton mengikuti panjang teks fallback agar layout tidak melompat. */
export const skeletonWidth = (sample: string): string => {
  const chars = Math.min(Math.max(sample.length, SKELETON_MIN_CHARS), SKELETON_MAX_CHARS);

  return `${(chars * SKELETON_EM_PER_CHAR).toFixed(1)}em`;
};

/** Class untuk animasi pulse (opsional, dari "miniapp-wcms-kit/skeleton.css"). */
export const SKELETON_CLASS = "wcms-skeleton";

/* ── Komponen ────────────────────────────────────────────────────────────── */

// Komponen UI platform (Text/View/Image) bertipe longgar agar cocok untuk Taro, RN, dan DOM.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = ComponentType<any>;

export interface WcmsTextProps {
  i18nKey: string;
  params?: Params;
  className?: string;
  style?: CSSProperties;
  /** true (default) = skeleton bawaan, false = langsung teks, ReactNode = skeleton sendiri. */
  skeleton?: boolean | ReactNode;
  skeletonClassName?: string;
  skeletonStyle?: CSSProperties;
  instance?: WcmsInstance;
}

export const createWcmsText = (Text: AnyComponent) => {
  const WcmsText = ({
    i18nKey,
    params,
    className,
    style,
    skeleton = true,
    skeletonClassName,
    skeletonStyle,
    instance,
  }: WcmsTextProps) => {
    const { t, isPending } = useWcms(instance);
    const text = t(i18nKey, params);

    if (isPending && skeleton !== false) {
      if (skeleton !== true) {
        return <>{skeleton}</>;
      }

      return (
        <Text
          className={[SKELETON_CLASS, skeletonClassName].filter(Boolean).join(" ")}
          style={{ ...DEFAULT_SKELETON_STYLE, width: skeletonWidth(text), ...skeletonStyle }}
          aria-busy="true"
        >
          {" "}
        </Text>
      );
    }

    return (
      <Text className={className} style={style}>
        {text}
      </Text>
    );
  };

  return WcmsText;
};

export interface WcmsImageProps {
  assetKey: string;
  className?: string;
  style?: CSSProperties;
  /** true (default) = kotak skeleton seukuran className/style, false = tidak ada. */
  skeleton?: boolean | ReactNode;
  skeletonClassName?: string;
  /** Tampil bila URL tidak ada dan data sudah selesai (ready/failed). */
  fallback?: ReactNode;
  instance?: WcmsInstance;
  /** Props lain diteruskan ke komponen Image (mode, lazyLoad, onClick, ...). */
  [prop: string]: unknown;
}

export const createWcmsImage = (Image: AnyComponent, View: AnyComponent) => {
  const WcmsImage = ({
    assetKey,
    className,
    style,
    skeleton = true,
    skeletonClassName,
    fallback = null,
    instance,
    ...imageProps
  }: WcmsImageProps) => {
    const { a, isPending } = useWcms(instance);
    const src = a(assetKey);

    if (src) {
      return <Image {...imageProps} className={className} style={style} src={src} />;
    }
    if (isPending && skeleton !== false) {
      if (skeleton !== true) {
        return <>{skeleton}</>;
      }

      return (
        <View
          className={[SKELETON_CLASS, className, skeletonClassName].filter(Boolean).join(" ")}
          style={{ backgroundColor: DEFAULT_SKELETON_STYLE.backgroundColor, borderRadius: "8px", ...style }}
          aria-busy="true"
        />
      );
    }

    return <>{fallback}</>;
  };

  return WcmsImage;
};
