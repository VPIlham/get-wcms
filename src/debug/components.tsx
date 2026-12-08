/**
 * Factory komponen debug (React generik). Entry Taro siap pakai ada di
 * "miniapp-wcms-kit/debug".
 */

import { useEffect, useState, useSyncExternalStore } from "react";
import type { ComponentType, CSSProperties } from "react";

import type { KeyInspection, KeyType, WcmsInstance } from "../core/types.js";
import { reportPluginFailures } from "../adapters/nativePlugin.js";
import { useWcmsInstance } from "../react/index.js";
import { DEFAULT_DEBUG_PAGE, isWcmsDebugEnabled, subscribeWcmsDebug } from "./store.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = ComponentType<any>;

/** Status saklar debug, reaktif. */
export const useWcmsDebugEnabled = (): boolean =>
  useSyncExternalStore(subscribeWcmsDebug, isWcmsDebugEnabled, isWcmsDebugEnabled);

/* ── Tombol "W" ──────────────────────────────────────────────────────────── */

const BRAND_RED = "#E50914";

export interface WcmsDebugButtonProps {
  /** Halaman debug. Default "/wcms-debug/index". */
  pagePath?: string;
  label?: string;
  color?: string;
  /** Jarak dari kiri & bawah layar (px). Default 16 / 96 (di atas tab bar). */
  left?: number;
  bottom?: number;
  /** Paksa tampil walau saklar debug mati. */
  forceVisible?: boolean;
}

export interface DebugUi {
  View: AnyComponent;
  Text: AnyComponent;
  Input: AnyComponent;
  Image: AnyComponent;
  navigate: (url: string) => void;
}

export const createWcmsDebugButton = ({ View, Text, navigate }: Pick<DebugUi, "View" | "Text" | "navigate">) => {
  const WcmsDebugButton = ({
    pagePath = DEFAULT_DEBUG_PAGE,
    label = "W",
    color = BRAND_RED,
    left = 16,
    bottom = 96,
    forceVisible = false,
  }: WcmsDebugButtonProps) => {
    const enabled = useWcmsDebugEnabled();
    if (!enabled && !forceVisible) {
      return null;
    }

    const style: CSSProperties = {
      position: "fixed",
      left: `${left}px`,
      bottom: `${bottom}px`,
      zIndex: 2147483647, // selalu paling depan
      width: "48px",
      height: "48px",
      borderRadius: "50%",
      backgroundColor: color,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
    };

    return (
      <View className="wcms-debug-button" style={style} onClick={() => navigate(pagePath)} aria-label="WCMS debug">
        <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: 700 }}>{label}</Text>
      </View>
    );
  };

  return WcmsDebugButton;
};

/* ── Panel debug ─────────────────────────────────────────────────────────── */

export interface WcmsDebugPanelProps {
  instance?: WcmsInstance;
  title?: string;
}

const TYPE_LABEL: Record<KeyType, string> = { text: "Translasi", asset: "Asset" };
const SOURCE_LABEL = { batch: "Batch WCMS", cms: "CMS API", fallback: "Fallback lokal" } as const;

const S: Record<string, CSSProperties> = {
  page: { padding: "16px", fontSize: "14px", color: "#111827" },
  title: { fontSize: "18px", fontWeight: 700, marginBottom: "12px", display: "block" },
  label: { display: "block", marginBottom: "6px", color: "#4B5563" },
  input: { border: "1px solid #D1D5DB", borderRadius: "8px", padding: "10px", marginBottom: "12px", backgroundColor: "#FFFFFF" },
  row: { display: "flex", gap: "8px", marginBottom: "12px" },
  chip: { flex: 1, textAlign: "center", padding: "10px", borderRadius: "8px", border: "1px solid #D1D5DB" },
  chipActive: { backgroundColor: "#111827", color: "#FFFFFF", borderColor: "#111827" },
  submit: { textAlign: "center", padding: "12px", borderRadius: "8px", backgroundColor: BRAND_RED, color: "#FFFFFF", fontWeight: 700 },
  submitDisabled: { opacity: 0.4 },
  result: { marginTop: "16px", padding: "12px", borderRadius: "8px", backgroundColor: "#F9FAFB", border: "1px solid #E5E7EB" },
  ok: { color: "#047857", fontWeight: 700 },
  missing: { color: "#B91C1C", fontWeight: 700 },
  line: { display: "block", marginTop: "6px", wordBreak: "break-all" },
  preview: { width: "120px", height: "120px", marginTop: "8px" },
};

export const createWcmsDebugPanel = ({ View, Text, Input, Image }: Omit<DebugUi, "navigate">) => {
  const WcmsDebugPanel = ({ instance, title = "WCMS Debug" }: WcmsDebugPanelProps) => {
    const wcms = useWcmsInstance(instance);
    // Popup plugin belum terdaftar muncul saat halaman debug (tombol "W") dibuka.
    useEffect(() => {
      reportPluginFailures();
    }, []);
    const [key, setKey] = useState("");
    const [type, setType] = useState<KeyType>("text");
    const [result, setResult] = useState<KeyInspection | null>(null);
    const trimmed = key.trim();

    const submit = (): void => {
      if (trimmed) {
        setResult(wcms.inspect(trimmed, type));
      }
    };

    return (
      <View className="wcms-debug-panel" style={S.page}>
        <Text style={S.title}>{title}</Text>

        <Text style={S.label}>Key</Text>
        <Input
          className="wcms-debug-input"
          style={S.input}
          value={key}
          placeholder="mis. reward_title"
          onInput={(e: { detail?: { value?: string }; target?: { value?: string } }) =>
            setKey(e.detail?.value ?? e.target?.value ?? "")
          }
          onConfirm={submit}
        />

        <Text style={S.label}>Type</Text>
        <View style={S.row}>
          {(Object.keys(TYPE_LABEL) as KeyType[]).map((option) => (
            <View
              key={option}
              className={`wcms-debug-type${option === type ? " is-active" : ""}`}
              style={{ ...S.chip, ...(option === type ? S.chipActive : null) }}
              onClick={() => setType(option)}
            >
              <Text>{TYPE_LABEL[option]}</Text>
            </View>
          ))}
        </View>

        <View
          className="wcms-debug-submit"
          style={{ ...S.submit, ...(trimmed ? null : S.submitDisabled) }}
          onClick={submit}
        >
          <Text>Submit</Text>
        </View>

        {result && (
          <View className="wcms-debug-result" style={S.result}>
            <Text style={result.found ? S.ok : S.missing}>
              {result.found ? "✓ Terdaftar / tersedia" : "✗ Tidak terdaftar"}
            </Text>
            <Text style={S.line}>Key: {result.key}</Text>
            <Text style={S.line}>Type: {TYPE_LABEL[result.type]}</Text>
            <Text style={S.line}>Bahasa: {result.lang} · Status: {result.state}</Text>
            {result.source && <Text style={S.line}>Sumber dipakai: {SOURCE_LABEL[result.source]}</Text>}
            {result.found && <Text style={S.line}>Value: {result.value}</Text>}
            {(Object.keys(SOURCE_LABEL) as Array<keyof typeof SOURCE_LABEL>).map((name) => (
              <Text key={name} style={S.line}>
                {SOURCE_LABEL[name]}: {result.sources[name] ?? "—"}
              </Text>
            ))}
            {result.type === "asset" && result.found && (
              <Image style={S.preview} src={result.value} mode="aspectFit" />
            )}
          </View>
        )}
      </View>
    );
  };

  return WcmsDebugPanel;
};
