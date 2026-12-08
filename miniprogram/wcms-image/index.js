/**
 * <wcms-image asset-key="reward_banner" ext-class="banner" /> untuk wx native.
 * Skeleton tampil selama URL belum ada dan data masih pending.
 */
const { getDefaultWcms } = require("../wx/index");

Component({
  externalClasses: ["ext-class"],
  properties: {
    assetKey: { type: String, value: "" },
    mode: { type: String, value: "scaleToFill" },
    lazyLoad: { type: Boolean, value: false },
    skeleton: { type: Boolean, value: true },
  },
  data: { src: "", pending: false },
  observers: {
    "assetKey, skeleton": function () {
      this.update();
    },
  },
  lifetimes: {
    attached() {
      this.wcms = getDefaultWcms();
      if (!this.wcms) {
        console.warn("[wcms-image] Instance belum di-set. Panggil setDefaultWcms() di app.js.");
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
      const src = wcms.a(this.data.assetKey);
      const pending = !src && this.data.skeleton && wcms.getState() === "pending";
      if (src !== this.data.src || pending !== this.data.pending) {
        this.setData({ src, pending });
      }
    },
    onLoad(e) {
      this.triggerEvent("load", e.detail);
    },
    onError(e) {
      this.triggerEvent("error", e.detail);
    },
  },
});
