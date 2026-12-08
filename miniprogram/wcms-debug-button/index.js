/**
 * <wcms-debug-button page-path="/wcms-debug/index" />
 * Tombol bulat "W" melayang di pojok kiri bawah. Tampil hanya bila
 * setWcmsDebug(true) (atau force-visible).
 */
const { isWcmsDebugEnabled, subscribeWcmsDebug, DEFAULT_DEBUG_PAGE } = require("../debug/store");

Component({
  properties: {
    pagePath: { type: String, value: DEFAULT_DEBUG_PAGE },
    label: { type: String, value: "W" },
    color: { type: String, value: "#E50914" },
    left: { type: Number, value: 16 },
    bottom: { type: Number, value: 96 },
    forceVisible: { type: Boolean, value: false },
  },
  data: { enabled: false },
  lifetimes: {
    attached() {
      const sync = () => this.setData({ enabled: isWcmsDebugEnabled() });
      this.unsubscribe = subscribeWcmsDebug(sync);
      sync();
    },
    detached() {
      if (this.unsubscribe) this.unsubscribe();
    },
  },
  methods: {
    onTap() {
      wx.navigateTo({ url: this.data.pagePath });
    },
  },
});
