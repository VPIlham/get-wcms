import { memoryAdapter } from "../src/adapters/memory";
import type { Dict, Logger } from "../src/core/types";

export interface PluginCall {
  apiName: string;
  data?: Record<string, unknown>;
  resolve: (value: unknown) => void;
  reject: (err: unknown) => void;
}

/** Plugin yang jawabannya dikendalikan test. */
export const controlledPlugin = () => {
  const calls: PluginCall[] = [];
  const invokePlugin = jest.fn(
    (apiName: string, data?: Record<string, unknown>) =>
      new Promise<unknown>((resolve, reject) => {
        calls.push({ apiName, data, resolve, reject });
      }),
  );

  /** Jawab semua request batch yang masih menunggu. */
  const respond = (byType: { text?: Dict; asset?: Dict }, lang?: string) => {
    for (const call of calls.splice(0)) {
      if (lang && call.data?.lang !== lang) {
        calls.push(call);
        continue;
      }
      const type = call.data?.type as "text" | "asset";
      call.resolve({ data: byType[type] ?? {} });
    }
  };

  return { calls, invokePlugin, respond };
};

/** Plugin yang langsung menjawab. */
export const instantPlugin = (byType: { text?: Dict; asset?: Dict }) =>
  jest.fn(async (_api: string, data?: Record<string, unknown>) => ({
    data: byType[data?.type as "text" | "asset"] ?? {},
  }));

export const spyLogger = (): Logger & { warn: jest.Mock } => ({
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
});

export const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

export { memoryAdapter };
