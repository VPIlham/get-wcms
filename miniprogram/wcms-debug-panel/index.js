/**
 * <wcms-debug-panel /> — isi halaman debug: input key, type
 * (translasi | asset), submit, lalu tampilkan hasil inspect().
 */
const { getDefaultWcms } = require("../core/registry");
const { reportPluginFailures } = require("../adapters/nativePlugin");

const SOURCE_LABEL = { batch: "Batch WCMS", cms: "CMS API", fallback: "Fallback lokal" };

Component({
  properties: {
    title: { type: String, value: "WCMS Debug" },
  },
  data: {
    key: "",
    type: "text",
    types: [
      { value: "text", label: "Translasi" },
      { value: "asset", label: "Asset" },
    ],
    result: null,
  },
  lifetimes: {
    // Popup plugin belum terdaftar muncul saat halaman debug (tombol "W") dibuka.
    attached() {
      reportPluginFailures();
    },
  },
  methods: {
    onInput(e) {
      this.setData({ key: e.detail.value });
    },
    onType(e) {
      this.setData({ type: e.currentTarget.dataset.value });
    },
    onSubmit() {
      const key = (this.data.key || "").trim();
      const wcms = getDefaultWcms();
      if (!key) return;
      if (!wcms) {
        wx.showToast({ title: "setDefaultWcms() belum dipanggil", icon: "none" });
        return;
      }
      const r = wcms.inspect(key, this.data.type);
      this.setData({
        result: Object.assign({}, r, {
          typeLabel: r.type === "text" ? "Translasi" : "Asset",
          sourceLabel: r.source ? SOURCE_LABEL[r.source] : "",
          layers: Object.keys(SOURCE_LABEL).map((name) => ({
            label: SOURCE_LABEL[name],
            value: r.sources[name] || "—",
          })),
        }),
      });
    },
  },
});
