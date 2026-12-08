/**
 * @jest-environment jsdom
 */
import { act, render, screen } from "@testing-library/react";

import { createWcms } from "../src/core/createWcms";
import { setDefaultWcms } from "../src/core/registry";
import { setWcmsDebug, WcmsDebugButton, WcmsDebugPage, wcmsDebugPageConfig } from "../src/debug/taro";
import { controlledPlugin, memoryAdapter } from "./helpers";

afterEach(() => act(() => setWcmsDebug(false)));

test("tombol W berada di pojok kiri bawah secara default", () => {
  act(() => setWcmsDebug(true));
  const { container } = render(<WcmsDebugButton />);
  const btn = container.querySelector(".wcms-debug-button") as HTMLElement;
  expect(btn.style.left).toBe("16px");
  expect(btn.style.bottom).toBe("96px");
  expect(btn.style.right).toBe("");
  expect(btn.textContent).toBe("W");
});

test("WcmsDebugPage merender panel debug dan punya config judul", () => {
  setDefaultWcms(
    createWcms({
      adapter: memoryAdapter({ invokePlugin: controlledPlugin().invokePlugin }),
      defaultLang: "id_ID",
      fallback: {},
      fallbackAssets: {},
      skeletonTimeoutMs: 0,
    }),
  );
  render(<WcmsDebugPage />);
  expect(screen.getByText("WCMS Debug")).toBeTruthy();
  expect(screen.getByText("Submit")).toBeTruthy();
  expect(wcmsDebugPageConfig.navigationBarTitleText).toBe("WCMS Debug");
});
