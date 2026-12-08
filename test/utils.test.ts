import { consoleLogger, interpolate, isSameDict, normalizeBatchResponse, withTimeout } from "../src/core/utils";

describe("interpolate", () => {
  it("mengganti semua kemunculan %name% dan membiarkan teks tanpa params", () => {
    expect(interpolate("%a% dan %a% %b%", { a: 1, b: "x" })).toBe("1 dan 1 x");
    expect(interpolate("tanpa %a%")).toBe("tanpa %a%");
    expect(interpolate("tanpa token", { a: 1 })).toBe("tanpa token");
  });
});

describe("isSameDict", () => {
  it("tidak peduli urutan key", () => {
    expect(isSameDict({ a: "1", b: "2" }, { b: "2", a: "1" })).toBe(true);
    expect(isSameDict({ a: "1" }, { a: "2" })).toBe(false);
    expect(isSameDict({ a: "1" }, { a: "1", b: "2" })).toBe(false);
  });
});

describe("normalizeBatchResponse", () => {
  it("menerima map, { data }, { result }, dan string JSON", () => {
    expect(normalizeBatchResponse({ a: "1" })).toEqual({ a: "1" });
    expect(normalizeBatchResponse({ data: { a: "1" } })).toEqual({ a: "1" });
    expect(normalizeBatchResponse({ found: true, result: { a: "1" } })).toEqual({ a: "1" });
    expect(normalizeBatchResponse({ data: '{"a":"1"}' })).toEqual({ a: "1" });
  });

  it("menerima array [{ key, value | text | url }] dan membuang yang tidak valid", () => {
    expect(
      normalizeBatchResponse([
        { key: "a", value: "A" },
        { key: "b", text: "B" },
        { key: "c", url: "C" },
        { key: 1, value: "x" },
        null,
      ]),
    ).toEqual({ a: "A", b: "B", c: "C" });
  });

  it("membuang nilai non-string dan input tidak valid", () => {
    expect(normalizeBatchResponse({ a: "1", b: 2, c: null })).toEqual({ a: "1" });
    expect(normalizeBatchResponse("bukan json")).toEqual({});
    expect(normalizeBatchResponse(undefined)).toEqual({});
  });
});

describe("withTimeout", () => {
  it("menolak setelah batas waktu, meneruskan hasil & error sebelumnya", async () => {
    await expect(withTimeout(new Promise(() => undefined), 5, "lambat")).rejects.toThrow("lambat timeout 5ms");
    await expect(withTimeout(Promise.resolve(1), 50, "x")).resolves.toBe(1);
    await expect(withTimeout(Promise.reject(new Error("e")), 50, "x")).rejects.toThrow("e");
  });
});

describe("consoleLogger", () => {
  it("menambahkan tag ke pesan", () => {
    const spy = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    consoleLogger.warn("WCMS", "pesan", 1);
    expect(spy).toHaveBeenCalledWith("[WCMS] pesan", 1);
    spy.mockRestore();
  });
});
