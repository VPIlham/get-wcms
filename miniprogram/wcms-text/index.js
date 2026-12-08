/**
 * <wcms-text i18n-key="reward_title" /> untuk wx native.
 * Instance diambil dari setDefaultWcms() yang dipanggil di app.js.
 */
const { getDefaultWcms } = require("../wx/index");

const MIN_CHARS = 4;
const MAX_CHARS = 24;
const EM_PER_CHAR = 0.6;

Component({
  externalClasses: ["ext-class", "skeleton-class"],
  properties: {
    i18nKey: { type: String, value: "" },
    params: { type: Object, value: null },
    /** false = tanpa skeleton */
    skeleton: { type: Boolean, value: true },
  },
  data: { text: "", pending: false, width: "2.4em" },
  observers: {
    "i18nKey, params, skeleton": function () {
      this.update();
    },
  },
  lifetimes: {
    attached() {
      this.wcms = getDefaultWcms();
      if (!this.wcms) {
        console.warn("[wcms-text] Instance belum di-set. Panggil setDefaultWcms() di app.js.");
        return;
      }
      this.unsubscribe = this.wcms.subscribe(() => this.update());
      this.update();
    },
    detached() {
      if (this.unsubscribe) this.unsubscribe();
    },
  },
  methods: {
    update() {
      const wcms = this.wcms;
      if (!wcms) return;
      const text = wcms.t(this.data.i18nKey, this.data.params || undefined);
      const pending = this.data.skeleton && wcms.getState() === "pending";
      const chars = Math.min(Math.max(text.length, MIN_CHARS), MAX_CHARS);
      const width = (chars * EM_PER_CHAR).toFixed(1) + "em";
      if (text !== this.data.text || pending !== this.data.pending || width !== this.data.width) {
        this.setData({ text, pending, width });
      }
    },
  },
});
